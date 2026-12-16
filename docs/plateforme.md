# Plateforme de gestion du centre : architecture et hébergement

Ce document répond aux points 9 (hébergement) et 10 (architecture) du cahier des charges. Il décrit aussi ce qui est en place aujourd'hui sur https://gysma-sante.mygympro.club.

## 1. Architecture

```
                 Visiteurs                               Équipe du centre
                     │                                          │
        ┌────────────▼─────────────┐              ┌─────────────▼────────────┐
        │  SITE PUBLIC (statique)  │              │  TABLEAU DE BORD /admin/ │
        │  index, calendrier,      │              │  admin.js (une page)     │
        │  formation, inscription  │              │  connexion + jeton CSRF  │
        │  app.js + pixels         │              └─────────────┬────────────┘
        └──┬──────────────┬────────┘                            │
           │ contenu.php  │ inscription.php / demande.php       │ admin.php → modules.php
           │ (lecture)    │ (écriture publique, anti-spam)      │ (session obligatoire)
        ┌──▼──────────────▼─────────────────────────────────────▼────────────┐
        │                       API PHP  (api/lib.php)                       │
        │  Étudiants · Formations/Groupes · Présences · Finance · Certificats │
        └──┬───────────────────────────────┬─────────────────────────────┬───┘
           │                               │                             │
   ┌───────▼────────┐        ┌─────────────▼──────────┐    ┌─────────────▼───────────┐
   │ Base SQLite    │        │ Photos privées         │    │ INTÉGRATIONS EXTERNES   │
   │ ~/gysma-data/  │        │ ~/gysma-data/photos    │    │ Google Sheets (Apps     │
   │ (hors web)     │        │ (servies à l'admin)    │    │ Script), Meta, TikTok,  │
   └────────────────┘        └────────────────────────┘    │ WhatsApp                │
                                                           └─────────────────────────┘
```

| Module | Fichiers | Rôle |
|---|---|---|
| Site public | `*.html`, `assets/js/app.js`, `api/contenu.php` | Catalogue, calendrier et fiches. Le contenu est lu dans la base et publié par l'admin. |
| Inscription en ligne | `inscription.html`, `api/inscription.php` | Formulaire complet avec photo, enregistré comme préinscription. Protégé par un champ piège anti-robot et une limite de 8 envois par heure et par adresse IP. |
| Tableau de bord | `admin/`, `api/admin.php` | Un compte admin, une session sécurisée et un jeton CSRF sur chaque modification. |
| Étudiants | `api/modules.php` : `clients`, `client.*` | Préinscrits, inscrits, refusés. Fiche détaillée, confirmation ou refus, filtres, export Excel. |
| Formations et groupes | `groupe.*`, `seance.*` | Promotions : dates, formateur, capacité, prix, étudiants, planning des séances. |
| Présences | `presences.save` | Appel par séance : présent, absent, retard ou excusé. Historique par étudiant et taux de présence. |
| Finance | `paiement.*`, `paiements` | Versements datés. Le total payé, le reste et le statut (payé, partiel, non payé) se calculent seuls. |
| Certificats | `certificat.*` | Type, statut (en attente ou délivré), date de délivrance, date de remise. |
| Stock et ventes | `api/stock.php` : `produit.*`, `stock.mouvement`, `vente.*` | Produits vendus aux clients : stock calculé à partir des mouvements (entrées, ventes, sorties, inventaires), alertes de stock bas, ventes avec marge et reçu. |
| Saisie intelligente | `api/saisie.php` | Texte libre → fiches étudiants / produits proposées par Claude, avec avertissements (champs manquants, doublons) avant insertion. |
| Intégrations | `sheets.*`, pixels dans `app.js` | Copie vers Google Sheets, événements Meta et TikTok, liens WhatsApp. |

Chaque module est un groupe d'actions de l'API, autour d'une seule base. Cela permet de déplacer un module plus tard sans toucher aux autres, par exemple sortir la finance vers un logiciel comptable.

### Suivi marketing (Meta Pixel et TikTok Pixel)

