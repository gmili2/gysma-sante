<?php
/* API de l'espace admin. Toutes les actions passent par ?a=… (JSON). */
declare(strict_types=1);
require __DIR__ . '/lib.php';

header('X-Robots-Tag: noindex, nofollow');
$a = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'];

/* ---------- Connexion ---------- */
if ($a === 'me') {
  out(['ok' => true, 'admin' => is_admin(), 'csrf' => is_admin() ? $_SESSION['csrf'] : null, 'setup' => meta_get('admin_hash') !== null]);
}
if ($a === 'login') {
  if ($method !== 'POST') fail('Méthode non autorisée.', 405);
  if (rate_limited('login', 6, 900)) fail('Trop d’essais : patientez 15 minutes.', 429);
  $hash = meta_get('admin_hash');
  $pw = (string)(body()['password'] ?? '');
  if ($hash === null || !password_verify($pw, $hash)) { hit('login'); usleep(400000); fail('Mot de passe incorrect.', 401); }
  admin_session();
  session_regenerate_id(true);
  $_SESSION['admin'] = true; $_SESSION['seen'] = time(); $_SESSION['csrf'] = bin2hex(random_bytes(24));
  out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}
if ($a === 'logout') {
  admin_session(); $_SESSION = []; session_destroy();
  out(['ok' => true]);
}

