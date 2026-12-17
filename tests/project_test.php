<?php

declare(strict_types=1);

// Alleen met een database waarvan de naam op _test eindigt:
//   DB_HOST=127.0.0.1 DB_PORT=3307 DB_NAME=glr_beroeps2_test DB_USER=… DB_PASS=… php tests/project_test.php

use App\Config\Config;
use App\Http\HttpException;
use App\Services\GitHubClientService;
use App\Services\GitHubGraphQLService;
use App\Services\ProjectService;
use App\Services\TeamAnalyticsService;
use App\Services\TeamService;

spl_autoload_register(static function (string $class): void {
    $file = dirname(__DIR__) . '/src/' . str_replace('\\', '/', substr($class, 4)) . '.php';
    if (str_starts_with($class, 'App\\') && is_file($file)) {
        require $file;
    }
});

$failures = 0;
function check(string $name, mixed $actual, mixed $expected): void
{
    global $failures;
    if ($actual === $expected) {
        echo "  ok   {$name}\n";
        return;
    }
    $failures++;
    echo "  FAIL {$name}\n    verwacht: " . json_encode($expected) . "\n    kreeg:    " . json_encode($actual) . "\n";
}

/** Verwacht een HttpException met deze status. */
function throwsStatus(string $name, int $status, callable $fn): void
{
    try {
        $fn();
        check($name, 'geen fout', "HTTP {$status}");
    } catch (HttpException $e) {
        check($name, $e->status, $status);
    }
}

$name = getenv('DB_NAME') ?: '';
if (!str_ends_with($name, '_test')) {
    echo "DB-tests overgeslagen (DB_NAME moet op _test eindigen)\n";
    exit(0);
}

$pdo = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', getenv('DB_HOST') ?: '127.0.0.1', (int) (getenv('DB_PORT') ?: 3306), $name),
    getenv('DB_USER') ?: '', getenv('DB_PASS') ?: '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false,
    ]);
$pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci, time_zone = '+00:00'");
$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
foreach ($pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $t) {
    $pdo->exec("DROP TABLE `{$t}`");
}
$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
$sql = preg_replace('/^--.*$/m', '', (string) file_get_contents(dirname(__DIR__) . '/sql/schema.sql'));
foreach (array_filter(array_map('trim', explode(";\n", (string) $sql))) as $stmt) {
    $pdo->exec($stmt);
}

$db = static fn () => $pdo;
$config = new Config('test', false, '', 0, '', '', '', '', [], '', 'x', 60);
$github = new GitHubClientService($db, $config);
$projects = new ProjectService($db, $github);
$teams = new TeamService($db, $github);
$analytics = new TeamAnalyticsService($db, $github, new GitHubGraphQLService($db, $github, $config), $config);

