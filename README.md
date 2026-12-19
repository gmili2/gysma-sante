# Gysma Santé – plateforme-agenda des formations

Site statique (HTML / CSS / JS, sans build) de Gysma Santé, Institut Ibn Sina et École de Santé Larmen :
agenda des sessions, catalogue de 75 formations, fiches détaillées, espace membre et réservation par WhatsApp.

## Structure

```
index.html            accueil : hero, prochaines dates, urgences, parcours, chiffres, catalogue, FAQ, contact
calendrier.html       calendrier filtrable (vue liste / vue mois)
formation.html        fiche détail d'une formation (formation.html?f=botox-et-filler)
inscription.html      inscription en ligne avec photo (inscription.html?f=aide-soignant)
actualites.html       articles courts
ressources.html       guides, vidéos, conseils pour lancer son cabinet
espace-membre.html    profil, favoris, rappels de dates, historique des demandes
assets/js/data.js     configuration + catalogue + contenu des fiches
assets/js/sessions.js LES DATES DU CALENDRIER (une ligne = une session)
assets/js/app.js      logique du site
assets/css/style.css  styles (thème clair / sombre automatique)
sitemap.xml, robots.txt
```

## Modifier le contenu

- **Dates des sessions** : `assets/js/sessions.js`. Le nom de la formation doit être écrit exactement comme dans le catalogue.
  Les sessions passées disparaissent seules ; « À ne pas laisser passer » et les compteurs se calculent seuls.
- **Configuration** (`assets/js/data.js`) : `WHATSAPP`, `PHONES`, `EMAIL`, `FOUNDER_DEADLINE` (fin du compte à rebours
  « membre fondateur »), `STAGIAIRES_FORMES` (chiffre clé), établissements, villes.
- **Catalogue** : `CATALOGUE` ; niveau avancé : `AVANCE` ; établissement par formation : `ETAB_PAR_FORMATION`.
- **Fiches détail** : modèle par catégorie (`MODELES`), personnalisable formation par formation (`FICHES`).
- **Articles et ressources** : directement dans `actualites.html` et `ressources.html`.

L'espace membre n'a pas de serveur : profil, favoris, rappels et historique sont enregistrés dans le navigateur du visiteur.
Toutes les demandes partent sur WhatsApp.

## Lancer en local

```bash
python3 -m http.server 8080   # puis http://localhost:8080
```

## Production

https://gysma-sante.mygympro.club (cPanel Namecheap, derrière Cloudflare). Déployer : `./scripts/deploy.sh`
(versionne automatiquement les CSS/JS de toutes les pages pour vider le cache Cloudflare).

## Espace admin

Adresse : `/admin/` (un seul compte, mot de passe modifiable dans **Réglages**).

- **Centre de formation** : étudiants (préinscriptions, confirmation / refus, fiche avec photo), groupes et planning des séances, appel et taux de présence, paiements (versements, reste à payer, relance WhatsApp), certificats, copie automatique vers Google Sheets (Réglages). Architecture et hébergement : `docs/plateforme.md`.
- **Appels** (`#appels`, `api/appels.php`) : import d'un fichier Excel (.xlsx) ou CSV (lu dans le navigateur, colonnes reconnues automatiquement, 0 initial des numéros rétabli) → fiches étudiants + liste d'appels. Sur le téléphone, chaque numéro s'ouvre dans le composeur ; après le résultat (intéressé, inscrit, à rappeler, pas de réponse…), le suivant s'ouvre au bout de 3 s. Les « pas de réponse » reviennent 2 h plus tard (3 essais), les rappels à l'heure choisie ; tout est noté dans l'historique de la fiche.
- **Saisie intelligente** (`#saisie`, `api/saisie.php`) : un texte libre (notes, message WhatsApp, facture) est envoyé à Claude (`claude-opus-5-5`, sortie JSON structurée), qui prépare des fiches étudiants et produits. Le serveur vérifie lui-même les champs manquants, les doublons (téléphone, référence, nom de produit) et les formations hors catalogue ; rien n'est inséré avant validation. Prérequis : `composer install --no-dev` (crée `vendor/`, déployé par `scripts/deploy.sh` et fermé au web) et une clé API dans **Réglages**.
- **Boutique** : produits vendus aux clients (stock, entrées fournisseur, sorties, inventaire, alerte de stock bas), ventes avec remise, marge, reçu imprimable et envoi WhatsApp. Une vente retire le stock ; l'annuler le remet.
- **Inscription en ligne** : `inscription.html?f=<formation>` (photo stockée hors du web dans `~/gysma-data/photos`).
- **Demandes et clients** : le formulaire d'inscription, l'espace membre et les clics « Réserver » / WhatsApp sont enregistrés sur le serveur (en plus du message WhatsApp). Une fiche client est créée par numéro de téléphone ; statut, montant, paiements, notes, export Excel.
- **Contenu** : formations, sessions, vidéos, avis vocaux, actualités et réglages se modifient dans l'admin. Chaque enregistrement régénère `contenu/site.js`, que les pages chargent avant `assets/js/data.js` (qui ne sert plus que de valeurs de secours).
- **Données** : base SQLite dans `~/gysma-data/` (hors du dossier public). Fichiers envoyés dans `uploads/`. Ni l'un ni l'autre n'est dans git ni écrasé par `scripts/deploy.sh`.
- Mot de passe oublié : `ssh … 'cd gysma-sante.mygympro.club && php api/setup.php -'` puis taper le nouveau mot de passe.
- Le contenu de départ de la base vient de `api/seed.json` (généré par `node tools/export-seed.js`), utilisé une seule fois, à la création de la base.
