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
echo "✓ https://gysma-sante.mygympro.club"
