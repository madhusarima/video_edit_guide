<?php
// Shared list for the Office Task Tracker. The page and the desktop app call this file.
// Database details and the access token live in config.php, which is NOT part of the repository:
//   <?php return ['token' => '...', 'password_hash' => password_hash('install-password', PASSWORD_DEFAULT),
//                 'dsn' => 'mysql:host=localhost;dbname=...;charset=utf8mb4', 'user' => '...', 'pass' => '...'];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-Token');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) fail(503, 'not configured');
$cfg = require $cfgFile;
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'POST only');
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in) || !isset($in['op'])) fail(400, 'bad request');

try {
  $db = new PDO($cfg['dsn'], $cfg['user'] ?? null, $cfg['pass'] ?? null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
} catch (Exception $e) { fail(500, 'database unavailable'); }

function time_ok($t) { return is_string($t) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $t) ? $t : null; }
$mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
$db->exec('CREATE TABLE IF NOT EXISTS repeats (
  id VARCHAR(36) PRIMARY KEY, title VARCHAR(200) NOT NULL, urgent TINYINT NOT NULL DEFAULT 0,
  freq VARCHAR(10) NOT NULL, start_date VARCHAR(10) NOT NULL, last_made VARCHAR(10) NULL,
  added_by VARCHAR(20) NOT NULL, created_at BIGINT NOT NULL)');
$db->exec('CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(36) PRIMARY KEY, title VARCHAR(200) NOT NULL, due_date VARCHAR(10) NOT NULL,
  urgent TINYINT NOT NULL DEFAULT 0, done TINYINT NOT NULL DEFAULT 0, done_on VARCHAR(10) NULL,
  added_by VARCHAR(20) NOT NULL, repeat_id VARCHAR(36) NULL, repeat_label VARCHAR(80) NULL,
  created_at BIGINT NOT NULL, UNIQUE (repeat_id, due_date)' . ($mysql ? ', INDEX tasks_done_idx (done, done_on)' : '') . ')');
if (!$mysql) $db->exec('CREATE INDEX IF NOT EXISTS tasks_done_idx ON tasks (done, done_on)');

// Older installs lack newer columns; add them once.
foreach ([['tasks', 'due_time', 'VARCHAR(5) NULL'], ['repeats', 'due_time', 'VARCHAR(5) NULL'], ['tasks', 'remind_days', 'INT NULL'], ['tasks', 'seen_on', 'VARCHAR(10) NULL']] as $c) {
  try { $db->query("SELECT {$c[1]} FROM {$c[0]} LIMIT 1")->fetchAll(); }
  catch (Exception $e) { $db->exec("ALTER TABLE {$c[0]} ADD COLUMN {$c[1]} {$c[2]}"); }
}
$db->exec('CREATE TABLE IF NOT EXISTS attempts (ip VARCHAR(45) PRIMARY KEY, n INT NOT NULL, t BIGINT NOT NULL)');

// First-time install password. Right password: hand back the access token. Five wrong tries lock that address for 15 minutes.
if ($in['op'] === 'unlock') {
  $ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45);
  $q = $db->prepare('SELECT n, t FROM attempts WHERE ip = ?'); $q->execute([$ip]); $a = $q->fetch();
  $now = time();
  if ($a && $now - (int)$a['t'] > 900) { $db->prepare('DELETE FROM attempts WHERE ip = ?')->execute([$ip]); $a = false; }
  if ($a && (int)$a['n'] >= 5) fail(429, 'too many tries');
  if (!empty($cfg['password_hash']) && password_verify((string)($in['password'] ?? ''), $cfg['password_hash'])) {
    $db->prepare('DELETE FROM attempts WHERE ip = ?')->execute([$ip]);
    echo json_encode(['token' => $cfg['token']]);
    exit;
  }
  if ($a) $db->prepare('UPDATE attempts SET n = n + 1, t = ? WHERE ip = ?')->execute([$now, $ip]);
  else $db->prepare('INSERT INTO attempts (ip, n, t) VALUES (?,?,?)')->execute([$ip, 1, $now]);
  fail(401, 'wrong password');
}
if (!hash_equals((string)$cfg['token'], (string)($_SERVER['HTTP_X_TOKEN'] ?? ''))) fail(401, 'bad token');

function uid() { return bin2hex(random_bytes(16)); }
function now_ms() { return (int)round(microtime(true) * 1000); }
function str($v, $max) { $v = trim((string)$v); return mb_substr($v, 0, $max); }
function date_ok($v) { return is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v); }
function role_ok($v) { return $v === 'principal' ? 'principal' : 'assistant'; }
function rows($stmt) {
  $out = [];
  foreach ($stmt->fetchAll() as $r) {
    foreach (['urgent', 'done'] as $k) if (isset($r[$k])) $r[$k] = (int)$r[$k];
    $r['created_at'] = (int)$r['created_at'];
    $out[] = $r;
  }
  return $out;
}

