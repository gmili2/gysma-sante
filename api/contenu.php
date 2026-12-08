<?php
/* Sert contenu/site.js sans cache (Cloudflare ne met pas en cache les réponses PHP) :
   une modification faite dans l'admin est visible au chargement suivant. */
$f = __DIR__ . '/../contenu/site.js';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
if (!is_file($f)) { echo "/* contenu absent : valeurs de data.js */\n"; exit; }
$etag = '"' . filemtime($f) . '-' . filesize($f) . '"';
header('ETag: ' . $etag);
if (trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) { http_response_code(304); exit; }
readfile($f);
