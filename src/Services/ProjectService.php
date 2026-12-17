<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\HttpException;
use Closure;
use PDO;
use PDOException;
use Throwable;

/**
 * CRUD voor projecten: een opdracht binnen een vak in één schooljaar, gekoppeld aan één of meer klassen
 * (academic_contexts) van datzelfde vak en schooljaar. Teams horen bij een project.
 */
final class ProjectService
{
    /** @param Closure(): PDO $db */
    public function __construct(private readonly Closure $db, private readonly ?GitHubClientService $github = null)
    {
    }

    /**
     * @param array<string, mixed> $row
     * @param list<int> $contextIds
     * @param array<int, int> $teamCounts klas-id => aantal teams van dit project in die klas
     * @return array<string, mixed>
     */
    private static function map(array $row, array $contextIds, array $teamCounts, int $teamCount): array
    {
        return [
            'id' => (int) $row['id'],
            'schoolYear' => $row['school_year'],
            'courseCode' => $row['course_code'],
            'name' => $row['name'],
            'contextIds' => $contextIds,
            'teamCounts' => (object) $teamCounts,
            'teamCount' => $teamCount,
            'createdAt' => Dates::fromDb($row['created_at']),
        ];
    }

    /** @return list<array<string, mixed>> */
    public function list(): array
    {
        return $this->load('');
    }

    /** @return array<string, mixed> */
    public function find(int $id): array
    {
        $rows = $this->load('WHERE p.id = :id', ['id' => $id]);
        if ($rows === []) {
            throw new HttpException(404, 'Project niet gevonden');
        }
        return $rows[0];
    }

    /**
     * @param array<string, mixed> $params
     * @return list<array<string, mixed>>
     */
    private function load(string $where, array $params = []): array
    {
        $pdo = ($this->db)();
        $stmt = $pdo->prepare("SELECT p.* FROM projects p {$where} ORDER BY p.school_year DESC, p.course_code, p.name, p.id");
        $stmt->execute($params);
        $projects = $stmt->fetchAll();
        if ($projects === []) {
            return [];
        }
        $ids = implode(',', array_map(static fn (array $p): int => (int) $p['id'], $projects));

        $contexts = [];
        foreach ($pdo->query("SELECT project_id, context_id FROM project_contexts WHERE project_id IN ({$ids}) ORDER BY context_id")->fetchAll() as $r) {
            $contexts[(int) $r['project_id']][] = (int) $r['context_id'];
        }
        $counts = [];
        $totals = [];
        foreach ($pdo->query(
            "SELECT t.project_id, tc.context_id, COUNT(*) AS n FROM teams t
             JOIN team_contexts tc ON tc.team_id = t.id WHERE t.project_id IN ({$ids}) GROUP BY t.project_id, tc.context_id"
        )->fetchAll() as $r) {
            $counts[(int) $r['project_id']][(int) $r['context_id']] = (int) $r['n'];
        }
        foreach ($pdo->query("SELECT project_id, COUNT(*) AS n FROM teams WHERE project_id IN ({$ids}) GROUP BY project_id")->fetchAll() as $r) {
            $totals[(int) $r['project_id']] = (int) $r['n'];
        }

        return array_map(
            static fn (array $p): array => self::map($p, $contexts[(int) $p['id']] ?? [], $counts[(int) $p['id']] ?? [], $totals[(int) $p['id']] ?? 0),
            $projects
        );
    }

