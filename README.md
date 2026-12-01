# Gysma Santé – site des formations

Site vitrine statique (HTML / CSS / JS, sans build) de Gysma Santé, Institut Ibn Sina et École de Santé Larmen :
catalogue de 75 formations, sélection multiple et inscription par WhatsApp.

## Structure

```
index.html            page unique
assets/css/style.css  styles (thème clair / sombre automatique)
assets/js/main.js     configuration + catalogue + logique
assets/img/           logos des trois établissements, favicon
```

## Modifier le contenu

Tout se règle en haut de `assets/js/main.js` :

- `WHATSAPP` : numéro qui reçoit les demandes (format international sans `+`, ex. `212635418538`) ;
- `PHONES`, `EMAIL` : coordonnées affichées dans « Contact » ;
- `CATALOGUE` : catégories et formations (les compteurs et la liste du formulaire se mettent à jour seuls).

## Lancer en local

```bash
python3 -m http.server 8080   # puis http://localhost:8080
```

## Mise en ligne

Copier les fichiers tels quels sur n'importe quel hébergement statique (cPanel, GitHub Pages, Netlify…).

## Production

https://gysma-sante.mygympro.club (cPanel Namecheap, derrière Cloudflare). Déployer : `./scripts/deploy.sh`
(versionne automatiquement les CSS/JS pour vider le cache Cloudflare).
