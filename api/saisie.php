<?php
/* Saisie intelligente (incluse par stock.php, admin déjà vérifié) :
   un texte libre → Claude repère les étudiants / clients et les produits qu'il décrit → fiches pré-remplies,
   avec la liste de ce qui manque. Rien n'est inséré ici : l'admin vérifie puis valide (client.save / produit.save).
   Nécessite le SDK officiel (composer require anthropic-ai/sdk guzzlehttp/guzzle) et une clé API dans Réglages. */
declare(strict_types=1);

const SAISIE_MODELE = 'claude-opus-5-5';
const SAISIE_MAX = 8000;   // caractères par analyse
const NIVEAUX_ETUDES = ['Sans diplôme', 'Niveau collège', 'Niveau lycée', 'Baccalauréat', 'Bac +2', 'Licence (Bac +3)', 'Master (Bac +5)', 'Doctorat'];
// Champs indispensables : sans eux, la fiche est signalée en avertissement
const REQUIS_CLIENT = ['nom' => 'nom complet', 'tel' => 'téléphone', 'formation' => 'formation'];
const REQUIS_PRODUIT = ['nom' => 'nom du produit', 'prix_vente' => 'prix de vente', 'stock_initial' => 'quantité en stock'];
const UTILES_CLIENT = ['ville' => 'ville', 'cin' => 'CIN'];
const UTILES_PRODUIT = ['prix_achat' => 'prix d’achat', 'categorie' => 'catégorie'];

function sdk_ok(): bool { return is_file(dirname(__DIR__) . '/vendor/autoload.php'); }
function nul(string $t): array { return ['type' => [$t, 'null']]; }
function saisie_schema(): array {
  $s = nul('string');
  $client = ['type' => 'object', 'additionalProperties' => false, 'properties' => [
    'nom' => $s, 'tel' => $s, 'email' => $s, 'cin' => $s,
    'naissance' => ['type' => ['string', 'null'], 'description' => 'AAAA-MM-JJ'],
    'sexe' => ['type' => ['string', 'null'], 'description' => 'F ou H'],
    'nationalite' => $s, 'ville' => $s, 'adresse' => $s,
    'niveau' => ['type' => ['string', 'null'], 'description' => 'Une de ces valeurs exactement : ' . implode(' | ', NIVEAUX_ETUDES)],
    'profil' => $s, 'formation' => $s,
    'statut' => ['type' => ['string', 'null'], 'description' => 'contacte | inscrit, ou null'],
    'montant' => nul('integer'), 'notes' => $s]];
  $client['required'] = array_keys($client['properties']);
  $produit = ['type' => 'object', 'additionalProperties' => false, 'properties' => [
    'nom' => $s, 'reference' => $s, 'categorie' => $s, 'marque' => $s, 'fournisseur' => $s,
    'prix_achat' => nul('integer'), 'prix_vente' => nul('integer'), 'stock_initial' => nul('integer'), 'seuil' => nul('integer'),
    'peremption' => ['type' => ['string', 'null'], 'description' => 'AAAA-MM-JJ'], 'notes' => $s]];
  $produit['required'] = array_keys($produit['properties']);
  $item = ['type' => 'object', 'additionalProperties' => false, 'properties' => [
    'type' => ['type' => 'string', 'enum' => ['client', 'produit']],
    'extrait' => ['type' => 'string', 'description' => 'Le passage du texte qui décrit cette fiche, recopié tel quel'],
    'client' => $client, 'produit' => $produit,
    'remarques' => ['type' => 'array', 'items' => ['type' => 'string']]],
    'required' => ['type', 'extrait', 'client', 'produit', 'remarques']];
  return ['type' => 'object', 'additionalProperties' => false, 'properties' => [
    'fiches' => ['type' => 'array', 'items' => $item],
    'non_compris' => ['type' => 'array', 'items' => ['type' => 'string']]],
    'required' => ['fiches', 'non_compris']];
}
function saisie_contexte(): string {
  $f = array_map(fn($x) => $x['nom'], content_get('formations') ?: []);
  $cats = q("SELECT DISTINCT categorie FROM produits WHERE categorie<>'' ORDER BY categorie")->fetchAll(PDO::FETCH_COLUMN);
  return "Formations du catalogue (recopier le nom exact) :\n- " . implode("\n- ", $f) .
    "\n\nCatégories de produits déjà utilisées : " . ($cats ? implode(', ', $cats) : 'aucune');
}
const SAISIE_SYSTEME = <<<TXT
Tu aides le secrétariat de Gysma Santé, un centre de formation paramédicale et esthétique au Maroc, qui vend aussi des produits (cosmétiques, matériel) au comptoir.
On te donne un texte libre écrit par l'équipe : notes rapides, message WhatsApp recopié, liste, facture… Il peut décrire des étudiants ou clients (personnes qui s'inscrivent ou demandent une formation) et des produits à ajouter au stock. Il peut mêler français, darija en lettres latines et abréviations.

