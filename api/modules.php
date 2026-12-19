<?php
/* Modules de gestion du centre (inclus par admin.php, admin déjà vérifié) :
   étudiants · groupes et séances · présences · paiements · certificats · Google Sheets · tableau de bord.
   Variables reçues : $a (action), $pdo, $in (JSON reçu), $method. */
declare(strict_types=1);

const PRESENCES = ['present', 'absent', 'retard', 'excuse'];
const MODES_PAIEMENT = ['Espèces', 'Virement', 'Chèque', 'Carte', 'Autre'];

function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function date_ok(string $d): bool { return $d === '' || (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $d); }
function etu_row(array $c): array {
  foreach (['id', 'created', 'updated', 'montant', 'paye'] as $k) $c[$k] = (int)($c[$k] ?? 0);
  $c['groupe_id'] = $c['groupe_id'] === null ? null : (int)$c['groupe_id'];
  $c['reste'] = max(0, $c['montant'] - $c['paye']);
  $c['paiement'] = statut_paiement($c['montant'], $c['paye']);
  $c['photo'] = !empty($c['photo']);
  foreach (['np', 'na', 'nd', 'ncert'] as $k) if (isset($c[$k])) $c[$k] = (int)$c[$k];
  unset($c['tel_norm']);
  return $c;
}
const ETU_STATS = "(SELECT COUNT(*) FROM presences p WHERE p.client_id=c.id AND p.statut IN ('present','retard')) np,
  (SELECT COUNT(*) FROM presences p WHERE p.client_id=c.id AND p.statut='absent') na";