// Klassen: D2A, D2B en D2C voor BEROEPS2 2026-2027, plus een andere jaargang en een ander vak
$pdo->exec("INSERT INTO academic_contexts (id, school_year, course_code, class_name, inactivity_threshold_days) VALUES
    (1, '2026-2027', 'BEROEPS2', 'D2A', 7), (2, '2026-2027', 'BEROEPS2', 'D2B', 14), (3, '2026-2027', 'BEROEPS2', 'D2C', 7),
    (4, '2027-2028', 'BEROEPS2', 'D2A', 7), (5, '2026-2027', 'ANDERS', 'D2A', 7)");

echo "projecten · aanmaken en validatie\n";
$web = $projects->create('2026-2027', 'BEROEPS2', 'Webshop', [1, 2]);
check('project met twee klassen', [$web['name'], $web['contextIds'], $web['teamCount']], ['Webshop', [1, 2], 0]);
throwsStatus('dubbele naam in zelfde jaar/vak', 409, fn () => $projects->create('2026-2027', 'BEROEPS2', 'Webshop', [3]));
check('dezelfde naam in andere jaargang mag', $projects->create('2027-2028', 'BEROEPS2', 'Webshop', [4])['schoolYear'], '2027-2028');
throwsStatus('klas uit andere jaargang', 422, fn () => $projects->create('2026-2027', 'BEROEPS2', 'Fout', [4]));
throwsStatus('klas uit ander vak', 422, fn () => $projects->create('2026-2027', 'BEROEPS2', 'Fout', [5]));
throwsStatus('onbekende klas', 422, fn () => $projects->create('2026-2027', 'BEROEPS2', 'Fout', [999]));
throwsStatus('zonder klassen', 422, fn () => $projects->create('2026-2027', 'BEROEPS2', 'Fout', []));
check('mislukte create liet niets achter', (int) $pdo->query("SELECT COUNT(*) FROM projects WHERE name = 'Fout'")->fetchColumn(), 0);
$app = $projects->create('2026-2027', 'BEROEPS2', 'Mobiele app', [1]);

echo "teams · per project, dezelfde repo in twee projecten\n";
$a = $teams->create($web['id'], [1], 'Team A', 'o/shop-a', []);
check('team heeft project en klas', [$a['projectId'], $a['contextIds']], [$web['id'], [1]]);
$sameRepo = $teams->create($app['id'], [1], 'Team A (app)', 'o/shop-a', []);
check('dezelfde repo mag in een ander project', $sameRepo['projectId'], $app['id']);
throwsStatus('dezelfde repo twee keer in één project', 409, fn () => $teams->create($web['id'], [2], 'Dubbel', 'o/shop-a', []));
throwsStatus('team zonder klas', 422, fn () => $teams->create($web['id'], [], 'Zonder', 'o/x', []));
throwsStatus('klas buiten het project', 422, fn () => $teams->create($app['id'], [2], 'Buiten', 'o/y', []));
throwsStatus('onbekend project', 422, fn () => $teams->create(999, [1], 'Nergens', 'o/z', []));
$b = $teams->create($web['id'], [2], 'Team B', 'o/shop-b', []);
$combi = $teams->create($web['id'], [1, 2], 'Combi', 'o/shop-combi', []);
check('combiteam heeft twee klassen', $combi['contextIds'], [1, 2]);

echo "dashboard · per klas en project\n";
$ids = static fn (array $d): array => array_map(static fn (array $t) => $t['teamName'], $d['teams']);
$d1 = $analytics->getContextDashboardData(1, $web['id'], false, 'all', false);
check('D2A ziet eigen team en combiteam', $ids($d1), ['Combi', 'Team A']);
$d2 = $analytics->getContextDashboardData(2, $web['id'], false, 'all', false);
check('D2B ziet eigen team en combiteam', $ids($d2), ['Combi', 'Team B']);
check('team kent al zijn klassen', $d2['teams'][0]['contextIds'], [1, 2]);
check('instellingen komen van de bekeken klas', [$d1['context']['inactivityThresholdDays'], $d2['context']['inactivityThresholdDays']], [7, 14]);
check('ander project in dezelfde klas: apart', $ids($analytics->getContextDashboardData(1, $app['id'], false, 'all', false)), ['Team A (app)']);
throwsStatus('project dat niet bij de klas hoort', 404, fn () => $analytics->getContextDashboardData(3, $web['id'], false, 'all', false));
$td = $analytics->getTeamDashboardData($combi['id'], false, 'all', false, 2);
check('teamverversing met expliciete klas', $td['team']['teamName'], 'Combi');

echo "projecten · klassen loskoppelen\n";
throwsStatus('klas met alleen-daar-teams loskoppelen', 409, fn () => $projects->update($web['id'], ['contextIds' => [1]]));
check('niets gewijzigd na de fout', $projects->find($web['id'])['contextIds'], [1, 2]);
$projects->delete($app['id']);
$teams->update($b['id'], ['contextIds' => [1, 2]]);
$projects->update($web['id'], ['contextIds' => [1]]);
check('combiteams verliezen alleen de koppeling', [$projects->find($web['id'])['contextIds'], $teams->find($combi['id'])['contextIds'], $teams->find($b['id'])['contextIds']], [[1], [1], [1]]);
$projects->update($web['id'], ['contextIds' => [1, 3], 'name' => 'Webshop 2']);
check('klas erbij en hernoemen', [$projects->find($web['id'])['name'], $projects->find($web['id'])['contextIds']], ['Webshop 2', [1, 3]]);
throwsStatus('team naar klas buiten project', 422, fn () => $teams->update($a['id'], ['contextIds' => [2]]));

echo "projecten · verwijderen\n";
$before = (int) $pdo->query('SELECT COUNT(*) FROM teams')->fetchColumn();
$removed = $projects->delete($web['id']);
check('teams van het project zijn weg (cascade)', [$removed, (int) $pdo->query('SELECT COUNT(*) FROM teams WHERE project_id = ' . $web['id'])->fetchColumn()], [3, 0]);
check('team_contexts opgeruimd', (int) $pdo->query('SELECT COUNT(*) FROM team_contexts')->fetchColumn(), 0);
check('klassen blijven bestaan', (int) $pdo->query('SELECT COUNT(*) FROM academic_contexts')->fetchColumn(), 5);
check('andere jaargang-project blijft', count($projects->list()), 1);
throwsStatus('onbekend project', 404, fn () => $projects->delete($web['id']));

echo $failures === 0 ? "\nAlles OK\n" : "\n{$failures} test(s) mislukt\n";
exit($failures === 0 ? 0 : 1);
