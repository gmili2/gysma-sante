#!/usr/bin/env bash
# Déploie le site statique sur l'hébergement cPanel Namecheap :
#   ~/gysma-sante.mygympro.club  →  https://gysma-sante.mygympro.club
#   ./scripts/deploy.sh
set -euo pipefail
SITE_DIR=gysma-sante.mygympro.club
SSH_TARGET=gmbimeor@server71-1.web-hosting.com
SSH="ssh -i $HOME/.ssh/gmbijoux_deploy -p 21098 -o LogLevel=ERROR"
cd "$(dirname "$0")/.."
rsync -az --delete --exclude "img/video/" -e "$SSH" assets/ "$SSH_TARGET:$SITE_DIR/assets/"
# Espace admin et API (les données vivent hors du site : ~/gysma-data)
rsync -az --delete -e "$SSH" api/ "$SSH_TARGET:$SITE_DIR/api/"
rsync -az --delete -e "$SSH" admin/ "$SSH_TARGET:$SITE_DIR/admin/"
# Dépendances PHP (SDK Claude) : installées en local avec « composer install --no-dev », jamais accessibles par le web
if [ -f vendor/autoload.php ]; then
  rsync -az --delete -e "$SSH" vendor/ "$SSH_TARGET:$SITE_DIR/vendor/"
  rsync -az -e "$SSH" scripts/htaccess-vendor "$SSH_TARGET:$SITE_DIR/vendor/.htaccess"
fi
# Nouvelle version de admin.js / admin.css à chaque déploiement (contre le cache Cloudflare)
$SSH "$SSH_TARGET" "sed -i 's/?v=[A-Za-z0-9]*\"/?v=$(date +%Y%m%d%H%M%S)\"/g' $SITE_DIR/admin/index.html"
# Dossiers écrits par l'admin : jamais écrasés par le déploiement, seulement protégés
$SSH "$SSH_TARGET" "mkdir -p ~/gysma-data $SITE_DIR/uploads $SITE_DIR/contenu && chmod 700 ~/gysma-data"
rsync -az -e "$SSH" scripts/htaccess-uploads "$SSH_TARGET:$SITE_DIR/uploads/.htaccess"
rsync -az -e "$SSH" scripts/htaccess-contenu "$SSH_TARGET:$SITE_DIR/contenu/.htaccess"
# Version des CSS/JS = date du déploiement : Cloudflare et les navigateurs reprennent la nouvelle version.
V=$(date +%Y%m%d%H%M%S)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
for f in *.html; do
  sed "s/?v=[A-Za-z0-9]*\"/?v=$V\"/g" "$f" > "$TMP/$f"
done
cp sitemap.xml robots.txt "$TMP/"
chmod 644 "$TMP"/*
chmod 755 "$TMP"   # mktemp crée le dossier en 700 : rsync recopierait ces droits sur la racine du site
rsync -az -e "$SSH" "$TMP"/ "$SSH_TARGET:$SITE_DIR/"
# Crée la base au premier déploiement et régénère le contenu public depuis l'admin
$SSH "$SSH_TARGET" "cd $SITE_DIR && php api/setup.php"
echo "✓ https://gysma-sante.mygympro.club"
