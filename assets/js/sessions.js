/* =====================================================================
   CALENDRIER DES SESSIONS : une ligne = une session.  MODIFIER ICI.
   ---------------------------------------------------------------------
   formation : nom EXACT d'une formation du catalogue (assets/js/data.js)
   date      : premier jour, "AAAA-MM-JJ"        fin   : dernier jour (facultatif)
   type      : "certification" | "atelier" | "masterclass" | "stage"
   ville     : Casablanca, Rabat, Marrakech, Fès…
   etab      : "gysma" | "ibnsina" | "larmen"
   prix      : en DH                              prixNote : ex. "/ mois" (facultatif)
   places    : places restantes (0 = complet)
   limite    : date limite d'inscription (facultatif, sinon 5 jours avant la date)
   titre     : titre affiché à la place du nom de la formation (facultatif)
   Les sessions passées disparaissent toutes seules du site.
   Sessions de démonstration : remplacez-les par vos vraies dates.
   ===================================================================== */
const SESSIONS = (window.SITE && window.SITE.sessions) || [
  // Décembre 2026
  { formation:"Botox et filler", date:"2026-12-12", fin:"2026-12-13", type:"atelier", ville:"Casablanca", etab:"gysma", prix:5500, places:3 },
  { formation:"Cupping thérapie (hijama)", date:"2026-12-12", fin:"2026-12-13", type:"atelier", ville:"Fès", etab:"ibnsina", prix:1500, places:6 },
  { formation:"PRP : plasma riche en plaquettes", date:"2026-12-14", type:"atelier", ville:"Rabat", etab:"gysma", prix:2500, places:5 },
  { formation:"Échographie générale", date:"2026-12-14", fin:"2026-12-18", type:"certification", ville:"Casablanca", etab:"gysma", prix:6000, places:4 },
  { formation:"Suture", date:"2026-12-16", type:"atelier", ville:"Casablanca", etab:"gysma", prix:1500, places:8 },
  { formation:"Microneedling", date:"2026-12-17", type:"atelier", ville:"Marrakech", etab:"gysma", prix:1800, places:7 },
  { formation:"Secourisme", date:"2026-12-19", type:"atelier", ville:"Rabat", etab:"larmen", prix:800, places:12 },
  { formation:"Botox et filler", titre:"Masterclass : complications des injections", date:"2026-12-20", type:"masterclass", ville:"Casablanca", etab:"gysma", prix:2000, places:10 },
  { formation:"Massage sportif", date:"2026-12-20", fin:"2026-12-21", type:"atelier", ville:"Marrakech", etab:"gysma", prix:1500, places:9 },
  { formation:"Échographie générale", titre:"Stage individuel en cabinet d’échographie", date:"2026-12-21", fin:"2026-12-23", type:"stage", ville:"Casablanca", etab:"gysma", prix:4500, places:1 },
  { formation:"Dry needling", date:"2026-12-26", fin:"2026-12-27", type:"atelier", ville:"Fès", etab:"ibnsina", prix:2500, places:2 },
  { formation:"Interprétation ECG", date:"2026-12-27", type:"atelier", ville:"Rabat", etab:"gysma", prix:1800, places:10 },

  // Janvier 2027
  { formation:"Full face filler", date:"2027-01-09", fin:"2027-01-10", type:"atelier", ville:"Marrakech", etab:"gysma", prix:6500, places:5 },
  { formation:"Hijama sportive", date:"2027-01-09", type:"atelier", ville:"Casablanca", etab:"ibnsina", prix:1800, places:8 },
  { formation:"Skin booster", date:"2027-01-11", type:"atelier", ville:"Casablanca", etab:"gysma", prix:2500, places:6 },
  { formation:"Mésothérapie", date:"2027-01-14", type:"atelier", ville:"Rabat", etab:"gysma", prix:2200, places:8 },
  { formation:"Nutrition thérapeutique", date:"2027-01-16", fin:"2027-01-17", type:"atelier", ville:"Fès", etab:"gysma", prix:2500, places:10 },
  { formation:"Échographie obstétricale", date:"2027-01-18", fin:"2027-01-22", type:"certification", ville:"Rabat", etab:"gysma", prix:5500, places:6 },
  { formation:"Aide-soignant", titre:"Rentrée de janvier : Aide-soignant", date:"2027-01-18", type:"certification", ville:"Casablanca", etab:"larmen", prix:1200, prixNote:"/ mois", places:15, limite:"2027-01-10" },
  { formation:"Chiropratique", date:"2027-01-23", fin:"2027-01-25", type:"atelier", ville:"Fès", etab:"ibnsina", prix:3500, places:7 },
  { formation:"Infiltration échoguidée articulaire", titre:"Journée spéciale : échographie de l’épaule", date:"2027-01-24", type:"masterclass", ville:"Casablanca", etab:"gysma", prix:2500, places:12 },
  { formation:"Soin Hydrafacial", date:"2027-01-25", type:"atelier", ville:"Rabat", etab:"gysma", prix:1500, places:6 },
  { formation:"Délégué médical", titre:"Rentrée de janvier : Délégué médical", date:"2027-01-25", type:"certification", ville:"Rabat", etab:"larmen", prix:3000, places:14 },
  { formation:"Botox et filler", titre:"Stage en cabinet de médecine esthétique", date:"2027-01-26", fin:"2027-01-28", type:"stage", ville:"Marrakech", etab:"gysma", prix:5000, places:1 },
  { formation:"Pose de stérilet", date:"2027-01-30", type:"atelier", ville:"Casablanca", etab:"gysma", prix:2500, places:6 },

  // Février 2027
  { formation:"Kinésithérapie (3 ans)", titre:"Rentrée de février : Kinésithérapie (3 ans)", date:"2027-02-01", type:"certification", ville:"Casablanca", etab:"larmen", prix:2500, prixNote:"/ mois", places:20, limite:"2027-01-20" },
  { formation:"Aide kinésithérapeute", titre:"Rentrée de février : Aide kinésithérapeute", date:"2027-02-01", type:"certification", ville:"Fès", etab:"larmen", prix:1000, prixNote:"/ mois", places:15, limite:"2027-01-25" },
  { formation:"PRF : plasma riche en fibrine", date:"2027-02-06", type:"atelier", ville:"Casablanca", etab:"gysma", prix:2800, places:6 },
  { formation:"Drainage lymphatique et acupuncture", date:"2027-02-06", fin:"2027-02-07", type:"atelier", ville:"Marrakech", etab:"ibnsina", prix:2500, places:8 },
  { formation:"Écho-Doppler", date:"2027-02-08", fin:"2027-02-12", type:"certification", ville:"Casablanca", etab:"gysma", prix:6500, places:5 },
  { formation:"Hypnothérapie", date:"2027-02-13", fin:"2027-02-14", type:"atelier", ville:"Rabat", etab:"gysma", prix:3500, places:10 },
  { formation:"Botox et filler", date:"2027-02-13", fin:"2027-02-14", type:"atelier", ville:"Fès", etab:"gysma", prix:5500, places:8 },
  { formation:"Cosmétologie", date:"2027-02-15", fin:"2027-02-19", type:"certification", ville:"Marrakech", etab:"gysma", prix:3000, places:12 },
  { formation:"Skin booster", titre:"Masterclass : protocoles combinés anti-âge", date:"2027-02-20", type:"masterclass", ville:"Marrakech", etab:"gysma", prix:2200, places:15 },
  { formation:"Strapping", date:"2027-02-21", type:"atelier", ville:"Casablanca", etab:"gysma", prix:1200, places:10 },
  { formation:"Cupping thérapie (hijama)", titre:"Stage individuel : hijama en cabinet", date:"2027-02-22", fin:"2027-02-24", type:"stage", ville:"Fès", etab:"ibnsina", prix:3000, places:1 },
  { formation:"Échographie thyroïdienne", date:"2027-02-27", type:"atelier", ville:"Rabat", etab:"gysma", prix:3500, places:6 },

  // Mars 2027
  { formation:"Cavitation, radiofréquence, cryolipolyse", date:"2027-03-06", fin:"2027-03-07", type:"atelier", ville:"Casablanca", etab:"gysma", prix:2800, places:8 },
  { formation:"Ostéopathie", titre:"Masterclass : ostéopathie viscérale", date:"2027-03-13", type:"masterclass", ville:"Rabat", etab:"gysma", prix:4000, places:12 },
  { formation:"Secourisme", date:"2027-03-13", type:"atelier", ville:"Marrakech", etab:"larmen", prix:800, places:14 },
  { formation:"Échographie générale", date:"2027-03-15", fin:"2027-03-19", type:"certification", ville:"Marrakech", etab:"gysma", prix:6000, places:8 },
  { formation:"Cupping thérapie (hijama)", date:"2027-03-20", fin:"2027-03-21", type:"atelier", ville:"Casablanca", etab:"ibnsina", prix:1500, places:10 },
  { formation:"Détatouage", date:"2027-03-22", type:"atelier", ville:"Rabat", etab:"gysma", prix:3000, places:6 },
  { formation:"Naturopathie", date:"2027-03-27", fin:"2027-03-28", type:"atelier", ville:"Fès", etab:"gysma", prix:3000, places:10 },
  { formation:"Blanchiment dentaire", date:"2027-03-27", type:"atelier", ville:"Casablanca", etab:"gysma", prix:1800, places:8 },
  { formation:"Diabétologie", titre:"Journée spéciale : le diabète en médecine générale", date:"2027-03-27", type:"masterclass", ville:"Fès", etab:"gysma", prix:1500, places:20 },
  { formation:"Infiltration échoguidée articulaire", date:"2027-03-29", fin:"2027-03-30", type:"atelier", ville:"Casablanca", etab:"gysma", prix:4500, places:5 }
];