$op = $in['op'];
switch ($op) {
  case 'list': {
    $cutoff = date_ok($in['cutoff'] ?? null) ? $in['cutoff'] : '0000-00-00';
    $p = $db->query('SELECT * FROM tasks WHERE done = 0');
    $d = $db->prepare('SELECT * FROM tasks WHERE done = 1 AND done_on >= ?'); $d->execute([$cutoff]);
    $r = $db->query('SELECT * FROM repeats');
    echo json_encode(['pending' => rows($p), 'done' => rows($d), 'repeats' => rows($r)]);
    break;
  }
  case 'addTask': {
    $title = str($in['title'] ?? '', 200);
    if ($title === '' || !date_ok($in['due_date'] ?? null)) fail(400, 'title and date needed');
    $s = $db->prepare('INSERT INTO tasks (id, title, due_date, due_time, remind_days, urgent, added_by, created_at) VALUES (?,?,?,?,?,?,?,?)');
    $s->execute([uid(), $title, $in['due_date'], time_ok($in['due_time'] ?? null), isset($in['remind_days']) && (int)$in['remind_days'] > 0 ? min(60, (int)$in['remind_days']) : null, empty($in['urgent']) ? 0 : 1, role_ok($in['added_by'] ?? ''), now_ms()]);
    echo json_encode(['ok' => true]);
    break;
  }
  case 'addRepeat': {
    $title = str($in['title'] ?? '', 200);
    if ($title === '' || !date_ok($in['start_date'] ?? null) || !in_array($in['freq'] ?? '', ['daily', 'weekdays', 'weekly', 'monthly'], true)) fail(400, 'bad repeat');
    $s = $db->prepare('INSERT INTO repeats (id, title, due_time, urgent, freq, start_date, added_by, created_at) VALUES (?,?,?,?,?,?,?,?)');
    $s->execute([uid(), $title, time_ok($in['due_time'] ?? null), empty($in['urgent']) ? 0 : 1, $in['freq'], $in['start_date'], role_ok($in['added_by'] ?? ''), now_ms()]);
    echo json_encode(['ok' => true]);
    break;
  }
  case 'patchTask': {
    $id = str($in['id'] ?? '', 36);
    $sets = []; $vals = [];
    if (array_key_exists('done', $in)) { $sets[] = 'done = ?'; $vals[] = empty($in['done']) ? 0 : 1; }
    if (array_key_exists('done_on', $in)) { $sets[] = 'done_on = ?'; $vals[] = date_ok($in['done_on']) ? $in['done_on'] : null; }
    if (array_key_exists('seen_on', $in)) { $sets[] = 'seen_on = ?'; $vals[] = date_ok($in['seen_on']) ? $in['seen_on'] : null; }
    if (array_key_exists('urgent', $in)) { $sets[] = 'urgent = ?'; $vals[] = empty($in['urgent']) ? 0 : 1; }
    if ($id === '' || !$sets) fail(400, 'nothing to change');
    $vals[] = $id;
    $db->prepare('UPDATE tasks SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    echo json_encode(['ok' => true]);
    break;
  }
  case 'deleteTask': {
    $db->prepare('DELETE FROM tasks WHERE id = ?')->execute([str($in['id'] ?? '', 36)]);
    echo json_encode(['ok' => true]);
    break;
  }
  case 'deleteRepeat': {
    $id = str($in['id'] ?? '', 36);
    $db->prepare('UPDATE tasks SET repeat_id = NULL WHERE repeat_id = ?')->execute([$id]);
    $db->prepare('DELETE FROM repeats WHERE id = ?')->execute([$id]);
    echo json_encode(['ok' => true]);
    break;
  }
  case 'generate': { // make one dated copy of a repeating task; safe to call twice
    $rid = str($in['repeat_id'] ?? '', 36);
    if (!date_ok($in['due_date'] ?? null)) fail(400, 'bad date');
    $q = $db->prepare('SELECT * FROM repeats WHERE id = ?'); $q->execute([$rid]);
    $r = $q->fetch();
    if (!$r) fail(404, 'no such repeat');
    $ins = $db->prepare('INSERT ' . ($mysql ? 'IGNORE' : 'OR IGNORE') . ' INTO tasks (id, title, due_date, due_time, urgent, added_by, repeat_id, repeat_label, created_at) VALUES (?,?,?,?,?,?,?,?,?)');
    $ins->execute([uid(), $r['title'], $in['due_date'], $r['due_time'], (int)$r['urgent'], $r['added_by'], $rid, str($in['repeat_label'] ?? '', 80), now_ms()]);
    $db->prepare('UPDATE repeats SET last_made = ? WHERE id = ?')->execute([$in['due_date'], $rid]);
    echo json_encode(['ok' => true]);
    break;
  }
  default: fail(400, 'unknown operation');
}