| Moment | Meta | TikTok |
|---|---|---|
| Visite d'une page | PageView | page |
| Consultation d'une fiche formation | ViewContent | ViewContent |
| Début du remplissage du formulaire | InitiateCheckout | InitiateCheckout |
| Inscription envoyée | CompleteRegistration | CompleteRegistration |
| Demande WhatsApp ou rappel | Lead | SubmitForm |
| Clic WhatsApp ou téléphone | Contact | Contact |

L'identifiant TikTok se saisit dans **Admin › Réglages**. L'événement de conversion à optimiser dans les publicités est **CompleteRegistration**.

## 2. Volume de données estimé

Hypothèses :
- une photo fait environ 120 Ko, après réduction automatique à 900 px ;
- un étudiant suit environ 100 séances par an ;
- un étudiant fait 3 versements.

| Étudiants | Base de données | Photos | Total avec marge × 2 |
|---|---|---|---|
| 500 | ≈ 5 Mo | ≈ 60 Mo | **≈ 150 Mo** |
| 1 000 | ≈ 10 Mo | ≈ 120 Mo | **≈ 300 Mo** |
| 5 000 | ≈ 50 Mo | ≈ 600 Mo | **≈ 1,5 Go** |

Les vidéos du site (dossier `assets/img/video/`) pèsent plus lourd que toute la base. Ce sont elles qui comptent pour l'espace disque.

## 3. Hébergement recommandé

| Taille | Recommandation | Coût indicatif |
|---|---|---|
| **Jusqu'à 1 000 étudiants** (aujourd'hui) | L'offre mutualisée Namecheap actuelle (Stellar) avec Cloudflare. SQLite supporte largement quelques personnes qui travaillent dans l'admin en même temps. | déjà payé |
| **1 000 à 5 000 étudiants**, 2 à 5 personnes dans l'admin | Offre mutualisée supérieure (Stellar Plus ou Business, disque SSD illimité ou 50 Go, sauvegardes automatiques). Le code ne change pas. | ≈ 5 à 10 $/mois |
| **Plus de 5 000 étudiants**, plusieurs centres, ou beaucoup d'utilisateurs simultanés | Un serveur VPS (2 vCPU, 4 Go de RAM, 80 Go SSD) : Namecheap VPS Pulsar, Hetzner CX22 ou OVH VPS. Base MySQL ou MariaDB, photos sur un stockage objet (Cloudflare R2 ou S3). | ≈ 6 à 15 $/mois |

### Comment faire grandir la plateforme

1. **Sauvegardes, dès maintenant.** Copier chaque jour le dossier `~/gysma-data/` (tâche cron dans cPanel), et en garder un double hors du serveur (Google Drive). La copie Google Sheets sert aussi de sauvegarde lisible.
2. **Plus d'un utilisateur admin.** Ajouter des comptes nominatifs avec des rôles (direction, secrétariat, formateur qui fait l'appel). La table et le contrôle d'accès s'ajoutent dans `api/admin.php`.
3. **Passage à MySQL.** Toutes les requêtes passent par PDO : il suffit de changer la connexion dans `api/lib.php` et d'adapter quelques fonctions de dates. Les données se transfèrent par un export SQLite vers MySQL (outil `sqlite3 .dump` ou pgloader).
4. **Photos hors serveur.** Remplacer `save_photo()` par un envoi vers Cloudflare R2. Les liens restent privés grâce aux URL signées.
5. **Espace étudiant connecté.** Chaque étudiant consulte son planning, ses présences, ce qu'il a payé et son certificat. Cela se connecte aux mêmes modules et nécessite un code de connexion par SMS ou WhatsApp.

## 4. Sécurité et données personnelles (loi 09-08)

- La base et les photos sont hors du dossier public. Les photos ne s'affichent qu'à l'admin connecté.
- Le formulaire public demande l'accord explicite de la personne.
- Il est recommandé de déclarer le traitement à la CNDP, la Commission nationale de contrôle de la protection des données à caractère personnel.
- Le lien Google Sheets contient un jeton secret. Ne partagez le tableur qu'avec l'équipe.
