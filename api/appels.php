<?php
/* Listes d'appels (incluse par saisie.php, admin déjà vérifié) :
   import d'un fichier CSV / Excel (lu dans le navigateur) → fiches étudiants + liste d'appels,
   puis enchaînement des appels un par un avec le résultat de chaque appel. */
declare(strict_types=1);

const RESULTATS = ['interesse', 'inscrit', 'rappeler', 'pas_reponse', 'pas_interesse', 'faux_numero'];
const RES_STATUT = ['interesse' => 'contacte', 'inscrit' => 'inscrit', 'rappeler' => 'contacte', 'pas_interesse' => 'perdu', 'faux_numero' => 'perdu'];
const MAX_TENTATIVES = 3;   // « pas de réponse » : on réessaie jusqu'à 3 fois

// Numéro d'un fichier Excel : 661223344 (le 0 perdu) → 0661223344
function tel_import(string $t): string {
  $t = trim($t);
  $d = preg_replace('/\D+/', '', $t) ?? '';
  if (strlen($d) === 9 && in_array($d[0], ['5', '6', '7'], true)) return '0' . $d;
  return $t;
}
function campagne_stats(int $id): array {
  $st = array_fill_keys(['a_appeler', ...RESULTATS], 0);
  foreach (q('SELECT statut, COUNT(*) n FROM appels WHERE campagne_id=? GROUP BY statut', [$id])->fetchAll() as $r) $st[$r['statut']] = (int)$r['n'];
  $total = array_sum($st);
  $restant = (int)q("SELECT COUNT(*) FROM appels WHERE campagne_id=? AND (statut='a_appeler' OR statut='rappeler' OR (statut='pas_reponse' AND tentatives<?))", [$id, MAX_TENTATIVES])->fetchColumn();
  return ['total' => $total, 'statuts' => $st, 'restant' => $restant, 'faits' => $total - $st['a_appeler']];
}
// Prochain contact : rappels arrivés à l'heure, puis les nouveaux, puis les « pas de réponse » (2 h après la dernière tentative)
function appel_suivant(int $cid, array $sauf): ?array {
  $now = date('Y-m-d\TH:i'); $ex = $sauf ? ' AND a.id NOT IN (' . implode(',', array_map('intval', $sauf)) . ')' : '';
  $base = 'SELECT a.*, c.nom, c.tel, c.ville, c.formation, c.email, c.notes, c.statut cstatut FROM appels a JOIN clients c ON c.id=a.client_id WHERE a.campagne_id=?' . $ex;
  foreach ([
    [" AND a.statut='rappeler' AND a.rappel_le<>'' AND a.rappel_le<=? ORDER BY a.rappel_le", [$now]],
    [" AND a.statut='a_appeler' ORDER BY a.ordre, a.id", []],
    [" AND a.statut='pas_reponse' AND a.tentatives<? AND a.updated<=? ORDER BY a.updated", [MAX_TENTATIVES, time() - 7200]],
  ] as [$w, $p]) {
    $r = q($base . $w . ' LIMIT 1', [$cid, ...$p])->fetch();
    if ($r) return $r;
  }
  return null;
}

