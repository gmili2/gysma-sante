<?php
/* Gysma Santé : outils communs de l'API (base, sécurité, contenu public).
   Les données vivent HORS du dossier public : ~/gysma-data (base SQLite). */
declare(strict_types=1);

const SITE_ROOT = __DIR__ . '/..';
const CONTENT_KEYS = ['settings', 'formations', 'sessions', 'videos', 'avis', 'articles'];
const STATUTS = ['nouveau', 'contacte', 'attente', 'inscrit', 'termine', 'perdu'];

function data_dir(): string {
  $d = getenv('GYSMA_DATA') ?: dirname(__DIR__, 2) . '/gysma-data';
  if (!is_dir($d)) { mkdir($d, 0700, true); }
  return $d;
}

function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  $pdo = new PDO('sqlite:' . data_dir() . '/gysma.sqlite');
  $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
  $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON;');
  $pdo->exec("
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS content (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER);
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY, created INTEGER, updated INTEGER,
      nom TEXT DEFAULT '', tel TEXT DEFAULT '', tel_norm TEXT DEFAULT '', ville TEXT DEFAULT '', profil TEXT DEFAULT '',
      email TEXT DEFAULT '', formation TEXT DEFAULT '', session TEXT DEFAULT '',
      statut TEXT DEFAULT 'nouveau', montant INTEGER DEFAULT 0, paye INTEGER DEFAULT 0,
      notes TEXT DEFAULT '', source TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS clients_tel ON clients(tel_norm);
    CREATE TABLE IF NOT EXISTS demandes (
      id INTEGER PRIMARY KEY, ts INTEGER, type TEXT, client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      nom TEXT DEFAULT '', tel TEXT DEFAULT '', ville TEXT DEFAULT '', formation TEXT DEFAULT '', session TEXT DEFAULT '',
      message TEXT DEFAULT '', label TEXT DEFAULT '', page TEXT DEFAULT '', traitee INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS demandes_ts ON demandes(ts);
    CREATE TABLE IF NOT EXISTS hits (ip TEXT, kind TEXT, ts INTEGER);
    CREATE INDEX IF NOT EXISTS hits_ip ON hits(ip, kind, ts);
  ");
  // Premier lancement : contenu de départ = le site actuel (api/seed.json)
  if (!(int)$pdo->query('SELECT COUNT(*) FROM content')->fetchColumn()) {
    $seed = json_decode((string)file_get_contents(__DIR__ . '/seed.json'), true) ?: [];
    foreach (CONTENT_KEYS as $k) { if (isset($seed[$k])) content_put($k, $seed[$k], false); }
  }
  return $pdo;
}

function meta_get(string $k): ?string {
  $s = db()->prepare('SELECT v FROM meta WHERE k=?'); $s->execute([$k]);
  $v = $s->fetchColumn(); return $v === false ? null : (string)$v;
}
function meta_set(string $k, string $v): void {
  db()->prepare('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')->execute([$k, $v]);
}

function content_get(string $k) {
  $s = db()->prepare('SELECT v FROM content WHERE k=?'); $s->execute([$k]);
  $v = $s->fetchColumn(); return $v === false ? null : json_decode((string)$v, true);
}
function content_put(string $k, $v, bool $publish = true): void {
  db()->prepare('INSERT INTO content(k,v,updated) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated')
    ->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE), time()]);
  if ($publish) publish_site();
}

