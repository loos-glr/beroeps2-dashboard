<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\HttpException;
use Closure;
use PDO;
use PDOException;
use Throwable;

/** CRUD voor teams (binnen een project, met één of meer klassen) en hun verwachte leden (team_expected_members). */
final class TeamService
{
    /** @param Closure(): PDO $db */
    public function __construct(private readonly Closure $db, private readonly GitHubClientService $github)
    {
    }

    /** @return array<string, mixed> */
    public function find(int $id): array
    {
        $pdo = ($this->db)();
        $stmt = $pdo->prepare('SELECT * FROM teams WHERE id = :id');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        if ($row === false) {
            throw new HttpException(404, 'Team niet gevonden');
        }
        $members = $pdo->prepare('SELECT github_identifier FROM team_expected_members WHERE team_id = :id ORDER BY github_identifier');
        $members->execute(['id' => $id]);
        $ctx = $pdo->prepare('SELECT context_id FROM team_contexts WHERE team_id = :id ORDER BY context_id');
        $ctx->execute(['id' => $id]);

        return [
            'id' => (int) $row['id'],
            'projectId' => (int) $row['project_id'],
            'contextIds' => array_map('intval', $ctx->fetchAll(PDO::FETCH_COLUMN)),
            'teamName' => $row['team_name'],
            'repoFullName' => $row['repo_full_name'],
            'expectedMembers' => $members->fetchAll(PDO::FETCH_COLUMN),
            'createdAt' => Dates::fromDb($row['created_at']),
        ];
    }

    /**
     * @param list<int> $contextIds klassen van het team (deel van de klassen van het project)
     * @param list<string> $expected genormaliseerde identifiers
     * @return array<string, mixed>
     */
    public function create(int $projectId, array $contextIds, string $teamName, string $repo, array $expected): array
    {
        $pdo = ($this->db)();
        $exists = $pdo->prepare('SELECT 1 FROM projects WHERE id = :id');
        $exists->execute(['id' => $projectId]);
        if ($exists->fetchColumn() === false) {
            throw new HttpException(422, 'Onbekend project (projectId)');
        }

        $pdo->beginTransaction();
        try {
            $this->assertContexts($projectId, $contextIds);
            $pdo->prepare('INSERT INTO teams (project_id, team_name, repo_full_name) VALUES (:p, :n, :r)')
                ->execute(['p' => $projectId, 'n' => $teamName, 'r' => $repo]);
            $id = (int) $pdo->lastInsertId();
            $this->replaceContexts($id, $contextIds);
            $this->replaceExpected($id, $expected);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $this->translate($e);
        }
        return $this->find($id);
    }