switch ($a) {
case 'campagnes': {
  $rows = q('SELECT * FROM campagnes WHERE archive=? ORDER BY created DESC', [($_GET['archive'] ?? '') === '1' ? 1 : 0])->fetchAll();
  foreach ($rows as &$r) { $r['id'] = (int)$r['id']; $r['stats'] = campagne_stats($r['id']); }
  unset($r);
  $prochains = q("SELECT a.id, a.campagne_id, a.rappel_le, c.nom, c.tel, k.nom campagne FROM appels a JOIN clients c ON c.id=a.client_id JOIN campagnes k ON k.id=a.campagne_id
    WHERE k.archive=0 AND a.statut='rappeler' AND a.rappel_le<>'' ORDER BY a.rappel_le LIMIT 20")->fetchAll();
  out(['ok' => true, 'campagnes' => $rows, 'rappels' => $prochains, 'maintenant' => date('Y-m-d\TH:i')]);
}
case 'campagne.import': {
  $nom = str($in, 'nom', 120) ?: 'Liste du ' . date('d/m/Y');
  $lignes = $in['lignes'] ?? [];
  if (!is_array($lignes) || !$lignes) fail('Le fichier ne contient aucune ligne.');
  if (count($lignes) > 5000) fail('5 000 lignes maximum par import : découpez le fichier.');
  $formationDefaut = str($in, 'formation', 200);
  $pdo = db(); $pdo->beginTransaction();
  q('INSERT INTO campagnes(created, nom) VALUES(?, ?)', [time(), $nom]);
  $cid = (int)$pdo->lastInsertId();
  $n = ['crees' => 0, 'existants' => 0, 'ignores' => 0, 'doublons' => 0]; $ordre = 0; $vus = [];
  foreach ($lignes as $l) {
    if (!is_array($l)) { $n['ignores']++; continue; }
    $tel = tel_import(str($l, 'tel', 40));
    $tn = tel_norm($tel);
    if (strlen($tn) < 9) { $n['ignores']++; continue; }
    if (isset($vus[$tn])) { $n['doublons']++; continue; }
    $vus[$tn] = true;
    $id = (int)q('SELECT id FROM clients WHERE tel_norm=?', [$tn])->fetchColumn();
    if ($id) {
      $n['existants']++;
    } else {
      $f = ['nom' => str($l, 'nom', 120), 'tel' => $tel, 'tel_norm' => $tn, 'ville' => str($l, 'ville', 80), 'email' => str($l, 'email', 160),
        'formation' => str($l, 'formation', 200) ?: $formationDefaut, 'profil' => str($l, 'profil', 120),
        'notes' => str($l, 'note', 2000), 'statut' => 'nouveau', 'source' => 'import', 'created' => time(), 'updated' => time()];
      q('INSERT INTO clients(' . implode(',', array_keys($f)) . ') VALUES(' . implode(',', array_fill(0, count($f), '?')) . ')', array_values($f));
      $id = (int)$pdo->lastInsertId();
      $n['crees']++;
    }
    q('INSERT OR IGNORE INTO appels(campagne_id, client_id, ordre, updated) VALUES(?,?,?,?)', [$cid, $id, ++$ordre, 0]);
  }
  if (!$ordre) { $pdo->rollBack(); fail('Aucun numéro de téléphone valide trouvé dans le fichier : vérifiez la colonne choisie.'); }
  $pdo->commit();
  sheets_later();
  out(['ok' => true, 'id' => $cid, 'resultat' => $n]);
}
case 'campagne': {
  $id = (int)($_GET['id'] ?? 0);
  $k = q('SELECT * FROM campagnes WHERE id=?', [$id])->fetch();
  if (!$k) fail('Liste introuvable.', 404);
  $rows = q('SELECT a.*, c.nom, c.tel, c.ville, c.formation, c.statut cstatut FROM appels a JOIN clients c ON c.id=a.client_id WHERE a.campagne_id=? ORDER BY a.ordre, a.id', [$id])->fetchAll();
  out(['ok' => true, 'campagne' => $k, 'stats' => campagne_stats($id), 'appels' => $rows]);
}
case 'appel.suivant': {
  $cid = (int)($_GET['campagne'] ?? 0);
  $sauf = array_filter(array_map('intval', explode(',', (string)($_GET['sauf'] ?? ''))));
  $x = appel_suivant($cid, $sauf);
  if ($x) $x['historique'] = q('SELECT ts, resultat, note FROM appel_log WHERE client_id=? ORDER BY ts DESC LIMIT 10', [$x['client_id']])->fetchAll();
  out(['ok' => true, 'appel' => $x, 'stats' => campagne_stats($cid)]);
}
case 'appel.get': {
  $x = q('SELECT a.*, c.nom, c.tel, c.ville, c.formation, c.email, c.notes, c.statut cstatut FROM appels a JOIN clients c ON c.id=a.client_id WHERE a.id=?', [(int)($_GET['id'] ?? 0)])->fetch();
  if (!$x) fail('Appel introuvable.', 404);
  $x['historique'] = q('SELECT ts, resultat, note FROM appel_log WHERE client_id=? ORDER BY ts DESC LIMIT 10', [$x['client_id']])->fetchAll();
  out(['ok' => true, 'appel' => $x, 'stats' => campagne_stats((int)$x['campagne_id'])]);
}
case 'appel.resultat': {
  $x = q('SELECT * FROM appels WHERE id=?', [(int)($in['id'] ?? 0)])->fetch();
  if (!$x) fail('Appel introuvable.', 404);
  $res = (string)($in['resultat'] ?? '');
  if (!in_array($res, RESULTATS, true)) fail('Résultat inconnu.');
  $rappel = str($in, 'rappel_le', 16);
  if ($res === 'rappeler' && !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/', $rappel)) fail('Choisissez quand rappeler.');
  $note = str($in, 'note', 1000);
  q('UPDATE appels SET statut=?, tentatives=tentatives+1, rappel_le=?, note=?, updated=? WHERE id=?', [$res, $res === 'rappeler' ? $rappel : '', $note, time(), $x['id']]);
  q('INSERT INTO appel_log(ts, client_id, campagne_id, resultat, note) VALUES(?,?,?,?,?)',
    [time(), $x['client_id'], $x['campagne_id'], $res . ($res === 'rappeler' ? ' ' . $rappel : ''), $note]);
  // La fiche étudiant suit le résultat (sans jamais faire reculer un inscrit)
  $cur = (string)q('SELECT statut FROM clients WHERE id=?', [$x['client_id']])->fetchColumn();
  $new = RES_STATUT[$res] ?? null;
  if ($new && !in_array($cur, ['inscrit', 'termine'], true) && !($new === 'contacte' && $cur === 'attente')) $cur = $new;
  $fc = str($in, 'formation', 200);
  q('UPDATE clients SET statut=?, updated=?' . ($fc !== '' ? ', formation=?' : '') . ' WHERE id=?', [$cur, time(), ...($fc !== '' ? [$fc] : []), $x['client_id']]);
  sheets_later();
  out(['ok' => true]);
}
case 'appel.remettre': {   // annuler le résultat : le contact revient « à appeler »
  q("UPDATE appels SET statut='a_appeler', rappel_le='', updated=0 WHERE id=?", [(int)($in['id'] ?? 0)]);
  out(['ok' => true]);
}
case 'campagne.save': {
  $id = (int)($in['id'] ?? 0);
  q('UPDATE campagnes SET nom=?, archive=? WHERE id=?', [str($in, 'nom', 120) ?: 'Liste', empty($in['archive']) ? 0 : 1, $id]);
  out(['ok' => true]);
}
case 'campagne.delete': {   // supprime la liste d'appels, pas les fiches étudiants
  q('DELETE FROM campagnes WHERE id=?', [(int)($in['id'] ?? 0)]);
  out(['ok' => true]);
}
default: fail('Action inconnue.', 404);
}
