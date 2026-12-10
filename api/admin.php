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

switch ($a) {

/* ---------- Demandes ---------- */
case 'demandes': {
  $type = (string)($_GET['type'] ?? '');
  $where = []; $p = [];
  if ($type === 'atraiter') $where[] = "traitee=0 AND type IN ('formulaire','membre','inscription')";
  elseif (in_array($type, ['formulaire', 'membre', 'clic', 'inscription'], true)) { $where[] = 'type=?'; $p[] = $type; }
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

default: require __DIR__ . '/modules.php';
}
