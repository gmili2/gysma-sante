<?php
/* À lancer en ligne de commande sur le serveur :
     php api/setup.php            → crée la base si besoin et régénère contenu/site.js
     php api/setup.php -          → lit un nouveau mot de passe admin sur l'entrée standard */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/lib.php';
$pw = ($argv[1] ?? '') === '-' ? trim((string)fgets(STDIN)) : '';
if ($pw !== '') {
  if (mb_strlen($pw) < 10) { fwrite(STDERR, "Mot de passe trop court (10 caractères minimum).\n"); exit(1); }
  meta_set('admin_hash', password_hash($pw, PASSWORD_DEFAULT));
  echo "Mot de passe admin enregistré.\n";
}
publish_site();
echo "contenu/site.js régénéré.\n";
