<?php
/* Enregistre une demande venue du site public (en plus du message WhatsApp).
   type : formulaire | membre | clic        POST JSON */
declare(strict_types=1);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Méthode non autorisée.', 405);
$in = body();
if (str($in, 'site') !== '') out(['ok' => true]);                  // champ piège anti-robot
if (rate_limited('demande', 30, 3600)) fail('Trop de demandes : réessayez plus tard.', 429);

$type = str($in, 'type', 20);
if (!in_array($type, ['formulaire', 'membre', 'clic'], true)) fail('Type inconnu.');
$d = [
  'nom' => str($in, 'nom', 120), 'tel' => str($in, 'tel', 40), 'ville' => str($in, 'ville', 80),
  'profil' => str($in, 'profil', 120), 'formation' => str($in, 'formation', 200), 'session' => str($in, 'session', 200),
  'message' => str($in, 'message', 2000), 'page' => str($in, 'page', 200), 'label' => str($in, 'label', 120)
];
$tn = tel_norm($d['tel']);
if ($type !== 'clic' && ($d['nom'] === '' || strlen($tn) < 9)) fail('Nom et téléphone requis.');
if ($tn !== '' && strlen($tn) < 9) { $tn = ''; $d['tel'] = ''; }

hit('demande');
$pdo = db();
$now = time();
$clientId = null;

// Fiche client : on retrouve la personne par son numéro, sinon on la crée
if ($tn !== '') {
  $s = $pdo->prepare('SELECT * FROM clients WHERE tel_norm=? ORDER BY id LIMIT 1');
  $s->execute([$tn]);
  $c = $s->fetch();
  if ($c) {
    $clientId = (int)$c['id'];
    $upd = ['updated' => $now];
    foreach (['nom', 'ville', 'profil', 'formation', 'session'] as $k) {
      if ($d[$k] !== '' && ($c[$k] === '' || in_array($k, ['formation', 'session'], true))) $upd[$k] = $d[$k];
    }
    // Un client « perdu » ou « terminé » qui redemande redevient « nouveau »
    if (in_array($c['statut'], ['perdu', 'termine'], true)) $upd['statut'] = 'nouveau';
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($upd)));
    $pdo->prepare("UPDATE clients SET $set WHERE id=?")->execute([...array_values($upd), $clientId]);
  } else {
    $pdo->prepare('INSERT INTO clients(created,updated,nom,tel,tel_norm,ville,profil,formation,session,statut,source) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$now, $now, $d['nom'], $d['tel'], $tn, $d['ville'], $d['profil'], $d['formation'], $d['session'], 'nouveau', $type]);
    $clientId = (int)$pdo->lastInsertId();
    sheets_later();
  }
}

$pdo->prepare('INSERT INTO demandes(ts,type,client_id,nom,tel,ville,formation,session,message,label,page) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([$now, $type, $clientId, $d['nom'], $d['tel'], $d['ville'], $d['formation'], $d['session'], $d['message'], $d['label'], $d['page']]);

out(['ok' => true]);