Pour chaque personne ou produit décrit, crée une fiche :
- type "client" : remplis l'objet client, et mets tous les champs de l'objet produit à null.
- type "produit" : remplis l'objet produit, et mets tous les champs de l'objet client à null.

Règles :
- N'invente jamais une information absente du texte : laisse le champ à null. Une fiche incomplète vaut mieux qu'une donnée fausse ; l'équipe complétera.
- formation : uniquement un nom exact de la liste du catalogue. Si le texte cite une formation proche (abréviation, faute), choisis la plus probable et ajoute une remarque ; si aucune ne correspond, null et une remarque qui cite ce qui était écrit.
- tel : garde les chiffres tels qu'écrits (06…, 07…, +212…).
- naissance et peremption : format AAAA-MM-JJ ; si seule l'année ou un âge est donné, null et une remarque.
- sexe : F ou H seulement si le texte le dit ou si le prénom ne laisse aucun doute ; sinon null.
- Montants en dirhams entiers (« 1 200 dh », « 1.2k » → 1200). montant = prix total de la formation pour cette personne, s'il est indiqué.
- statut : "inscrit" si le texte dit qu'elle est inscrite ou a payé ; "contacte" si on l'a déjà appelée ; sinon null.
- stock_initial : la quantité reçue ou en stock ; seuil : le seuil d'alerte s'il est indiqué.
- Mets dans notes ce qui est utile mais n'a pas de champ (disponibilités, acompte versé, couleur, contenance…).
- remarques : une phrase courte par doute ou interprétation (« Prénom seulement, nom de famille manquant », « "esthé" compris comme Esthétique… »).
- non_compris : les passages du texte que tu n'as pas pu rattacher à une fiche.
Écris les remarques en français, simplement.
TXT;

function saisie_appel(string $texte): array {
  require_once dirname(__DIR__) . '/vendor/autoload.php';
  $client = new \Anthropic\Client(apiKey: (string)meta_get('claude_key'), requestOptions: [
    'transporter' => new \GuzzleHttp\Client(['timeout' => 90.0]),
    'maxRetries' => 2,
  ]);
  try {
    $m = $client->beta->messages->create(
      model: SAISIE_MODELE,
      maxTokens: 16000,
      system: [['type' => 'text', 'text' => SAISIE_SYSTEME . "\n\nDate du jour : " . date('Y-m-d') . "\n\n" . saisie_contexte()]],
      messages: [['role' => 'user', 'content' => "Texte à analyser :\n<texte>\n" . $texte . "\n</texte>"]],
      outputConfig: ['effort' => 'medium', 'format' => ['type' => 'json_schema', 'schema' => saisie_schema()]],
      fallbacks: 'default',
      betas: ['server-side-fallback-2026-07-01'],
    );
  } catch (\Anthropic\Core\Exceptions\APIStatusException $e) {
    $t = $e->getType();
    fail(match ($t) {
      'authentication_error' => 'Clé API Claude refusée : vérifiez-la dans Réglages.',
      'permission_error' => 'Cette clé API n’a pas accès au modèle.',
      'rate_limit_error' => 'Trop de demandes à Claude : réessayez dans une minute.',
      'overloaded_error' => 'Claude est surchargé : réessayez dans quelques instants.',
      'billing_error' => 'Crédit API épuisé : rechargez le compte Anthropic.',
      default => 'Erreur de Claude (' . ($t ?: 'inconnue') . ').',
    }, 502);
  } catch (\Anthropic\Core\Exceptions\APIConnectionException $e) {
    fail('Impossible de joindre Claude (délai dépassé ou réseau).', 504);
  }
  if ($m->stopReason === 'refusal') fail('Claude a refusé d’analyser ce texte.', 422);
  if ($m->stopReason === 'max_tokens') fail('Texte trop long pour une seule analyse : découpez-le en plusieurs parties.', 422);
  foreach ($m->content as $b) {
    if ($b->type === 'text') {
      $j = json_decode($b->text, true);
      if (is_array($j) && isset($j['fiches'])) return $j;
    }
  }
  fail('Réponse de Claude illisible : réessayez.', 502);
}