/* Génère contenu/site.js : le site public le lit avant data.js (window.SITE). */
function publish_site(): void {
  $all = [];
  foreach (CONTENT_KEYS as $k) $all[$k] = content_get($k) ?? [];
  $set = $all['settings'];
  $cats = $set['categories'] ?? [];
  $catalogue = array_map(fn($c) => ['id' => $c['id'], 'title' => $c['title'], 'note' => $c['note'] ?? '', 'items' => []], $cats);
  $idx = array_flip(array_column($cats, 'id'));
  $avance = []; $etabPar = []; $fiches = [];
  $ficheKeys = ['description', 'duree', 'programme', 'prerequis', 'certificat', 'faq'];
  foreach ($all['formations'] as $f) {
    if (empty($f['nom']) || !isset($idx[$f['cat'] ?? ''])) continue;
    if (!empty($f['masque'])) continue;
    $catalogue[$idx[$f['cat']]]['items'][] = $f['nom'];
    if (($f['niveau'] ?? '') === 'avance') $avance[] = $f['nom'];
    if (($f['etab'] ?? 'gysma') !== 'gysma') $etabPar[$f['nom']] = $f['etab'];
    $fiche = [];
    foreach ($ficheKeys as $fk) { if (!empty($f[$fk])) $fiche[$fk] = $f[$fk]; }
    if ($fiche) $fiches[$f['nom']] = $fiche;
  }
  $site = [
    'settings' => $set, 'catalogue' => $catalogue, 'avance' => $avance, 'etabPar' => (object)$etabPar,
    'fiches' => (object)$fiches, 'sessions' => array_values($all['sessions']), 'videos' => array_values($all['videos']),
    'avis' => array_values(array_filter($all['avis'], fn($a) => empty($a['masque']))),
    'articles' => array_values(array_filter($all['articles'], fn($a) => empty($a['brouillon']))),
    'version' => time()
  ];
  $js = "/* Généré par l'admin : ne pas modifier à la main. */\nwindow.SITE = " .
    json_encode($site, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . ";\n";
  $dir = SITE_ROOT . '/contenu';
  if (!is_dir($dir)) mkdir($dir, 0755, true);
  $tmp = $dir . '/.site.js.' . bin2hex(random_bytes(4));
  file_put_contents($tmp, $js);
  chmod($tmp, 0644);
  rename($tmp, $dir . '/site.js');
}

/* ---------- Requêtes / réponses ---------- */
function out($data, int $code = 200): never {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}
function fail(string $msg, int $code = 400): never { out(['ok' => false, 'error' => $msg], $code); }
function body(): array {
  $raw = file_get_contents('php://input') ?: '';
  if (strlen($raw) > 4_000_000) fail('Requête trop volumineuse.', 413);
  $j = json_decode($raw, true);
  return is_array($j) ? $j : [];
}
function client_ip(): string {
  return (string)($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '0');
}
function str(array $a, string $k, int $max = 200): string {
  $v = $a[$k] ?? '';
  if (!is_scalar($v)) return '';
  $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v) ?? '');
  return mb_substr($v, 0, $max);
}
function tel_norm(string $t): string {
  $d = preg_replace('/\D+/', '', $t) ?? '';
  if (str_starts_with($d, '00')) $d = substr($d, 2);
  if (str_starts_with($d, '0') && strlen($d) === 10) $d = '212' . substr($d, 1);
  return $d;
}

/* Limite de fréquence : $max actions de type $kind par IP sur $win secondes */
function rate_limited(string $kind, int $max, int $win): bool {
  $ip = client_ip(); $now = time();
  db()->prepare('DELETE FROM hits WHERE ts < ?')->execute([$now - 86400]);
  $s = db()->prepare('SELECT COUNT(*) FROM hits WHERE ip=? AND kind=? AND ts>?');
  $s->execute([$ip, $kind, $now - $win]);
  return (int)$s->fetchColumn() >= $max;
}
function hit(string $kind): void {
  db()->prepare('INSERT INTO hits(ip,kind,ts) VALUES(?,?,?)')->execute([client_ip(), $kind, time()]);
}

/* ---------- Session admin ---------- */
function admin_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  session_name('GSADMIN');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
    'httponly' => true, 'samesite' => 'Strict']);
  session_save_path(data_dir());
  ini_set('session.gc_maxlifetime', '43200');
  session_start();
}
function is_admin(): bool {
  admin_session();
  if (empty($_SESSION['admin'])) return false;
  if (time() - (int)($_SESSION['seen'] ?? 0) > 43200) { $_SESSION = []; return false; }   // 12 h d'inactivité
  $_SESSION['seen'] = time();
  return true;
}
function require_admin(): void {
  if (!is_admin()) fail('Session expirée : reconnectez-vous.', 401);
  if ($_SERVER['REQUEST_METHOD'] !== 'GET' && !hash_equals((string)($_SESSION['csrf'] ?? ''), (string)($_SERVER['HTTP_X_CSRF'] ?? ''))) {
    fail('Jeton de sécurité invalide : rechargez la page.', 403);
  }
}
