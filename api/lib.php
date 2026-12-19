<?php
/* Gysma Santé : outils communs de l'API (base, sécurité, contenu public).
   Les données vivent HORS du dossier public : ~/gysma-data (base SQLite). */
declare(strict_types=1);
date_default_timezone_set('Africa/Casablanca');   // dates « du jour », rappels d'appels : heure du Maroc

const SITE_ROOT = __DIR__ . '/..';
const CONTENT_KEYS = ['settings', 'formations', 'sessions', 'videos', 'avis', 'articles'];
const STATUTS = ['nouveau', 'contacte', 'attente', 'inscrit', 'termine', 'refuse', 'perdu'];
// Groupes de statuts : préinscription → inscription confirmée → refus
const STATUT_GROUPES = ['pre' => ['nouveau', 'contacte', 'attente'], 'inscrits' => ['inscrit', 'termine'], 'refuses' => ['refuse', 'perdu']];
// Champs personnels du candidat (formulaire d'inscription et fiche admin) : nom => longueur max
const CHAMPS_ETUDIANT = ['nom' => 120, 'tel' => 40, 'email' => 160, 'cin' => 30, 'naissance' => 10, 'sexe' => 10, 'nationalite' => 60,
  'adresse' => 250, 'ville' => 80, 'niveau' => 80, 'profil' => 120, 'formation' => 200, 'session' => 200, 'connu' => 80];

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
    CREATE TABLE IF NOT EXISTS groupes (
      id INTEGER PRIMARY KEY, created INTEGER, formation TEXT DEFAULT '', nom TEXT DEFAULT '', debut TEXT DEFAULT '', fin TEXT DEFAULT '',
      formateur TEXT DEFAULT '', lieu TEXT DEFAULT '', capacite INTEGER DEFAULT 0, prix INTEGER DEFAULT 0, notes TEXT DEFAULT '', archive INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS seances (
      id INTEGER PRIMARY KEY, groupe_id INTEGER NOT NULL REFERENCES groupes(id) ON DELETE CASCADE,
      date TEXT NOT NULL, debut TEXT DEFAULT '', fin TEXT DEFAULT '', sujet TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS seances_g ON seances(groupe_id, date);
    CREATE TABLE IF NOT EXISTS presences (
      seance_id INTEGER NOT NULL REFERENCES seances(id) ON DELETE CASCADE,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      statut TEXT NOT NULL, PRIMARY KEY (seance_id, client_id));
    CREATE TABLE IF NOT EXISTS paiements (
      id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      date TEXT NOT NULL, montant INTEGER NOT NULL, mode TEXT DEFAULT '', note TEXT DEFAULT '', created INTEGER);
    CREATE INDEX IF NOT EXISTS paiements_c ON paiements(client_id);
    CREATE TABLE IF NOT EXISTS certificats (
      id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      type TEXT DEFAULT '', statut TEXT DEFAULT 'attente', date_delivrance TEXT DEFAULT '', date_remise TEXT DEFAULT '',
      note TEXT DEFAULT '', created INTEGER);
    CREATE TABLE IF NOT EXISTS produits (
      id INTEGER PRIMARY KEY, created INTEGER, updated INTEGER, nom TEXT NOT NULL, reference TEXT DEFAULT '', categorie TEXT DEFAULT '',
      marque TEXT DEFAULT '', fournisseur TEXT DEFAULT '', prix_achat INTEGER DEFAULT 0, prix_vente INTEGER DEFAULT 0,
      stock INTEGER DEFAULT 0, seuil INTEGER DEFAULT 0, peremption TEXT DEFAULT '', notes TEXT DEFAULT '', archive INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS ventes (
      id INTEGER PRIMARY KEY, created INTEGER, date TEXT NOT NULL, client_nom TEXT DEFAULT '', client_tel TEXT DEFAULT '',
      mode TEXT DEFAULT '', remise INTEGER DEFAULT 0, total INTEGER DEFAULT 0, note TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS ventes_d ON ventes(date);
    CREATE TABLE IF NOT EXISTS vente_lignes (
      id INTEGER PRIMARY KEY, vente_id INTEGER NOT NULL REFERENCES ventes(id) ON DELETE CASCADE,
      produit_id INTEGER REFERENCES produits(id) ON DELETE SET NULL, nom TEXT DEFAULT '', quantite INTEGER NOT NULL, prix INTEGER NOT NULL, cout INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS vl_v ON vente_lignes(vente_id);
    CREATE TABLE IF NOT EXISTS mouvements (
      id INTEGER PRIMARY KEY, produit_id INTEGER NOT NULL REFERENCES produits(id) ON DELETE CASCADE, date TEXT NOT NULL,
      type TEXT NOT NULL, quantite INTEGER NOT NULL, prix INTEGER DEFAULT 0, vente_id INTEGER DEFAULT NULL, note TEXT DEFAULT '', created INTEGER);
    CREATE INDEX IF NOT EXISTS mvt_p ON mouvements(produit_id, date);
    CREATE TABLE IF NOT EXISTS campagnes (id INTEGER PRIMARY KEY, created INTEGER, nom TEXT NOT NULL, archive INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS appels (
      id INTEGER PRIMARY KEY, campagne_id INTEGER NOT NULL REFERENCES campagnes(id) ON DELETE CASCADE,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE, ordre INTEGER DEFAULT 0,
      statut TEXT DEFAULT 'a_appeler', tentatives INTEGER DEFAULT 0, rappel_le TEXT DEFAULT '', note TEXT DEFAULT '', updated INTEGER DEFAULT 0,
      UNIQUE(campagne_id, client_id));
    CREATE INDEX IF NOT EXISTS appels_c ON appels(campagne_id, statut, ordre);
    CREATE TABLE IF NOT EXISTS appel_log (
      id INTEGER PRIMARY KEY, ts INTEGER, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      campagne_id INTEGER REFERENCES campagnes(id) ON DELETE SET NULL, resultat TEXT, note TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS appel_log_c ON appel_log(client_id, ts);
  ");
  // Nouvelles colonnes de la fiche étudiant (bases créées avant ce module)
  $cols = array_column($pdo->query('PRAGMA table_info(clients)')->fetchAll(), 'name');
  foreach (['cin', 'naissance', 'sexe', 'nationalite', 'adresse', 'niveau', 'connu', 'photo'] as $c) {
    if (!in_array($c, $cols, true)) $pdo->exec("ALTER TABLE clients ADD COLUMN $c TEXT DEFAULT ''");
  }
  if (!in_array('groupe_id', $cols, true)) {
    $pdo->exec('ALTER TABLE clients ADD COLUMN groupe_id INTEGER DEFAULT NULL');
    // L'ancien champ « déjà payé » devient un premier paiement daté
    $pdo->exec("INSERT INTO paiements(client_id,date,montant,mode,note,created)
      SELECT id, date(updated,'unixepoch'), paye, '', 'Reprise du montant déjà payé', updated FROM clients WHERE paye>0");
  }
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

/* ---------- Paiements ---------- */
function recalc_paye(int $clientId): void {
  db()->prepare('UPDATE clients SET paye=(SELECT COALESCE(SUM(montant),0) FROM paiements WHERE client_id=?) WHERE id=?')->execute([$clientId, $clientId]);
}
function statut_paiement(int $montant, int $paye): string {
  if ($paye <= 0) return 'non';
  return $montant > 0 && $paye >= $montant ? 'paye' : 'partiel';
}

/* ---------- Photos des candidats : stockées hors du site, servies uniquement à l'admin ---------- */
function photo_dir(): string { $d = data_dir() . '/photos'; if (!is_dir($d)) mkdir($d, 0700, true); return $d; }
function save_photo(array $f): string {
  if (($f['error'] ?? 1) === UPLOAD_ERR_NO_FILE) return '';
  if (($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('Photo : envoi impossible.');
  if ((int)$f['size'] > 6 * 1048576) fail('Photo trop lourde (6 Mo maximum).');
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
  $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
  if (!$ext) fail('Photo : format JPG, PNG ou WebP uniquement.');
  if (!@getimagesize($f['tmp_name'])) fail('Photo illisible.');
  $name = bin2hex(random_bytes(12)) . '.' . $ext;
  if (!move_uploaded_file($f['tmp_name'], photo_dir() . '/' . $name)) fail('Photo : enregistrement impossible.', 500);
  chmod(photo_dir() . '/' . $name, 0600);
  return $name;
}
function delete_photo(string $name): void {
  if ($name !== '' && preg_match('/^[a-f0-9]{24}\.(jpg|png|webp)$/', $name)) @unlink(photo_dir() . '/' . $name);
}

/* ---------- Google Sheets : envoi des tableaux après la réponse (sans ralentir l'admin) ---------- */
function sheets_later(): void {
  static $planned = false;
  if ($planned || !meta_get('sheets_url')) return;
  $planned = true;
  register_shutdown_function(function () {
    if (function_exists('litespeed_finish_request')) litespeed_finish_request();
    elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    try { sheets_push(); } catch (Throwable $e) { meta_set('sheets_last', json_encode(['ts' => time(), 'ok' => false, 'error' => $e->getMessage()])); }
  });
}
function sheets_tables(): array {
  $pdo = db();
  $statuts = ['nouveau' => 'Préinscrit', 'contacte' => 'Contacté', 'attente' => 'En attente', 'inscrit' => 'Inscrit', 'termine' => 'Formation terminée', 'refuse' => 'Refusé', 'perdu' => 'Abandon'];
  $pay = ['paye' => 'Payé', 'partiel' => 'Partiellement payé', 'non' => 'Non payé'];
  $rows = $pdo->query("SELECT c.*, g.nom gnom,
      (SELECT COUNT(*) FROM presences p WHERE p.client_id=c.id AND p.statut IN ('present','retard')) np,
      (SELECT COUNT(*) FROM presences p WHERE p.client_id=c.id AND p.statut='absent') na
    FROM clients c LEFT JOIN groupes g ON g.id=c.groupe_id ORDER BY c.created DESC")->fetchAll();
  $etu = [['N°', 'Date', 'Nom', 'Téléphone', 'E-mail', 'CIN', 'Naissance', 'Sexe', 'Nationalité', 'Ville', 'Adresse', 'Niveau d’études', 'Profil',
    'Formation', 'Groupe', 'Statut', 'Montant (DH)', 'Payé (DH)', 'Reste (DH)', 'Paiement', 'Présences', 'Absences', 'Taux de présence', 'Connu par', 'Origine']];
  foreach ($rows as $r) {
    $m = (int)$r['montant']; $p = (int)$r['paye']; $tot = (int)$r['np'] + (int)$r['na'];
    $etu[] = [(int)$r['id'], date('Y-m-d H:i', (int)$r['created']), $r['nom'], $r['tel'], $r['email'], $r['cin'], $r['naissance'], $r['sexe'], $r['nationalite'],
      $r['ville'], $r['adresse'], $r['niveau'], $r['profil'], $r['formation'], (string)$r['gnom'], $statuts[$r['statut']] ?? $r['statut'],
      $m, $p, max(0, $m - $p), $pay[statut_paiement($m, $p)], (int)$r['np'], (int)$r['na'], $tot ? round($r['np'] / $tot * 100) . ' %' : '', $r['connu'], $r['source']];
  }
  $pai = [['Date', 'Étudiant', 'Téléphone', 'Formation', 'Montant (DH)', 'Mode', 'Note']];
  foreach ($pdo->query('SELECT p.*, c.nom, c.tel, c.formation FROM paiements p JOIN clients c ON c.id=p.client_id ORDER BY p.date DESC, p.id DESC') as $r)
    $pai[] = [$r['date'], $r['nom'], $r['tel'], $r['formation'], (int)$r['montant'], $r['mode'], $r['note']];
  $pre = [['Date', 'Horaire', 'Groupe', 'Formation', 'Étudiant', 'Statut']];
  $ps = ['present' => 'Présent', 'absent' => 'Absent', 'retard' => 'En retard', 'excuse' => 'Absence excusée'];
  foreach ($pdo->query('SELECT s.date, s.debut, s.fin, g.nom gnom, g.formation, c.nom, p.statut FROM presences p JOIN seances s ON s.id=p.seance_id
      JOIN groupes g ON g.id=s.groupe_id JOIN clients c ON c.id=p.client_id ORDER BY s.date DESC, g.nom, c.nom') as $r)
    $pre[] = [$r['date'], trim($r['debut'] . ($r['fin'] ? '-' . $r['fin'] : '')), $r['gnom'], $r['formation'], $r['nom'], $ps[$r['statut']] ?? $r['statut']];
  $cer = [['Étudiant', 'Téléphone', 'Formation', 'Type', 'Statut', 'Délivré le', 'Remis le', 'Note']];
  foreach ($pdo->query('SELECT x.*, c.nom, c.tel, c.formation FROM certificats x JOIN clients c ON c.id=x.client_id ORDER BY x.id DESC') as $r)
    $cer[] = [$r['nom'], $r['tel'], $r['formation'], $r['type'], $r['statut'] === 'delivre' ? 'Délivré' : 'En attente', $r['date_delivrance'], $r['date_remise'], $r['note']];
  $grp = [['Groupe', 'Formation', 'Début', 'Fin', 'Formateur', 'Lieu', 'Étudiants', 'Séances']];
  foreach ($pdo->query('SELECT g.*, (SELECT COUNT(*) FROM clients c WHERE c.groupe_id=g.id) ne, (SELECT COUNT(*) FROM seances s WHERE s.groupe_id=g.id) ns FROM groupes g ORDER BY g.debut DESC') as $r)
    $grp[] = [$r['nom'], $r['formation'], $r['debut'], $r['fin'], $r['formateur'], $r['lieu'], (int)$r['ne'], (int)$r['ns']];
  $pro = [['Référence', 'Produit', 'Catégorie', 'Marque', 'Fournisseur', 'Prix d’achat (DH)', 'Prix de vente (DH)', 'Stock', 'Seuil d’alerte', 'Valeur du stock (DH)', 'Péremption', 'État']];
  foreach ($pdo->query('SELECT * FROM produits ORDER BY archive, categorie, nom') as $r) {
    $st = (int)$r['stock'];
    $pro[] = [$r['reference'], $r['nom'], $r['categorie'], $r['marque'], $r['fournisseur'], (int)$r['prix_achat'], (int)$r['prix_vente'], $st, (int)$r['seuil'],
      $st * (int)$r['prix_achat'], $r['peremption'], $r['archive'] ? 'Archivé' : ($st <= 0 ? 'Rupture' : ($st <= (int)$r['seuil'] ? 'Stock bas' : 'En stock'))];
  }
  $ven = [['N° vente', 'Date', 'Client', 'Téléphone', 'Produit', 'Quantité', 'Prix unitaire (DH)', 'Total ligne (DH)', 'Remise vente (DH)', 'Total vente (DH)', 'Mode', 'Marge ligne (DH)']];
  foreach ($pdo->query('SELECT v.*, l.nom pnom, l.quantite, l.prix, l.cout FROM ventes v JOIN vente_lignes l ON l.vente_id=v.id ORDER BY v.date DESC, v.id DESC, l.id') as $r)
    $ven[] = ['V-' . str_pad((string)$r['id'], 5, '0', STR_PAD_LEFT), $r['date'], $r['client_nom'], $r['client_tel'], $r['pnom'], (int)$r['quantite'], (int)$r['prix'],
      (int)$r['quantite'] * (int)$r['prix'], (int)$r['remise'], (int)$r['total'], $r['mode'], (int)$r['quantite'] * ((int)$r['prix'] - (int)$r['cout'])];
  return ['Étudiants' => $etu, 'Paiements' => $pai, 'Présences' => $pre, 'Certificats' => $cer, 'Groupes' => $grp, 'Produits' => $pro, 'Ventes' => $ven];
}
function sheets_push(): array {
  $url = (string)meta_get('sheets_url');
  if ($url === '') return ['ok' => false, 'error' => 'Aucun lien Google Sheets enregistré.'];
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 25,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode(['token' => (string)meta_get('sheets_token'), 'sheets' => sheets_tables()], JSON_UNESCAPED_UNICODE)]);
  $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch);
  curl_close($ch);
  $j = is_string($res) ? json_decode($res, true) : null;
  $ok = is_array($j) && !empty($j['ok']);
  $r = ['ts' => time(), 'ok' => $ok, 'error' => $ok ? '' : ($err ?: (is_array($j) ? (string)($j['error'] ?? '') : 'Réponse inattendue (HTTP ' . $code . ').'))];
  meta_set('sheets_last', json_encode($r, JSON_UNESCAPED_UNICODE));
  return $r;
}
