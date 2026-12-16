<?php
/* Stock et ventes de produits (inclus par modules.php, admin déjà vérifié).
   Le stock d'un produit = somme de ses mouvements (entrées +, ventes et sorties −) ; produits.stock en garde le total. */
declare(strict_types=1);

const TYPES_MVT = ['entree', 'sortie', 'ajustement'];

function recalc_stock(int $pid): void {
  q('UPDATE produits SET stock=(SELECT COALESCE(SUM(quantite),0) FROM mouvements WHERE produit_id=?), updated=? WHERE id=?', [$pid, time(), $pid]);
}
function produit_row(array $p): array {
  foreach (['id', 'created', 'updated', 'prix_achat', 'prix_vente', 'stock', 'seuil', 'archive'] as $k) $p[$k] = (int)($p[$k] ?? 0);
  $p['etat'] = $p['archive'] ? 'archive' : ($p['stock'] <= 0 ? 'rupture' : ($p['stock'] <= $p['seuil'] ? 'bas' : 'ok'));
  if (isset($p['vendus'])) $p['vendus'] = (int)$p['vendus'];
  return $p;
}

switch ($a) {

case 'produits': {
  $where = []; $p = [];
  $qs = trim((string)($_GET['q'] ?? ''));
  if ($qs !== '') { $where[] = '(nom LIKE ? OR reference LIKE ? OR marque LIKE ? OR fournisseur LIKE ? OR categorie LIKE ?)'; array_push($p, ...array_fill(0, 5, '%' . $qs . '%')); }
  if (($c = (string)($_GET['categorie'] ?? '')) !== '') { $where[] = 'categorie=?'; $p[] = $c; }
  $f = (string)($_GET['filtre'] ?? '');
  $where[] = $f === 'archive' ? 'archive=1' : 'archive=0';
  if ($f === 'bas') $where[] = 'stock<=seuil';
  elseif ($f === 'rupture') $where[] = 'stock<=0';
  $since = date('Y-m-d', strtotime('-30 days'));
  $rows = q('SELECT p.*, (SELECT COALESCE(SUM(l.quantite),0) FROM vente_lignes l JOIN ventes v ON v.id=l.vente_id WHERE l.produit_id=p.id AND v.date>=?) vendus
    FROM produits p WHERE ' . implode(' AND ', $where) . ' ORDER BY nom COLLATE NOCASE', [$since, ...$p])->fetchAll();
  $t = q('SELECT COUNT(*) n, COALESCE(SUM(MAX(stock,0)*prix_achat),0) va, COALESCE(SUM(MAX(stock,0)*prix_vente),0) vv,
    COALESCE(SUM(stock<=seuil),0) bas, COALESCE(SUM(stock<=0),0) rupture FROM produits WHERE archive=0')->fetch();
  out(['ok' => true, 'produits' => array_map('produit_row', $rows),
    'stats' => array_map('intval', $t),
    'categories' => q("SELECT DISTINCT categorie FROM produits WHERE categorie<>'' ORDER BY categorie COLLATE NOCASE")->fetchAll(PDO::FETCH_COLUMN),
    'marques' => q("SELECT DISTINCT marque FROM produits WHERE marque<>'' ORDER BY marque COLLATE NOCASE")->fetchAll(PDO::FETCH_COLUMN),
    'fournisseurs' => q("SELECT DISTINCT fournisseur FROM produits WHERE fournisseur<>'' ORDER BY fournisseur COLLATE NOCASE")->fetchAll(PDO::FETCH_COLUMN)]);
}
case 'produit': {
  $id = (int)($_GET['id'] ?? 0);
  $p = q('SELECT * FROM produits WHERE id=?', [$id])->fetch();
  if (!$p) fail('Produit introuvable.', 404);
  $mv = q("SELECT m.*, v.client_nom FROM mouvements m LEFT JOIN ventes v ON v.id=m.vente_id WHERE m.produit_id=? ORDER BY m.date DESC, m.id DESC LIMIT 300", [$id])->fetchAll();
  $tot = q('SELECT COALESCE(SUM(l.quantite),0) q, COALESCE(SUM(l.quantite*l.prix),0) ca, COALESCE(SUM(l.quantite*(l.prix-l.cout)),0) marge FROM vente_lignes l WHERE l.produit_id=?', [$id])->fetch();
  out(['ok' => true, 'produit' => produit_row($p), 'mouvements' => $mv, 'ventes' => array_map('intval', $tot)]);
}
case 'produit.save': {
  $x = $in['produit'] ?? []; if (!is_array($x)) fail('Données invalides.');
  $f = ['nom' => str($x, 'nom', 160), 'reference' => str($x, 'reference', 60), 'categorie' => str($x, 'categorie', 80), 'marque' => str($x, 'marque', 80),
    'fournisseur' => str($x, 'fournisseur', 120), 'prix_achat' => max(0, (int)($x['prix_achat'] ?? 0)), 'prix_vente' => max(0, (int)($x['prix_vente'] ?? 0)),
    'seuil' => max(0, (int)($x['seuil'] ?? 0)), 'peremption' => str($x, 'peremption', 10), 'notes' => str($x, 'notes', 1000), 'archive' => empty($x['archive']) ? 0 : 1];
  if ($f['nom'] === '') fail('Indiquez le nom du produit.');
  if (!date_ok($f['peremption'])) fail('Date de péremption invalide.');
  $id = (int)($x['id'] ?? 0);
  if ($f['reference'] !== '' && q('SELECT 1 FROM produits WHERE reference=? AND id<>?', [$f['reference'], $id])->fetchColumn()) fail('Cette référence existe déjà.');
  $f['updated'] = time();
  if ($id) {
    if (!q('SELECT 1 FROM produits WHERE id=?', [$id])->fetchColumn()) fail('Produit introuvable.', 404);
    $set = implode(',', array_map(fn($k) => "$k=?", array_keys($f)));
    q("UPDATE produits SET $set WHERE id=?", [...array_values($f), $id]);
  } else {
    $f['created'] = time();
    q('INSERT INTO produits(' . implode(',', array_keys($f)) . ') VALUES(' . implode(',', array_fill(0, count($f), '?')) . ')', array_values($f));
    $id = (int)db()->lastInsertId();
    $init = (int)($x['stock_initial'] ?? 0);
    if ($init > 0) {
      q("INSERT INTO mouvements(produit_id,date,type,quantite,prix,note,created) VALUES(?,?,'entree',?,?,'Stock initial',?)", [$id, date('Y-m-d'), $init, $f['prix_achat'], time()]);
      recalc_stock($id);
    }
  }
  sheets_later();
  out(['ok' => true, 'id' => $id]);
}
case 'produit.delete': {
  $id = (int)($in['id'] ?? 0);
  if (q('SELECT 1 FROM vente_lignes WHERE produit_id=?', [$id])->fetchColumn()) {
    q('UPDATE produits SET archive=1, updated=? WHERE id=?', [time(), $id]);   // garde l'historique des ventes
    sheets_later();
    out(['ok' => true, 'archive' => true]);
  }
  q('DELETE FROM produits WHERE id=?', [$id]);
  sheets_later();
  out(['ok' => true, 'archive' => false]);
}
case 'stock.mouvement': {
  $pid = (int)($in['produit_id'] ?? 0);
  $type = (string)($in['type'] ?? '');
  $n = (int)($in['quantite'] ?? 0);
  $date = str($in, 'date', 10) ?: date('Y-m-d');
  $prix = max(0, (int)($in['prix'] ?? 0));
  $note = str($in, 'note', 300);
  $p = q('SELECT * FROM produits WHERE id=?', [$pid])->fetch();
  if (!$p) fail('Produit introuvable.', 404);
  if (!in_array($type, TYPES_MVT, true)) fail('Type de mouvement inconnu.');
  if (!date_ok($date)) fail('Date invalide.');
  $stock = (int)$p['stock'];
  if ($type === 'ajustement') {       // inventaire : on saisit la quantité réellement comptée
    if ($n < 0) fail('La quantité comptée ne peut pas être négative.');
    $delta = $n - $stock;
    if ($delta === 0) out(['ok' => true, 'stock' => $stock]);
  } else {
    if ($n <= 0) fail('Indiquez une quantité positive.');
    if ($type === 'sortie' && $n > $stock) fail('Stock insuffisant : il reste ' . $stock . ' unité(s).');
    $delta = $type === 'entree' ? $n : -$n;
  }
  q('INSERT INTO mouvements(produit_id,date,type,quantite,prix,note,created) VALUES(?,?,?,?,?,?,?)', [$pid, $date, $type, $delta, $type === 'entree' ? $prix : 0, $note, time()]);
  if ($type === 'entree' && $prix > 0) q('UPDATE produits SET prix_achat=? WHERE id=?', [$prix, $pid]);   // dernier prix d'achat connu
  recalc_stock($pid);
  sheets_later();
  out(['ok' => true, 'stock' => (int)q('SELECT stock FROM produits WHERE id=?', [$pid])->fetchColumn()]);
}
case 'mouvement.delete': {
  $m = q('SELECT * FROM mouvements WHERE id=?', [(int)($in['id'] ?? 0)])->fetch();
  if (!$m) fail('Mouvement introuvable.', 404);
  if ($m['vente_id']) fail('Ce mouvement vient d’une vente : supprimez la vente pour l’annuler.');
  $after = (int)q('SELECT stock FROM produits WHERE id=?', [$m['produit_id']])->fetchColumn() - (int)$m['quantite'];
  if ($after < 0) fail('Impossible : le stock deviendrait négatif (' . $after . ').');
  q('DELETE FROM mouvements WHERE id=?', [$m['id']]);
  recalc_stock((int)$m['produit_id']);
  sheets_later();
  out(['ok' => true]);
}

case 'ventes': {
  $where = []; $p = [];
  $m = (string)($_GET['mois'] ?? '');
  if (preg_match('/^\d{4}-\d{2}$/', $m)) { $where[] = 'substr(v.date,1,7)=?'; $p[] = $m; }
  $qs = trim((string)($_GET['q'] ?? ''));
  if ($qs !== '') { $where[] = '(v.client_nom LIKE ? OR v.client_tel LIKE ? OR EXISTS (SELECT 1 FROM vente_lignes l WHERE l.vente_id=v.id AND l.nom LIKE ?))'; array_push($p, "%$qs%", "%$qs%", "%$qs%"); }
  $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
  $rows = q("SELECT v.*, (SELECT GROUP_CONCAT(l.quantite || ' × ' || l.nom, ', ') FROM vente_lignes l WHERE l.vente_id=v.id) detail,
    (SELECT COALESCE(SUM(l.quantite*l.cout),0) FROM vente_lignes l WHERE l.vente_id=v.id) cout FROM ventes v$w ORDER BY v.date DESC, v.id DESC LIMIT 3000", $p)->fetchAll();
  foreach ($rows as &$r) { foreach (['id', 'remise', 'total', 'cout'] as $k) $r[$k] = (int)$r[$k]; $r['marge'] = $r['total'] - $r['cout']; }
  unset($r);
  $parMois = q("SELECT substr(date,1,7) m, SUM(total) total, COUNT(*) n FROM ventes GROUP BY m ORDER BY m DESC LIMIT 24")->fetchAll();
  $top = q("SELECT l.nom, SUM(l.quantite) q, SUM(l.quantite*l.prix) ca FROM vente_lignes l JOIN ventes v ON v.id=l.vente_id$w GROUP BY l.nom ORDER BY q DESC LIMIT 8", $p)->fetchAll();
  out(['ok' => true, 'ventes' => $rows, 'parMois' => $parMois, 'top' => $top, 'modes' => MODES_PAIEMENT]);
}
case 'vente': {
  $v = q('SELECT * FROM ventes WHERE id=?', [(int)($_GET['id'] ?? 0)])->fetch();
  if (!$v) fail('Vente introuvable.', 404);
  out(['ok' => true, 'vente' => $v, 'lignes' => q('SELECT * FROM vente_lignes WHERE vente_id=? ORDER BY id', [$v['id']])->fetchAll()]);
}
case 'vente.save': {
  $lignes = $in['lignes'] ?? [];
  if (!is_array($lignes) || !$lignes) fail('Ajoutez au moins un produit.');
  $date = str($in, 'date', 10) ?: date('Y-m-d');
  if (!date_ok($date)) fail('Date invalide.');
  $pdo = db();
  $pdo->beginTransaction();
  try {
    $besoin = []; $clean = []; $sous = 0;
    foreach ($lignes as $l) {
      $pid = (int)($l['produit_id'] ?? 0); $n = (int)($l['quantite'] ?? 0); $prix = max(0, (int)($l['prix'] ?? 0));
      if ($n <= 0) continue;
      $p = q('SELECT * FROM produits WHERE id=?', [$pid])->fetch();
      if (!$p || $p['archive']) throw new RuntimeException('Produit introuvable ou archivé.');
      $besoin[$pid] = ($besoin[$pid] ?? 0) + $n;
      if ($besoin[$pid] > (int)$p['stock']) throw new RuntimeException('Stock insuffisant pour « ' . $p['nom'] . ' » : il reste ' . (int)$p['stock'] . ' unité(s).');
      $clean[] = [$pid, $p['nom'], $n, $prix, (int)$p['prix_achat']];
      $sous += $n * $prix;
    }
    if (!$clean) throw new RuntimeException('Ajoutez au moins un produit avec une quantité.');
    $remise = min($sous, max(0, (int)($in['remise'] ?? 0)));
    q('INSERT INTO ventes(created,date,client_nom,client_tel,mode,remise,total,note) VALUES(?,?,?,?,?,?,?,?)',
      [time(), $date, str($in, 'client_nom', 120), str($in, 'client_tel', 40), str($in, 'mode', 30), $remise, $sous - $remise, str($in, 'note', 300)]);
    $vid = (int)$pdo->lastInsertId();
    foreach ($clean as [$pid, $nom, $n, $prix, $cout]) {
      q('INSERT INTO vente_lignes(vente_id,produit_id,nom,quantite,prix,cout) VALUES(?,?,?,?,?,?)', [$vid, $pid, $nom, $n, $prix, $cout]);
      q("INSERT INTO mouvements(produit_id,date,type,quantite,prix,vente_id,note,created) VALUES(?,?,'vente',?,?,?,'',?)", [$pid, $date, -$n, $prix, $vid, time()]);
    }
    foreach (array_keys($besoin) as $pid) recalc_stock($pid);
    $pdo->commit();
  } catch (RuntimeException $e) { $pdo->rollBack(); fail($e->getMessage()); }
  sheets_later();
  out(['ok' => true, 'id' => $vid, 'total' => $sous - $remise]);
}
case 'vente.delete': {
  $vid = (int)($in['id'] ?? 0);
  $pdo = db();
  $pdo->beginTransaction();
  $pids = q('SELECT DISTINCT produit_id FROM mouvements WHERE vente_id=?', [$vid])->fetchAll(PDO::FETCH_COLUMN);
  q('DELETE FROM mouvements WHERE vente_id=?', [$vid]);    // les produits reviennent en stock
  q('DELETE FROM ventes WHERE id=?', [$vid]);
  foreach ($pids as $pid) recalc_stock((int)$pid);
  $pdo->commit();
  sheets_later();
  out(['ok' => true]);
}
case 'stock.csv': {
  $t = sheets_tables()[($_GET['quoi'] ?? '') === 'ventes' ? 'Ventes' : 'Produits'];
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="' . (($_GET['quoi'] ?? '') === 'ventes' ? 'ventes' : 'stock') . '-gysma-' . date('Y-m-d') . '.csv"');
  header('Cache-Control: no-store');
  $o = fopen('php://output', 'w');
  fwrite($o, "\xEF\xBB\xBF");
  foreach ($t as $r) fputcsv($o, array_map(fn($v) => preg_match('/^[=+\-@]/', (string)$v) ? "'" . $v : $v, $r), ';', '"', '');
  exit;
}

default: require __DIR__ . '/saisie.php';
}