    /** @param list<int> $contextIds */
    public function create(string $schoolYear, string $courseCode, string $name, array $contextIds): array
    {
        $pdo = ($this->db)();
        $pdo->beginTransaction();
        try {
            $this->assertContexts($schoolYear, $courseCode, $contextIds);
            $pdo->prepare('INSERT INTO projects (school_year, course_code, name) VALUES (:y, :c, :n)')
                ->execute(['y' => $schoolYear, 'c' => $courseCode, 'n' => $name]);
            $id = (int) $pdo->lastInsertId();
            $this->insertContexts($id, $contextIds);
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
     * Klassen loskoppelen mag alleen als geen team daardoor zonder klas komt te staan; teams die ook aan een
     * andere klas van het project hangen (combiteams) verliezen alleen die koppeling.
     *
     * @param array{name?: string, contextIds?: list<int>} $fields
     * @return array<string, mixed>
     */
    public function update(int $id, array $fields): array
    {
        $pdo = ($this->db)();
        $pdo->beginTransaction();
        try {
            $lock = $pdo->prepare('SELECT school_year, course_code FROM projects WHERE id = :id FOR UPDATE');
            $lock->execute(['id' => $id]);
            $project = $lock->fetch();
            if ($project === false) {
                throw new HttpException(404, 'Project niet gevonden');
            }

            if (isset($fields['name'])) {
                $pdo->prepare('UPDATE projects SET name = :n WHERE id = :id')->execute(['n' => $fields['name'], 'id' => $id]);
            }
            if (isset($fields['contextIds'])) {
                $new = $fields['contextIds'];
                $this->assertContexts($project['school_year'], $project['course_code'], $new);
                $cur = $pdo->prepare('SELECT context_id FROM project_contexts WHERE project_id = :p');
                $cur->execute(['p' => $id]);
                $current = array_map('intval', $cur->fetchAll(PDO::FETCH_COLUMN));
                $removed = array_values(array_diff($current, $new));
                $added = array_values(array_diff($new, $current));

                if ($removed !== []) {
                    $in = implode(',', $removed);
                    $keep = $new === [] ? '0' : implode(',', $new);
                    // Teams van dit project zonder enige resterende klas
                    $orphans = $pdo->prepare(
                        "SELECT COUNT(*) FROM teams t WHERE t.project_id = :p
                           AND EXISTS (SELECT 1 FROM team_contexts x WHERE x.team_id = t.id AND x.context_id IN ({$in}))
                           AND NOT EXISTS (SELECT 1 FROM team_contexts y WHERE y.team_id = t.id AND y.context_id IN ({$keep}))"
                    );
                    $orphans->execute(['p' => $id]);
                    $n = (int) $orphans->fetchColumn();
                    if ($n > 0) {
                        throw new HttpException(409, "Er hangen nog {$n} " . ($n === 1 ? 'team' : 'teams') . ' alleen aan een klas die je loskoppelt: verplaats of verwijder die eerst.');
                    }
                    $pdo->prepare(
                        "DELETE tc FROM team_contexts tc JOIN teams t ON t.id = tc.team_id
                         WHERE t.project_id = :p AND tc.context_id IN ({$in})"
                    )->execute(['p' => $id]);
                    $pdo->exec("DELETE FROM project_contexts WHERE project_id = {$id} AND context_id IN ({$in})");
                }
                $this->insertContexts($id, $added);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $this->translate($e);
        }
        return $this->find($id);
    }

    /** Verwijdert het project en (via FK-cascade) zijn teams en gesyncte data. */
    public function delete(int $id): int
    {
        $pdo = ($this->db)();
        $this->find($id);
        $repos = $pdo->prepare('SELECT DISTINCT repo_full_name FROM teams WHERE project_id = :p');
        $repos->execute(['p' => $id]);
        $repoNames = $repos->fetchAll(PDO::FETCH_COLUMN);
        $count = $pdo->prepare('SELECT COUNT(*) FROM teams WHERE project_id = :p');
        $count->execute(['p' => $id]);
        $teams = (int) $count->fetchColumn();

        $pdo->prepare('DELETE FROM projects WHERE id = :id')->execute(['id' => $id]);

        if ($this->github !== null) {
            $used = $pdo->prepare('SELECT COUNT(*) FROM teams WHERE repo_full_name = :r');
            foreach ($repoNames as $repo) {
                $used->execute(['r' => $repo]);
                if ((int) $used->fetchColumn() === 0) {
                    $this->github->forgetRepo((string) $repo);
                }
            }
        }
        return $teams;
    }

    /** 404 als het project niet aan deze klas gekoppeld is. */
    public function assertLinked(int $projectId, int $contextId): void
    {
        $stmt = ($this->db)()->prepare('SELECT 1 FROM project_contexts WHERE project_id = :p AND context_id = :c');
        $stmt->execute(['p' => $projectId, 'c' => $contextId]);
        if ($stmt->fetchColumn() === false) {
            throw new HttpException(404, 'Project niet gevonden voor deze klas');
        }
    }

    /**
     * Elke klas moet bestaan en hetzelfde schooljaar en vak hebben als het project; minimaal één klas.
     *
     * @param list<int> $contextIds
     */
    private function assertContexts(string $schoolYear, string $courseCode, array $contextIds): void
    {
        if ($contextIds === []) {
            throw new HttpException(422, 'Koppel het project aan minimaal één klas');
        }
        $in = implode(',', array_map('intval', $contextIds));
        $stmt = ($this->db)()->prepare(
            "SELECT COUNT(*) FROM academic_contexts WHERE id IN ({$in}) AND school_year = :y AND course_code = :c"
        );
        $stmt->execute(['y' => $schoolYear, 'c' => $courseCode]);
        if ((int) $stmt->fetchColumn() !== count($contextIds)) {
            throw new HttpException(422, "Klassen moeten bestaan en bij schooljaar {$schoolYear} en vak {$courseCode} horen");
        }
    }

    /** @param list<int> $contextIds */
    private function insertContexts(int $projectId, array $contextIds): void
    {
        $stmt = ($this->db)()->prepare('INSERT IGNORE INTO project_contexts (project_id, context_id) VALUES (:p, :c)');
        foreach ($contextIds as $c) {
            $stmt->execute(['p' => $projectId, 'c' => $c]);
        }
    }

    private function translate(Throwable $e): Throwable
    {
        return ($e instanceof PDOException && ($e->errorInfo[1] ?? 0) === 1062)
            ? new HttpException(409, 'Er bestaat al een project met deze naam voor dit schooljaar en vak')
            : $e;
    }
}