switch ($a) {

/* ---------- Tableau de bord ---------- */
case 'dashboard': {
  $now = time(); $d7 = $now - 7 * 86400; $d30 = $now - 30 * 86400;
  $statuts = [];
  foreach (q('SELECT statut, COUNT(*) n FROM clients GROUP BY statut')->fetchAll() as $r) $statuts[$r['statut']] = (int)$r['n'];
  $reste = (int)q("SELECT COALESCE(SUM(MAX(montant-paye,0)),0) FROM clients WHERE statut IN ('inscrit','termine')")->fetchColumn();
  $mois = date('Y-m');
  $pres = q("SELECT COUNT(*) t, SUM(statut IN ('present','retard')) p FROM presences")->fetch();
  out(['ok' => true,
    'clients' => (int)q('SELECT COUNT(*) FROM clients')->fetchColumn(),
    'nouveaux7' => (int)q('SELECT COUNT(*) FROM clients WHERE created>?', [$d7])->fetchColumn(),
    'aTraiter' => (int)q("SELECT COUNT(*) FROM demandes WHERE traitee=0 AND type IN ('formulaire','membre','inscription')")->fetchColumn(),
    'clics7' => (int)q("SELECT COUNT(*) FROM demandes WHERE type='clic' AND ts>?", [$d7])->fetchColumn(),
    'statuts' => $statuts,
    'paye' => (int)q('SELECT COALESCE(SUM(montant),0) FROM paiements')->fetchColumn(),
    'payeMois' => (int)q('SELECT COALESCE(SUM(montant),0) FROM paiements WHERE substr(date,1,7)=?', [$mois])->fetchColumn(),
    'reste' => $reste,
    'groupesActifs' => (int)q("SELECT COUNT(*) FROM groupes WHERE archive=0 AND (fin='' OR fin>=date('now'))")->fetchColumn(),
    'tauxPresence' => (int)$pres['t'] ? round($pres['p'] / $pres['t'] * 100) : null,
    'ventesMois' => (int)q('SELECT COALESCE(SUM(total),0) FROM ventes WHERE substr(date,1,7)=?', [$mois])->fetchColumn(),
    'stockBas' => q('SELECT id, nom, stock, seuil FROM produits WHERE archive=0 AND stock<=seuil ORDER BY stock, nom LIMIT 8')->fetchAll(),
    'nbProduits' => (int)q('SELECT COUNT(*) FROM produits WHERE archive=0')->fetchColumn(),
    'rappelsDus' => (int)q("SELECT COUNT(*) FROM appels a JOIN campagnes k ON k.id=a.campagne_id WHERE k.archive=0 AND a.statut='rappeler' AND a.rappel_le<>'' AND a.rappel_le<=?", [date('Y-m-d\TH:i')])->fetchColumn(),
    'certifsAttente' => (int)q("SELECT COUNT(*) FROM certificats WHERE statut='attente'")->fetchColumn(),
    'seancesAujourdhui' => q("SELECT s.*, g.nom gnom, g.formation, g.formateur FROM seances s JOIN groupes g ON g.id=s.groupe_id WHERE s.date=date('now','localtime') ORDER BY s.debut")->fetchAll(),
    'top' => q("SELECT formation, COUNT(*) n FROM demandes WHERE ts>? AND formation<>'' GROUP BY formation ORDER BY n DESC LIMIT 8", [$d30])->fetchAll(),
    'jours' => q("SELECT date(ts,'unixepoch') j, COUNT(*) n FROM demandes WHERE ts>? GROUP BY j ORDER BY j", [$d30])->fetchAll(),
    'recentes' => q('SELECT d.*, c.statut FROM demandes d LEFT JOIN clients c ON c.id=d.client_id ORDER BY d.ts DESC LIMIT 8')->fetchAll()
  ]);
}

/* ---------- Étudiants / candidats ---------- */
case 'clients': {
  $where = []; $p = [];
  $qs = trim((string)($_GET['q'] ?? ''));
  if ($qs !== '') {
    $where[] = '(c.nom LIKE ? OR c.tel LIKE ? OR c.ville LIKE ? OR c.formation LIKE ? OR c.notes LIKE ? OR c.cin LIKE ? OR c.email LIKE ? OR c.tel_norm LIKE ?)';
    $like = '%' . $qs . '%'; array_push($p, $like, $like, $like, $like, $like, $like, $like, '%' . (preg_replace('/\D+/', '', $qs) ?: '§') . '%');
  }
  $st = (string)($_GET['statut'] ?? '');
  if (isset(STATUT_GROUPES[$st])) { $where[] = "c.statut IN ('" . implode("','", STATUT_GROUPES[$st]) . "')"; }
  elseif (in_array($st, STATUTS, true)) { $where[] = 'c.statut=?'; $p[] = $st; }
  if (($f = (string)($_GET['formation'] ?? '')) !== '') { $where[] = 'c.formation=?'; $p[] = $f; }
  $g = (string)($_GET['groupe'] ?? '');
  if ($g === 'aucun') $where[] = 'c.groupe_id IS NULL';
  elseif ($g !== '') { $where[] = 'c.groupe_id=?'; $p[] = (int)$g; }
  $pay = (string)($_GET['paiement'] ?? '');
  if ($pay === 'non') $where[] = 'c.paye<=0';
  elseif ($pay === 'partiel') $where[] = 'c.paye>0 AND c.paye<c.montant';
  elseif ($pay === 'paye') $where[] = 'c.paye>0 AND c.paye>=c.montant';
  $s = q('SELECT c.*, g.nom gnom, (SELECT COUNT(*) FROM demandes d WHERE d.client_id=c.id) nd, ' . ETU_STATS . ' FROM clients c LEFT JOIN groupes g ON g.id=c.groupe_id' .
    ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY c.updated DESC LIMIT 2000', $p);
  $counts = [];
  foreach (STATUT_GROUPES as $k => $list) $counts[$k] = (int)q("SELECT COUNT(*) FROM clients WHERE statut IN ('" . implode("','", $list) . "')")->fetchColumn();
  out(['ok' => true, 'clients' => array_map('etu_row', $s->fetchAll()), 'counts' => $counts]);
}
case 'client': {
  $id = (int)($_GET['id'] ?? 0);
  $c = q('SELECT c.*, g.nom gnom, ' . ETU_STATS . ' FROM clients c LEFT JOIN groupes g ON g.id=c.groupe_id WHERE c.id=?', [$id])->fetch();
  if (!$c) fail('Étudiant introuvable.', 404);
  out(['ok' => true, 'client' => etu_row($c),
    'demandes' => q('SELECT * FROM demandes WHERE client_id=? ORDER BY ts DESC', [$id])->fetchAll(),
    'paiements' => q('SELECT * FROM paiements WHERE client_id=? ORDER BY date DESC, id DESC', [$id])->fetchAll(),
    'certificats' => q('SELECT * FROM certificats WHERE client_id=? ORDER BY id DESC', [$id])->fetchAll(),
    'appels' => q('SELECT l.*, k.nom campagne FROM appel_log l LEFT JOIN campagnes k ON k.id=l.campagne_id WHERE l.client_id=? ORDER BY l.ts DESC', [$id])->fetchAll(),
    'presences' => q('SELECT s.id seance_id, s.date, s.debut, s.fin, s.sujet, g.nom gnom, p.statut FROM seances s JOIN groupes g ON g.id=s.groupe_id
      LEFT JOIN presences p ON p.seance_id=s.id AND p.client_id=? WHERE s.groupe_id=(SELECT groupe_id FROM clients WHERE id=?)
         OR s.id IN (SELECT seance_id FROM presences WHERE client_id=?) ORDER BY s.date, s.debut', [$id, $id, $id])->fetchAll()]);
}
case 'client.save': {
  $c = $in['client'] ?? []; if (!is_array($c)) fail('Données invalides.');
  $f = [];
  foreach (CHAMPS_ETUDIANT as $k => $max) $f[$k] = str($c, $k, $max);
  $f['notes'] = str($c, 'notes', 5000);
  if (!date_ok($f['naissance'])) fail('Date de naissance invalide.');
  $f['statut'] = in_array($c['statut'] ?? '', STATUTS, true) ? $c['statut'] : 'nouveau';
  $f['montant'] = max(0, (int)($c['montant'] ?? 0));
  $gid = (int)($c['groupe_id'] ?? 0);
  $f['groupe_id'] = $gid && q('SELECT 1 FROM groupes WHERE id=?', [$gid])->fetchColumn() ? $gid : null;
  $f['tel_norm'] = tel_norm($f['tel']);
  if ($f['nom'] === '' && $f['tel'] === '') fail('Indiquez au moins un nom ou un téléphone.');
  $f['updated'] = time();
  $id = (int)($c['id'] ?? 0);
  if ($f['tel_norm'] !== '') {
    $dup = q('SELECT id, nom FROM clients WHERE tel_norm=? AND id<>?', [$f['tel_norm'], $id])->fetch();
    if ($dup) fail('Ce numéro est déjà utilisé : fiche de ' . ($dup['nom'] ?: 'n° ' . $dup['id']) . '.', 409);
  }
  if ($id) {
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($f)));
    q("UPDATE clients SET $set WHERE id=?", [...array_values($f), $id]);
  } else {
    $f['created'] = $f['updated']; $f['source'] = 'admin';
    $cols = implode(',', array_keys($f)); $qm = implode(',', array_fill(0, count($f), '?'));
    q("INSERT INTO clients($cols) VALUES($qm)", array_values($f));
    $id = (int)$pdo->lastInsertId();
  }
  sheets_later();
  out(['ok' => true, 'id' => $id]);
}
// Confirmer, refuser, changer de statut (et de groupe) en un clic
case 'client.statut': {
  $id = (int)($in['id'] ?? 0); $st = (string)($in['statut'] ?? '');
  if (!in_array($st, STATUTS, true)) fail('Statut inconnu.');
  $upd = ['statut' => $st, 'updated' => time()];
  if (array_key_exists('groupe_id', $in)) { $g = (int)$in['groupe_id']; $upd['groupe_id'] = $g ?: null; }
  if (array_key_exists('montant', $in) && (int)$in['montant'] > 0) $upd['montant'] = (int)$in['montant'];
  $set = implode(',', array_map(fn($k) => "$k=?", array_keys($upd)));
  q("UPDATE clients SET $set WHERE id=?", [...array_values($upd), $id]);
  sheets_later();
  out(['ok' => true]);
}
case 'client.delete': {
  $id = (int)($in['id'] ?? 0);
  $ph = q('SELECT photo FROM clients WHERE id=?', [$id])->fetchColumn();
  q('DELETE FROM clients WHERE id=?', [$id]);
  if ($ph) delete_photo((string)$ph);
  sheets_later();
  out(['ok' => true]);
}
case 'photo': {
  $ph = (string)q('SELECT photo FROM clients WHERE id=?', [(int)($_GET['id'] ?? 0)])->fetchColumn();
  $file = photo_dir() . '/' . $ph;
  if ($ph === '' || !is_file($file)) { http_response_code(404); exit; }
  header('Content-Type: ' . ((new finfo(FILEINFO_MIME_TYPE))->file($file) ?: 'image/jpeg'));
  header('Cache-Control: private, max-age=3600');
  header('X-Content-Type-Options: nosniff');
  readfile($file);
  exit;
}
case 'photo.upload': {
  $id = (int)($_POST['id'] ?? 0);
  $old = q('SELECT photo FROM clients WHERE id=?', [$id])->fetchColumn();
  if ($old === false) fail('Étudiant introuvable.', 404);
  $name = save_photo($_FILES['file'] ?? ['error' => UPLOAD_ERR_NO_FILE]);
  if ($name === '') fail('Aucune photo reçue.');
  q('UPDATE clients SET photo=?, updated=? WHERE id=?', [$name, time(), $id]);
  delete_photo((string)$old);
  out(['ok' => true]);
}
case 'clients.csv': {
  $t = sheets_tables()['Étudiants'];
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="etudiants-gysma-' . date('Y-m-d') . '.csv"');
  header('Cache-Control: no-store');
  $o = fopen('php://output', 'w');
  fwrite($o, "\xEF\xBB\xBF");
  foreach ($t as $r) fputcsv($o, array_map(fn($v) => preg_match('/^[=+\-@]/', (string)$v) ? "'" . $v : $v, $r), ';', '"', '');   // pas de formules Excel
  exit;
}

/* ---------- Groupes (promotions) ---------- */
case 'groupes': {
  $rows = q("SELECT g.*, (SELECT COUNT(*) FROM clients c WHERE c.groupe_id=g.id) ne,
      (SELECT COUNT(*) FROM seances s WHERE s.groupe_id=g.id) ns,
      (SELECT COUNT(*) FROM seances s WHERE s.groupe_id=g.id AND s.date<date('now','localtime')) nsp,
      (SELECT MIN(date) FROM seances s WHERE s.groupe_id=g.id AND s.date>=date('now','localtime')) prochaine,
      (SELECT COUNT(*) FROM presences p JOIN seances s ON s.id=p.seance_id WHERE s.groupe_id=g.id) pt,
      (SELECT COUNT(*) FROM presences p JOIN seances s ON s.id=p.seance_id WHERE s.groupe_id=g.id AND p.statut IN ('present','retard')) pp
    FROM groupes g ORDER BY g.archive, g.debut DESC, g.id DESC")->fetchAll();
  out(['ok' => true, 'groupes' => $rows]);
}
case 'groupe': {
  $id = (int)($_GET['id'] ?? 0);
  $g = q('SELECT * FROM groupes WHERE id=?', [$id])->fetch(); if (!$g) fail('Groupe introuvable.', 404);
  $etu = q('SELECT c.id, c.nom, c.tel, c.statut, c.montant, c.paye, c.photo, c.groupe_id, ' . ETU_STATS . ' FROM clients c WHERE c.groupe_id=? ORDER BY c.nom', [$id])->fetchAll();
  $seances = q('SELECT * FROM seances WHERE groupe_id=? ORDER BY date, debut', [$id])->fetchAll();
  $pres = q('SELECT p.* FROM presences p JOIN seances s ON s.id=p.seance_id WHERE s.groupe_id=?', [$id])->fetchAll();
  out(['ok' => true, 'groupe' => $g, 'etudiants' => array_map('etu_row', $etu), 'seances' => $seances, 'presences' => $pres]);
}
case 'groupe.save': {
  $g = $in['groupe'] ?? []; if (!is_array($g)) fail('Données invalides.');
  $f = ['formation' => str($g, 'formation', 200), 'nom' => str($g, 'nom', 120), 'debut' => str($g, 'debut', 10), 'fin' => str($g, 'fin', 10),
    'formateur' => str($g, 'formateur', 160), 'lieu' => str($g, 'lieu', 160), 'capacite' => max(0, (int)($g['capacite'] ?? 0)),
    'prix' => max(0, (int)($g['prix'] ?? 0)), 'notes' => str($g, 'notes', 5000), 'archive' => empty($g['archive']) ? 0 : 1];
  if ($f['nom'] === '' || $f['formation'] === '') fail('Indiquez la formation et le nom du groupe.');
  if (!date_ok($f['debut']) || !date_ok($f['fin'])) fail('Dates invalides.');
  if ($f['debut'] && $f['fin'] && $f['fin'] < $f['debut']) fail('La date de fin est avant la date de début.');
  $id = (int)($g['id'] ?? 0);
  if ($id) {
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($f)));
    q("UPDATE groupes SET $set WHERE id=?", [...array_values($f), $id]);
  } else {
    $f['created'] = time();
    $cols = implode(',', array_keys($f)); $qm = implode(',', array_fill(0, count($f), '?'));
    q("INSERT INTO groupes($cols) VALUES($qm)", array_values($f));
    $id = (int)$pdo->lastInsertId();
  }
  sheets_later();
  out(['ok' => true, 'id' => $id]);
}
case 'groupe.delete': {
  $id = (int)($in['id'] ?? 0);
  q('UPDATE clients SET groupe_id=NULL WHERE groupe_id=?', [$id]);
  q('DELETE FROM groupes WHERE id=?', [$id]);      // séances et présences supprimées en cascade
  sheets_later();
  out(['ok' => true]);
}
// Ajouter / retirer des étudiants d'un groupe
case 'groupe.etudiants': {
  $gid = (int)($in['groupe_id'] ?? 0);
  if (!q('SELECT 1 FROM groupes WHERE id=?', [$gid])->fetchColumn()) fail('Groupe introuvable.', 404);
  $ids = array_map('intval', is_array($in['ids'] ?? null) ? $in['ids'] : []);
  $retirer = !empty($in['retirer']);
  foreach ($ids as $cid) {
    if ($retirer) q('UPDATE clients SET groupe_id=NULL, updated=? WHERE id=? AND groupe_id=?', [time(), $cid, $gid]);
    else q("UPDATE clients SET groupe_id=?, updated=?, statut=CASE WHEN statut IN ('nouveau','contacte','attente') THEN 'inscrit' ELSE statut END,
      montant=CASE WHEN montant=0 THEN (SELECT prix FROM groupes WHERE id=?) ELSE montant END WHERE id=?", [$gid, time(), $gid, $cid]);
  }
  sheets_later();
  out(['ok' => true]);
}

/* ---------- Séances (planning) ---------- */
case 'seance.save': {
  $s = $in['seance'] ?? []; if (!is_array($s)) fail('Données invalides.');
  $f = ['groupe_id' => (int)($s['groupe_id'] ?? 0), 'date' => str($s, 'date', 10), 'debut' => str($s, 'debut', 5), 'fin' => str($s, 'fin', 5), 'sujet' => str($s, 'sujet', 200)];
  if (!$f['date'] || !date_ok($f['date'])) fail('Date de séance invalide.');
  if (!q('SELECT 1 FROM groupes WHERE id=?', [$f['groupe_id']])->fetchColumn()) fail('Groupe introuvable.', 404);
  $id = (int)($s['id'] ?? 0);
  if ($id) q('UPDATE seances SET date=?, debut=?, fin=?, sujet=? WHERE id=? AND groupe_id=?', [$f['date'], $f['debut'], $f['fin'], $f['sujet'], $id, $f['groupe_id']]);
  else q('INSERT INTO seances(groupe_id,date,debut,fin,sujet) VALUES(?,?,?,?,?)', array_values($f));
  out(['ok' => true]);
}
// Plusieurs séances d'un coup : jours de la semaine choisis, entre deux dates
case 'seances.generer': {
  $gid = (int)($in['groupe_id'] ?? 0);
  $from = str($in, 'du', 10); $to = str($in, 'au', 10);
  $jours = array_map('intval', is_array($in['jours'] ?? null) ? $in['jours'] : []);
  if (!q('SELECT 1 FROM groupes WHERE id=?', [$gid])->fetchColumn()) fail('Groupe introuvable.', 404);
  if (!$from || !$to || !date_ok($from) || !date_ok($to) || $to < $from) fail('Période invalide.');
  if (!$jours) fail('Choisissez au moins un jour de la semaine.');
  $d = new DateTime($from); $end = new DateTime($to); $n = 0;
  $exist = q('SELECT date FROM seances WHERE groupe_id=?', [$gid])->fetchAll(PDO::FETCH_COLUMN);
  while ($d <= $end && $n < 400) {
    $ds = $d->format('Y-m-d');
    if (in_array((int)$d->format('N'), $jours, true) && !in_array($ds, $exist, true)) {
      q('INSERT INTO seances(groupe_id,date,debut,fin,sujet) VALUES(?,?,?,?,?)', [$gid, $ds, str($in, 'debut', 5), str($in, 'fin', 5), str($in, 'sujet', 200)]);
      $n++;
    }
    $d->modify('+1 day');
  }
  out(['ok' => true, 'n' => $n]);
}
case 'seance.delete': {
  q('DELETE FROM seances WHERE id=?', [(int)($in['id'] ?? 0)]);
  sheets_later();
  out(['ok' => true]);
}

/* ---------- Présences ---------- */
// { seance_id, marks: { client_id: "present"|"absent"|"retard"|"excuse"|"" } }
case 'presences.save': {
  $sid = (int)($in['seance_id'] ?? 0);
  if (!q('SELECT 1 FROM seances WHERE id=?', [$sid])->fetchColumn()) fail('Séance introuvable.', 404);
  $marks = is_array($in['marks'] ?? null) ? $in['marks'] : [];
  $pdo->beginTransaction();
  foreach ($marks as $cid => $st) {
    $cid = (int)$cid;
    if ($st === '' || $st === null) q('DELETE FROM presences WHERE seance_id=? AND client_id=?', [$sid, $cid]);
    elseif (in_array($st, PRESENCES, true)) q('INSERT INTO presences(seance_id,client_id,statut) VALUES(?,?,?) ON CONFLICT(seance_id,client_id) DO UPDATE SET statut=excluded.statut', [$sid, $cid, $st]);
  }
  $pdo->commit();
  sheets_later();
  out(['ok' => true]);
}

/* ---------- Paiements ---------- */
case 'paiements': {
  $where = []; $p = [];
  $m = (string)($_GET['mois'] ?? '');
  if (preg_match('/^\d{4}-\d{2}$/', $m)) { $where[] = 'substr(p.date,1,7)=?'; $p[] = $m; }
  $rows = q('SELECT p.*, c.nom, c.tel, c.formation FROM paiements p JOIN clients c ON c.id=p.client_id' .
    ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY p.date DESC, p.id DESC LIMIT 3000', $p)->fetchAll();
  $soldes = q("SELECT c.id, c.nom, c.tel, c.formation, c.montant, c.paye, c.statut, g.nom gnom FROM clients c LEFT JOIN groupes g ON g.id=c.groupe_id
    WHERE c.statut IN ('inscrit','termine') AND c.montant>c.paye ORDER BY (c.montant-c.paye) DESC")->fetchAll();
  $parMois = q("SELECT substr(date,1,7) m, SUM(montant) total, COUNT(*) n FROM paiements GROUP BY m ORDER BY m DESC LIMIT 24")->fetchAll();
  out(['ok' => true, 'paiements' => $rows, 'soldes' => $soldes, 'parMois' => $parMois, 'modes' => MODES_PAIEMENT]);
}
case 'paiement.add': {
  $cid = (int)($in['client_id'] ?? 0);
  $montant = (int)($in['montant'] ?? 0);
  $date = str($in, 'date', 10) ?: date('Y-m-d');
  if (!q('SELECT 1 FROM clients WHERE id=?', [$cid])->fetchColumn()) fail('Étudiant introuvable.', 404);
  if ($montant <= 0) fail('Indiquez un montant positif.');
  if (!date_ok($date)) fail('Date invalide.');
  q('INSERT INTO paiements(client_id,date,montant,mode,note,created) VALUES(?,?,?,?,?,?)', [$cid, $date, $montant, str($in, 'mode', 30), str($in, 'note', 300), time()]);
  recalc_paye($cid);
  q('UPDATE clients SET updated=? WHERE id=?', [time(), $cid]);
  sheets_later();
  out(['ok' => true]);
}
case 'paiement.delete': {
  $id = (int)($in['id'] ?? 0);
  $cid = (int)q('SELECT client_id FROM paiements WHERE id=?', [$id])->fetchColumn();
  q('DELETE FROM paiements WHERE id=?', [$id]);
  if ($cid) recalc_paye($cid);
  sheets_later();
  out(['ok' => true]);
}

/* ---------- Attestations et certificats ---------- */
case 'certificats': {
  $st = (string)($_GET['statut'] ?? '');
  $rows = q('SELECT x.*, c.nom, c.tel, c.formation, g.nom gnom FROM certificats x JOIN clients c ON c.id=x.client_id LEFT JOIN groupes g ON g.id=c.groupe_id' .
    (in_array($st, ['attente', 'delivre'], true) ? ' WHERE x.statut=?' : '') . ' ORDER BY x.statut, x.id DESC', in_array($st, ['attente', 'delivre'], true) ? [$st] : [])->fetchAll();
  // Étudiants ayant terminé sans certificat enregistré
  $sans = q("SELECT c.id, c.nom, c.formation, g.nom gnom FROM clients c LEFT JOIN groupes g ON g.id=c.groupe_id
    WHERE c.statut='termine' AND NOT EXISTS (SELECT 1 FROM certificats x WHERE x.client_id=c.id) ORDER BY c.nom")->fetchAll();
  out(['ok' => true, 'certificats' => $rows, 'sans' => $sans]);
}
case 'certificat.save': {
  $x = $in['certificat'] ?? []; if (!is_array($x)) fail('Données invalides.');
  $f = ['client_id' => (int)($x['client_id'] ?? 0), 'type' => str($x, 'type', 120), 'statut' => ($x['statut'] ?? '') === 'delivre' ? 'delivre' : 'attente',
    'date_delivrance' => str($x, 'date_delivrance', 10), 'date_remise' => str($x, 'date_remise', 10), 'note' => str($x, 'note', 500)];
  if (!q('SELECT 1 FROM clients WHERE id=?', [$f['client_id']])->fetchColumn()) fail('Étudiant introuvable.', 404);
  if ($f['type'] === '') fail('Indiquez le type de certificat.');
  if (!date_ok($f['date_delivrance']) || !date_ok($f['date_remise'])) fail('Dates invalides.');
  if ($f['statut'] === 'delivre' && $f['date_delivrance'] === '') $f['date_delivrance'] = date('Y-m-d');
  $id = (int)($x['id'] ?? 0);
  if ($id) {
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($f)));
    q("UPDATE certificats SET $set WHERE id=?", [...array_values($f), $id]);
  } else {
    $f['created'] = time();
    $cols = implode(',', array_keys($f)); $qm = implode(',', array_fill(0, count($f), '?'));
    q("INSERT INTO certificats($cols) VALUES($qm)", array_values($f));
  }
  sheets_later();
  out(['ok' => true]);
}
case 'certificat.delete': {
  q('DELETE FROM certificats WHERE id=?', [(int)($in['id'] ?? 0)]);
  sheets_later();
  out(['ok' => true]);
}

/* ---------- Intégrations : Google Sheets (secret, jamais publié sur le site) ---------- */
case 'integrations': {
  out(['ok' => true, 'sheetsUrl' => (string)meta_get('sheets_url'), 'sheetsToken' => (string)meta_get('sheets_token'),
    'sheetsLast' => json_decode((string)(meta_get('sheets_last') ?: 'null'), true)]);
}
case 'integrations.save': {
  $url = trim((string)($in['sheetsUrl'] ?? ''));
  if ($url !== '' && !preg_match('#^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$#', $url)) fail('Le lien doit être l’adresse « /exec » de l’application Apps Script (https://script.google.com/macros/s/…/exec).');
  meta_set('sheets_url', $url);
  if (!meta_get('sheets_token')) meta_set('sheets_token', bin2hex(random_bytes(16)));
  out(['ok' => true, 'sheetsToken' => meta_get('sheets_token')]);
}
case 'sheets.sync': {
  $r = sheets_push();
  if (!$r['ok']) fail('Synchronisation échouée : ' . $r['error']);
  out(['ok' => true, 'last' => $r]);
}

default: require __DIR__ . '/stock.php';
}