    /**
     * @param array{teamName?: string, repoFullName?: string, expectedMembers?: list<string>, contextIds?: list<int>} $fields
     * @return array<string, mixed>
     */
    public function update(int $id, array $fields): array
    {
        $pdo = ($this->db)();
        $oldRepo = null;
        $pdo->beginTransaction();
        try {
            $lock = $pdo->prepare('SELECT project_id, repo_full_name FROM teams WHERE id = :id FOR UPDATE');
            $lock->execute(['id' => $id]);
            $locked = $lock->fetch();
            if ($locked === false) {
                throw new HttpException(404, 'Team niet gevonden');
            }
            $oldRepo = $locked['repo_full_name'];
            if (isset($fields['contextIds'])) {
                $this->assertContexts((int) $locked['project_id'], $fields['contextIds']);
                $this->replaceContexts($id, $fields['contextIds']);
            }

            if (isset($fields['teamName'])) {
                $pdo->prepare('UPDATE teams SET team_name = :n WHERE id = :id')->execute(['n' => $fields['teamName'], 'id' => $id]);
            }
            if (isset($fields['repoFullName']) && $fields['repoFullName'] !== $oldRepo) {
                $pdo->prepare('UPDATE teams SET repo_full_name = :r WHERE id = :id')->execute(['r' => $fields['repoFullName'], 'id' => $id]);
                // Gesyncte data van de oude repo mag niet blijven staan
                foreach (['repo_commits', 'repo_pull_requests', 'repo_issues', 'repo_collaborators'] as $table) {
                    $pdo->prepare("DELETE FROM {$table} WHERE team_id = :id")->execute(['id' => $id]);
                }
                $pdo->prepare(
                    'UPDATE teams SET last_synced_at = NULL, last_repo_pushed_at = NULL, collaborators_synced_at = NULL,
                       collaborators_detected = NULL, branch_count = 0, last_sync_cost = NULL WHERE id = :id'
                )->execute(['id' => $id]);
            }
            if (isset($fields['expectedMembers'])) {
                $this->replaceExpected($id, $fields['expectedMembers']);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $this->translate($e);
        }

        if (isset($fields['repoFullName']) && $oldRepo !== $fields['repoFullName']) {
            $this->forgetIfUnused((string) $oldRepo);
        }
        return $this->find($id);
    }

    public function delete(int $id): void
    {
        $pdo = ($this->db)();
        $stmt = $pdo->prepare('SELECT repo_full_name FROM teams WHERE id = :id');
        $stmt->execute(['id' => $id]);
        $repo = $stmt->fetchColumn();
        if ($repo === false) {
            throw new HttpException(404, 'Team niet gevonden');
        }
        // FK-cascade ruimt de gesyncte data en verwachte leden op
        $pdo->prepare('DELETE FROM teams WHERE id = :id')->execute(['id' => $id]);
        $this->forgetIfUnused((string) $repo);
    }

    /**
     * Minimaal één klas, en alleen klassen die aan het project gekoppeld zijn.
     *
     * @param list<int> $contextIds
     */
    private function assertContexts(int $projectId, array $contextIds): void
    {
        if ($contextIds === []) {
            throw new HttpException(422, 'Kies minimaal één klas voor het team');
        }
        $in = implode(',', array_map('intval', $contextIds));
        $stmt = ($this->db)()->prepare("SELECT COUNT(*) FROM project_contexts WHERE project_id = :p AND context_id IN ({$in})");
        $stmt->execute(['p' => $projectId]);
        if ((int) $stmt->fetchColumn() !== count(array_unique($contextIds))) {
            throw new HttpException(422, 'Een team kan alleen aan klassen van zijn project gekoppeld worden');
        }
    }

    /** @param list<int> $contextIds */
    private function replaceContexts(int $teamId, array $contextIds): void
    {
        $pdo = ($this->db)();
        $pdo->prepare('DELETE FROM team_contexts WHERE team_id = :t')->execute(['t' => $teamId]);
        $stmt = $pdo->prepare('INSERT IGNORE INTO team_contexts (team_id, context_id) VALUES (:t, :c)');
        foreach ($contextIds as $c) {
            $stmt->execute(['t' => $teamId, 'c' => $c]);
        }
    }

    /** @param list<string> $expected */
    private function replaceExpected(int $teamId, array $expected): void
    {
        $pdo = ($this->db)();
        $pdo->prepare('DELETE FROM team_expected_members WHERE team_id = :t')->execute(['t' => $teamId]);
        if ($expected === []) {
            return;
        }
        $stmt = $pdo->prepare('INSERT IGNORE INTO team_expected_members (team_id, github_identifier) VALUES (:t, :g)');
        foreach ($expected as $handle) {
            $stmt->execute(['t' => $teamId, 'g' => $handle]);
        }
    }

    /** ETag-cache van een repo opruimen zodra geen enkel team die nog gebruikt. */
    private function forgetIfUnused(string $repo): void
    {
        $stmt = ($this->db)()->prepare('SELECT COUNT(*) FROM teams WHERE repo_full_name = :r');
        $stmt->execute(['r' => $repo]);
        if ((int) $stmt->fetchColumn() === 0) {
            $this->github->forgetRepo($repo);
        }
    }

    private function translate(Throwable $e): Throwable
    {
        return ($e instanceof PDOException && ($e->errorInfo[1] ?? 0) === 1062)
            ? new HttpException(409, 'Deze repository is al toegevoegd aan dit project')
            : $e;
    }
}