require_admin();
$pdo = db();
$in = $method === 'POST' && !str_starts_with((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/') ? body() : [];

function bad_url($u): bool { return is_string($u) && preg_match('/^\s*(javascript|data|vbscript):/i', $u) === 1; }
function check_urls($v): void {
  if (is_array($v)) { foreach ($v as $x) check_urls($x); return; }
  if (bad_url($v)) fail('Lien refusé : utilisez une adresse https:// ou un fichier envoyé.');
}
function client_row(array $c): array {
  foreach (['id', 'created', 'updated', 'montant', 'paye'] as $k) $c[$k] = (int)$c[$k];
  unset($c['tel_norm']);
  return $c;
}

switch ($a) {

/* ---------- Tableau de bord ---------- */
case 'dashboard': {
  $now = time(); $d7 = $now - 7 * 86400; $d30 = $now - 30 * 86400;
  $q = fn(string $sql, array $p = []) => (function () use ($pdo, $sql, $p) { $s = $pdo->prepare($sql); $s->execute($p); return $s; })();
  $statuts = [];
  foreach ($q('SELECT statut, COUNT(*) n FROM clients GROUP BY statut')->fetchAll() as $r) $statuts[$r['statut']] = (int)$r['n'];
  $money = $q("SELECT COALESCE(SUM(paye),0) paye, COALESCE(SUM(CASE WHEN statut IN ('inscrit','termine') THEN montant-paye ELSE 0 END),0) reste FROM clients")->fetch();
  out(['ok' => true,
    'clients' => (int)$q('SELECT COUNT(*) FROM clients')->fetchColumn(),
    'nouveaux7' => (int)$q('SELECT COUNT(*) FROM clients WHERE created>?', [$d7])->fetchColumn(),
    'aTraiter' => (int)$q("SELECT COUNT(*) FROM demandes WHERE traitee=0 AND type IN ('formulaire','membre')")->fetchColumn(),
    'clics7' => (int)$q("SELECT COUNT(*) FROM demandes WHERE type='clic' AND ts>?", [$d7])->fetchColumn(),
    'statuts' => $statuts, 'paye' => (int)$money['paye'], 'reste' => (int)$money['reste'],
    'top' => $q("SELECT formation, COUNT(*) n FROM demandes WHERE ts>? AND formation<>'' GROUP BY formation ORDER BY n DESC LIMIT 8", [$d30])->fetchAll(),
    'jours' => $q("SELECT date(ts,'unixepoch') j, COUNT(*) n FROM demandes WHERE ts>? GROUP BY j ORDER BY j", [$d30])->fetchAll(),
    'recentes' => $q('SELECT d.*, c.statut FROM demandes d LEFT JOIN clients c ON c.id=d.client_id ORDER BY d.ts DESC LIMIT 8')->fetchAll()
  ]);
}

/* ---------- Clients ---------- */
case 'clients': {
  $where = []; $p = [];
  $qs = trim((string)($_GET['q'] ?? ''));
  if ($qs !== '') {
    $where[] = '(nom LIKE ? OR tel LIKE ? OR ville LIKE ? OR formation LIKE ? OR notes LIKE ? OR tel_norm LIKE ?)';
    $like = '%' . $qs . '%'; array_push($p, $like, $like, $like, $like, $like, '%' . (preg_replace('/\D+/', '', $qs) ?: '§') . '%');
  }
  $st = (string)($_GET['statut'] ?? '');
  if (in_array($st, STATUTS, true)) { $where[] = 'statut=?'; $p[] = $st; }
  $sql = 'SELECT c.*, (SELECT COUNT(*) FROM demandes d WHERE d.client_id=c.id) nd FROM clients c' .
    ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY updated DESC LIMIT 1000';
  $s = $pdo->prepare($sql); $s->execute($p);
  out(['ok' => true, 'clients' => array_map(fn($c) => client_row($c) + ['nd' => (int)$c['nd']], $s->fetchAll())]);
}
case 'client': {
  $id = (int)($_GET['id'] ?? 0);
  $s = $pdo->prepare('SELECT * FROM clients WHERE id=?'); $s->execute([$id]);
  $c = $s->fetch(); if (!$c) fail('Client introuvable.', 404);
  $d = $pdo->prepare('SELECT * FROM demandes WHERE client_id=? ORDER BY ts DESC'); $d->execute([$id]);
  out(['ok' => true, 'client' => client_row($c), 'demandes' => $d->fetchAll()]);
}
case 'client.save': {
  $c = $in['client'] ?? []; if (!is_array($c)) fail('Données invalides.');
  $f = [];
  foreach (['nom' => 120, 'tel' => 40, 'ville' => 80, 'profil' => 120, 'email' => 160, 'formation' => 200, 'session' => 200, 'notes' => 5000] as $k => $max) $f[$k] = str($c, $k, $max);
  $f['statut'] = in_array($c['statut'] ?? '', STATUTS, true) ? $c['statut'] : 'nouveau';
  $f['montant'] = max(0, (int)($c['montant'] ?? 0)); $f['paye'] = max(0, (int)($c['paye'] ?? 0));
  $f['tel_norm'] = tel_norm($f['tel']);
  if ($f['nom'] === '' && $f['tel'] === '') fail('Indiquez au moins un nom ou un téléphone.');
  $f['updated'] = time();
  $id = (int)($c['id'] ?? 0);
  if ($id) {
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($f)));
    $pdo->prepare("UPDATE clients SET $set WHERE id=?")->execute([...array_values($f), $id]);
  } else {
    if ($f['tel_norm'] !== '') {
      $s = $pdo->prepare('SELECT id, nom FROM clients WHERE tel_norm=?'); $s->execute([$f['tel_norm']]);
      if ($dup = $s->fetch()) fail('Ce numéro existe déjà : fiche de ' . ($dup['nom'] ?: 'client n° ' . $dup['id']) . '.', 409);
    }
    $f['created'] = $f['updated']; $f['source'] = 'admin';
    $cols = implode(',', array_keys($f)); $qm = implode(',', array_fill(0, count($f), '?'));
    $pdo->prepare("INSERT INTO clients($cols) VALUES($qm)")->execute(array_values($f));
    $id = (int)$pdo->lastInsertId();
  }
  out(['ok' => true, 'id' => $id]);
}
case 'client.delete': {
  $pdo->prepare('DELETE FROM clients WHERE id=?')->execute([(int)($in['id'] ?? 0)]);
  out(['ok' => true]);
}
case 'clients.csv': {
  $rows = $pdo->query('SELECT * FROM clients ORDER BY created DESC')->fetchAll();
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="clients-gysma-' . date('Y-m-d') . '.csv"');
  header('Cache-Control: no-store');
  $o = fopen('php://output', 'w');
  fwrite($o, "\xEF\xBB\xBF");
  $cells = fn(array $r) => array_map(fn($v) => preg_match('/^[=+\-@]/', (string)$v) ? "'" . $v : $v, $r);   // pas de formules Excel
  fputcsv($o, ['N°', 'Créé le', 'Nom', 'Téléphone', 'Ville', 'Profil', 'E-mail', 'Formation', 'Session', 'Statut', 'Montant (DH)', 'Payé (DH)', 'Reste (DH)', 'Notes', 'Origine'], ';', '"', '');
  foreach ($rows as $r) fputcsv($o, $cells([$r['id'], date('d/m/Y H:i', (int)$r['created']), $r['nom'], $r['tel'], $r['ville'], $r['profil'], $r['email'],
    $r['formation'], $r['session'], $r['statut'], $r['montant'], $r['paye'], (int)$r['montant'] - (int)$r['paye'], $r['notes'], $r['source']]), ';', '"', '');
  exit;
}

/* ---------- Demandes ---------- */
case 'demandes': {
  $type = (string)($_GET['type'] ?? '');
  $where = []; $p = [];
  if ($type === 'atraiter') $where[] = "traitee=0 AND type IN ('formulaire','membre')";
  elseif (in_array($type, ['formulaire', 'membre', 'clic'], true)) { $where[] = 'type=?'; $p[] = $type; }
  $s = $pdo->prepare('SELECT d.*, c.nom cnom, c.statut FROM demandes d LEFT JOIN clients c ON c.id=d.client_id' .
    ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY d.ts DESC LIMIT 500');
  $s->execute($p);
  out(['ok' => true, 'demandes' => $s->fetchAll()]);
}
case 'demande.update': {
  $pdo->prepare('UPDATE demandes SET traitee=? WHERE id=?')->execute([(int)!empty($in['traitee']), (int)($in['id'] ?? 0)]);
  out(['ok' => true]);
}
case 'demande.delete': {
  $pdo->prepare('DELETE FROM demandes WHERE id=?')->execute([(int)($in['id'] ?? 0)]);
  out(['ok' => true]);
}

/* ---------- Contenu du site ---------- */
case 'content': {
  $r = [];
  foreach (CONTENT_KEYS as $k) $r[$k] = content_get($k);
  out(['ok' => true, 'content' => $r]);
}
case 'content.save': {
  $k = (string)($in['key'] ?? '');
  if (!in_array($k, CONTENT_KEYS, true)) fail('Contenu inconnu.');
  $v = $in['value'] ?? null;
  if (!is_array($v)) fail('Données invalides.');
  if ($k !== 'settings' && array_keys($v) !== range(0, count($v) - 1) && $v !== []) fail('Liste attendue.');
  check_urls($v);
  content_put($k, $v);
  out(['ok' => true]);
}
case 'publish': { publish_site(); out(['ok' => true]); }

/* ---------- Fichiers (vidéos, audios, images) ---------- */
case 'upload': {
  $f = $_FILES['file'] ?? null;
  if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('Envoi du fichier impossible (code ' . (int)($f['error'] ?? -1) . ').');
  $types = [
    'video/mp4' => ['videos', 'mp4'], 'video/quicktime' => ['videos', 'mov'], 'video/webm' => ['videos', 'webm'],
    'audio/mp4' => ['avis', 'm4a'], 'audio/x-m4a' => ['avis', 'm4a'], 'audio/mpeg' => ['avis', 'mp3'], 'audio/ogg' => ['avis', 'ogg'],
    'audio/opus' => ['avis', 'ogg'], 'audio/aac' => ['avis', 'aac'], 'audio/x-hx-aac-adts' => ['avis', 'aac'], 'audio/wav' => ['avis', 'wav'], 'audio/x-wav' => ['avis', 'wav'],
    'video/ogg' => ['avis', 'ogg'], 'application/ogg' => ['avis', 'ogg'],
    'image/jpeg' => ['images', 'jpg'], 'image/png' => ['images', 'png'], 'image/webp' => ['images', 'webp']
  ];
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
  // Un .m4a peut être reconnu comme vidéo MP4 : on suit le choix de l'admin
  $want = (string)($_POST['kind'] ?? '');
  if ($want === 'avis' && $mime === 'video/mp4') $mime = 'audio/mp4';
  if (!isset($types[$mime])) fail('Format non accepté (' . $mime . '). Vidéos : MP4. Audios : M4A, MP3, OGG. Images : JPG, PNG, WebP.');
  [$dir, $ext] = $types[$mime];
  $abs = SITE_ROOT . '/uploads/' . $dir;
  if (!is_dir($abs)) mkdir($abs, 0755, true);
  $name = date('Ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
  if (!move_uploaded_file($f['tmp_name'], $abs . '/' . $name)) fail('Impossible d’enregistrer le fichier.', 500);
  chmod($abs . '/' . $name, 0644);
  out(['ok' => true, 'path' => 'uploads/' . $dir . '/' . $name, 'size' => (int)$f['size']]);
}
case 'file.delete': {
  $p = (string)($in['path'] ?? '');
  if (!preg_match('#^uploads/(videos|avis|images)/[0-9]{8}-[a-f0-9]{12}\.[a-z0-9]{2,4}$#', $p)) fail('Fichier non supprimable.');
  @unlink(SITE_ROOT . '/' . $p);
  out(['ok' => true]);
}

/* ---------- Mot de passe ---------- */
case 'password': {
  $old = (string)($in['old'] ?? ''); $new = (string)($in['new'] ?? '');
  if (!password_verify($old, (string)meta_get('admin_hash'))) fail('Mot de passe actuel incorrect.');
  if (mb_strlen($new) < 10) fail('Le nouveau mot de passe doit faire au moins 10 caractères.');
  meta_set('admin_hash', password_hash($new, PASSWORD_DEFAULT));
  out(['ok' => true]);
}

default: fail('Action inconnue.', 404);
}
