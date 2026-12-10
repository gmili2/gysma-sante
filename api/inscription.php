<?php
/* Formulaire d'inscription en ligne (page inscription.html) : POST multipart, photo facultative.
   Crée ou complète la fiche du candidat (retrouvé par son téléphone) au statut « préinscrit ». */
declare(strict_types=1);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Méthode non autorisée.', 405);
if (str($_POST, 'site') !== '') out(['ok' => true]);                        // champ piège anti-robot
if (rate_limited('inscription', 8, 3600)) fail('Trop de demandes depuis votre connexion : réessayez plus tard ou écrivez-nous sur WhatsApp.', 429);

$d = [];
foreach (CHAMPS_ETUDIANT as $k => $max) $d[$k] = str($_POST, $k, $max);
$message = str($_POST, 'message', 2000);
$tn = tel_norm($d['tel']);
$err = [];
if ($d['nom'] === '') $err[] = 'nom';
if (strlen($tn) < 9) $err[] = 'téléphone';
if ($d['formation'] === '') $err[] = 'formation';
if ($d['email'] !== '' && !filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'e-mail';
if ($d['naissance'] !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $d['naissance'])) $err[] = 'date de naissance';
if (empty($_POST['accord'])) $err[] = 'accord';
if ($err) fail('Vérifiez : ' . implode(', ', $err) . '.');

hit('inscription');
$photo = isset($_FILES['photo']) ? save_photo($_FILES['photo']) : '';
$pdo = db();
$now = time();
$s = $pdo->prepare('SELECT * FROM clients WHERE tel_norm=? ORDER BY id LIMIT 1');
$s->execute([$tn]);
$c = $s->fetch();
if ($c) {
  $id = (int)$c['id'];
  $upd = ['updated' => $now];
  foreach ($d as $k => $v) if ($v !== '') $upd[$k] = $v;            // les infos les plus récentes remplacent les anciennes
  if ($photo !== '') { delete_photo((string)$c['photo']); $upd['photo'] = $photo; }
  if (in_array($c['statut'], ['perdu', 'termine', 'refuse'], true)) $upd['statut'] = 'nouveau';
  $set = implode(',', array_map(fn($k) => "$k=?", array_keys($upd)));
  $pdo->prepare("UPDATE clients SET $set WHERE id=?")->execute([...array_values($upd), $id]);
} else {
  $f = $d + ['created' => $now, 'updated' => $now, 'tel_norm' => $tn, 'statut' => 'nouveau', 'source' => 'inscription', 'photo' => $photo];
  $cols = implode(',', array_keys($f)); $qm = implode(',', array_fill(0, count($f), '?'));
  $pdo->prepare("INSERT INTO clients($cols) VALUES($qm)")->execute(array_values($f));
  $id = (int)$pdo->lastInsertId();
}
$pdo->prepare('INSERT INTO demandes(ts,type,client_id,nom,tel,ville,formation,session,message,label,page) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([$now, 'inscription', $id, $d['nom'], $d['tel'], $d['ville'], $d['formation'], $d['session'], $message, 'Inscription en ligne', 'inscription.html']);
sheets_later();
out(['ok' => true, 'ref' => 'GS-' . str_pad((string)$id, 5, '0', STR_PAD_LEFT)]);