// Vérifications faites par le serveur, sans faire confiance au modèle : champs manquants, doublons, formation inconnue
function saisie_verifier(array $r): array {
  $formations = array_map(fn($x) => $x['nom'], content_get('formations') ?: []);
  $out = [];
  foreach ($r['fiches'] ?? [] as $i => $f) {
    $type = ($f['type'] ?? '') === 'produit' ? 'produit' : 'client';
    $d = array_map(fn($v) => is_string($v) ? trim($v) : $v, (array)($f[$type] ?? []));
    $d = array_filter($d, fn($v) => $v !== null && $v !== '');
    $alertes = array_values(array_filter(array_map('strval', (array)($f['remarques'] ?? []))));
    $manque = []; $conseil = []; $doublon = null;
    [$req, $util] = $type === 'client' ? [REQUIS_CLIENT, UTILES_CLIENT] : [REQUIS_PRODUIT, UTILES_PRODUIT];
    foreach ($req as $k => $l) if (!isset($d[$k])) $manque[] = $l;
    foreach ($util as $k => $l) if (!isset($d[$k])) $conseil[] = $l;
    if ($type === 'client') {
      if (isset($d['formation']) && !in_array($d['formation'], $formations, true)) {
        $alertes[] = 'Formation « ' . $d['formation'] . ' » absente du catalogue : choisissez-la dans la liste.';
        unset($d['formation']); $manque[] = 'formation';
      }
      if (isset($d['tel'])) {
        $tn = tel_norm((string)$d['tel']);
        if (strlen(preg_replace('/\D/', '', (string)$d['tel'])) < 9) $alertes[] = 'Le téléphone « ' . $d['tel'] . ' » semble incomplet.';
        $x = $tn !== '' ? q('SELECT id, nom, formation, statut FROM clients WHERE tel_norm=?', [$tn])->fetch() : false;
        if ($x) $doublon = ['id' => (int)$x['id'], 'nom' => $x['nom'], 'detail' => $x['formation']];
      }
      if (isset($d['email']) && !filter_var($d['email'], FILTER_VALIDATE_EMAIL)) { $alertes[] = 'E-mail « ' . $d['email'] . ' » invalide.'; unset($d['email']); }
      if (isset($d['naissance']) && !date_ok((string)$d['naissance'])) unset($d['naissance']);
      if (isset($d['sexe']) && !in_array($d['sexe'], ['F', 'H'], true)) unset($d['sexe']);
      if (isset($d['niveau']) && !in_array($d['niveau'], NIVEAUX_ETUDES, true)) unset($d['niveau']);
      if (isset($d['statut']) && !in_array($d['statut'], ['nouveau', 'contacte', 'attente', 'inscrit'], true)) unset($d['statut']);
    } else {
      if (isset($d['prix_achat'], $d['prix_vente']) && $d['prix_vente'] < $d['prix_achat']) $alertes[] = 'Prix de vente inférieur au prix d’achat : vérifiez.';
      $x = isset($d['reference']) ? q('SELECT id, nom, stock FROM produits WHERE reference=?', [$d['reference']])->fetch() : false;
      if (!$x && isset($d['nom'])) $x = q('SELECT id, nom, stock FROM produits WHERE nom=? COLLATE NOCASE AND archive=0', [$d['nom']])->fetch();
      if ($x) $doublon = ['id' => (int)$x['id'], 'nom' => $x['nom'], 'detail' => 'stock actuel : ' . (int)$x['stock']];
      if (isset($d['peremption']) && !date_ok((string)$d['peremption'])) unset($d['peremption']);
    }
    $out[] = ['type' => $type, 'extrait' => (string)($f['extrait'] ?? ''), 'data' => $d, 'manque' => $manque, 'conseil' => $conseil,
      'alertes' => $alertes, 'doublon' => $doublon];
  }
  return $out;
}

switch ($a) {
case 'saisie.config': {
  $k = (string)meta_get('claude_key');
  out(['ok' => true, 'sdk' => sdk_ok(), 'cle' => $k !== '', 'cleMasquee' => $k !== '' ? substr($k, 0, 10) . '…' . substr($k, -4) : '', 'modele' => SAISIE_MODELE]);
}
case 'saisie.cle': {
  $k = trim((string)($in['cle'] ?? ''));
  if ($k !== '' && !preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $k)) fail('Ce n’est pas une clé API Anthropic (elle commence par « sk-ant- »).');
  meta_set('claude_key', $k);
  out(['ok' => true]);
}
case 'saisie.analyser': {
  $texte = trim((string)($in['texte'] ?? ''));
  if ($texte === '') fail('Écrivez ou collez d’abord une description.');
  if (mb_strlen($texte) > SAISIE_MAX) fail('Texte trop long (' . SAISIE_MAX . ' caractères maximum) : découpez-le.');
  if (!sdk_ok()) fail('Le module Claude n’est pas encore installé sur le serveur (dossier vendor/).', 503);
  if (!meta_get('claude_key')) fail('Ajoutez d’abord votre clé API Claude dans Réglages.', 503);
  if (rate_limited('saisie', 60, 3600)) fail('Limite atteinte : 60 analyses par heure.', 429);
  hit('saisie');
  $r = saisie_appel($texte);
  out(['ok' => true, 'fiches' => saisie_verifier($r), 'nonCompris' => array_values(array_filter(array_map('strval', (array)($r['non_compris'] ?? []))))]);
}
default: require __DIR__ . '/appels.php';
}
