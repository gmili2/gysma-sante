/* =====================================================================
   Gysma Santé : configuration et catalogue.  MODIFIER ICI.
   Les dates des sessions sont dans assets/js/sessions.js.
   Sur le site en ligne, le contenu vient de l'espace admin (contenu/site.js → window.SITE) :
   les valeurs ci-dessous ne servent que si ce fichier est absent.
   ===================================================================== */
const _SITE = window.SITE || {};
const _SET = _SITE.settings || {};

// Numéro qui reçoit toutes les demandes WhatsApp (format international, sans + ni espaces)
const WHATSAPP = _SET.whatsapp || "212635418538";
const PHONES = _SET.phones || ["+212 6 35 41 85 38", "+212 6 49 86 60 50", "+212 6 63 06 32 76"];
const EMAIL = _SET.email || "gysmaacademy@gmail.com";
const SITE_URL = "https://gysma-sante.mygympro.club";   // adresse du site (SEO)

// Offre « Membre fondateur » : fin du compte à rebours (AAAA-MM-JJTHH:MM, heure du Maroc)
const FOUNDER_DEADLINE = _SET.founderDeadline || "2027-01-31T23:59";
const FOUNDER_SEATS = _SET.founderSeats || 100;

// Chiffre clé « stagiaires formés » : À REMPLACER par votre chiffre réel avant la mise en ligne
const STAGIAIRES_FORMES = _SET.stagiaires || 1500;

const ETABLISSEMENTS = {
  ibnsina: { nom:"Institut Ibn Sina",      logo:"assets/img/logo-ibn-sina.jpg", dark:false, desc:"Hijama, chiropraxie et acupuncture" },
  gysma:   { nom:"Gysma Santé",            logo:"assets/img/logo-gysma.jpg",    dark:true,  desc:"Centre de formation privé" },
  larmen:  { nom:"École de Santé Larmen",  logo:"assets/img/logo-larmen.jpg",   dark:false, desc:"Métiers paramédicaux, depuis 2022" }
};

const VILLES = _SET.villes || ["Casablanca", "Rabat", "Marrakech", "Fès"];

/* Vidéos Facebook affichées sur l'accueil et la page Ressources.
   url : lien de la vidéo. Avec un lien complet (https://www.facebook.com/reel/123… ou …/videos/123…),
   la vidéo se lit directement dans le site ; avec un lien de partage (facebook.com/share/…),
   la carte ouvre la vidéo sur Facebook. */
// Vidéos : "src" = fichier hébergé sur le site (assets/media/videos), "url" = lien Facebook.
// Pour en ajouter une : copier une ligne, changer le titre et le fichier.
const VIDEOS = _SITE.videos || [
  { titre:"Le marché du travail veut de la vraie pratique", etab:"larmen", src:"assets/media/videos/video-1.mp4", poster:"assets/media/videos/video-1.jpg", duree:"1:14" },
  { titre:"La pratique encadrée, geste par geste", etab:"larmen", src:"assets/media/videos/video-4.mp4", poster:"assets/media/videos/video-4.jpg", duree:"0:52" },
  { titre:"Témoignage d’une stagiaire", etab:"larmen", src:"assets/media/videos/video-5.mp4", poster:"assets/media/videos/video-5.jpg", duree:"0:54" },
  { titre:"Découvrez l’École de Santé Larmen", etab:"larmen", src:"assets/media/videos/video-3.mp4", poster:"assets/media/videos/video-3.jpg", duree:"1:07" },
  { titre:"Une question ? On vous répond", etab:"larmen", src:"assets/media/videos/video-2.mp4", poster:"assets/media/videos/video-2.jpg", duree:"0:29" },
  { titre:"Une ambiance de promo qu’on n’oublie pas", etab:"larmen", url:"https://www.facebook.com/share/r/1JYw24iPFY/" },
  { titre:"La vie à l’École de Santé Larmen", etab:"larmen", url:"https://www.facebook.com/share/r/1P4dcY7ok7/" }
];

// Avis de stagiaires : messages vocaux (assets/media/avis). "nom" et "formation" sont facultatifs.
const AVIS_AUDIO = _SITE.avis || [
  { src:"assets/media/avis/avis-01.m4a", duree:"0:43" },
  { src:"assets/media/avis/avis-02.m4a", duree:"3:45" },
  { src:"assets/media/avis/avis-03.m4a", duree:"1:23" },
  { src:"assets/media/avis/avis-04.m4a", duree:"0:47" },
  { src:"assets/media/avis/avis-05.m4a", duree:"1:10" },
  { src:"assets/media/avis/avis-06.m4a", duree:"0:38" },
  { src:"assets/media/avis/avis-07.m4a", duree:"0:25" },
  { src:"assets/media/avis/avis-08.m4a", duree:"1:04" },
  { src:"assets/media/avis/avis-09.m4a", duree:"0:55" },
  { src:"assets/media/avis/avis-10.m4a", duree:"1:31" },
  { src:"assets/media/avis/avis-11.m4a", duree:"0:21" },
  { src:"assets/media/avis/avis-12.m4a", duree:"1:00" },
  { src:"assets/media/avis/avis-13.m4a", duree:"1:51" },
  { src:"assets/media/avis/avis-14.m4a", duree:"0:59" }
];

// Localisation du centre (Google Maps)
const CENTRE = _SET.centre || {
  nom: "École Gysma Larmen Santé",
  maps: "https://share.google/cLFO1fifKYMoQ3b2J",
  embed: "https://www.google.com/maps?q=Ecole+Gysma+Larmen+Sante&output=embed"
};

// Types de session (= les quatre parcours)
const TYPES = {
  certification: { nom:"Certification",           court:"Certification", parcours:"Se former" },
  atelier:       { nom:"Atelier pratique",        court:"Atelier",       parcours:"Pratiquer" },
  masterclass:   { nom:"Masterclass",             court:"Masterclass",   parcours:"Se perfectionner" },
  stage:         { nom:"Stage en cabinet",        court:"Stage",         parcours:"Apprendre en cabinet" }
};

// Catalogue : 3 catégories, 75 formations (les compteurs se mettent à jour seuls)
const CATALOGUE = _SITE.catalogue || [
  { id:"esthetique", title:"Médico-esthétique", note:"Techniques esthétiques avancées", items:[
    "HIFU vaginal","Full face filler","Aculifting","Madérothérapie","Yesothérapia","Microneedling",
    "PRP : plasma riche en plaquettes","PRF : plasma riche en fibrine","Dermapen","Détatouage","Mésothérapie",
    "Soin Hydrafacial","Botox et filler","Skin booster","Cavitation, radiofréquence, cryolipolyse"]},
  { id:"medecin", title:"Pour médecins", note:"Actes et compétences cliniques", items:[
    "Infiltration échoguidée articulaire","Phlébotomie","Écho-Doppler","Soins infirmiers","Injection et prélèvement",
    "Plâtre et bandage","Suture","Diabétologie","Hormonologie gynécologique","Pose de stérilet","Interprétation ECG",
    "Soins d’urgence en cabinet","QHSE","Technicien de laboratoire","Échographie thyroïdienne","Échographie générale",
    "Échographie pédiatrique","Échographie obstétricale","Circoncision","Secrétariat médical"]},
  { id:"tous", title:"Pour tous", note:"Ouvertes à tous les profils", items:[
    "Nutrition thérapeutique","Nutrition sportive","Drainage lymphatique et acupuncture","Apithérapie (venin d’abeille)",
    "Parapharmacie","Iridologie","Reiki","Lithothérapie","EFT","Hypnothérapie","Psychologie","Ozonothérapie",
    "Thérapie provocatrice","Chiropratique","Phytothérapie","Cupping thérapie (hijama)","Hijama sportive",
    "Kinésithérapie (3 ans)","Aide kinésithérapeute","Cosmétologie","Aide sage-femme","Délégué médical",
    "Délégué pharmaceutique","Aide-soignant","Vendeur en pharmacie","Aide opticien","Blanchiment dentaire",
    "Hollywood smile","Naturopathie","Sujok","Massage sportif","Strapping","Dry needling","Chromothérapie",
    "Ostéopathie","Plantes médicinales","Aromathérapie","Aromachologie","Secourisme","Sophrologie"]}
];

// Formations de niveau « avancé » (toutes les autres sont « débutant »)
const AVANCE = _SITE.avance || [
  "HIFU vaginal","Full face filler","Botox et filler","Skin booster","PRP : plasma riche en plaquettes",
  "PRF : plasma riche en fibrine","Détatouage","Mésothérapie","Infiltration échoguidée articulaire","Écho-Doppler",
  "Échographie thyroïdienne","Échographie pédiatrique","Échographie obstétricale","Circoncision","Pose de stérilet",
  "Hormonologie gynécologique","Ostéopathie","Dry needling","Chiropratique","Hollywood smile"
];

// Établissement qui porte la formation (par défaut : Gysma Santé)
const ETAB_PAR_FORMATION = _SITE.etabPar || {
  "Cupping thérapie (hijama)":"ibnsina", "Hijama sportive":"ibnsina", "Chiropratique":"ibnsina",
  "Drainage lymphatique et acupuncture":"ibnsina", "Dry needling":"ibnsina", "Sujok":"ibnsina",
  "Kinésithérapie (3 ans)":"larmen", "Aide kinésithérapeute":"larmen", "Aide-soignant":"larmen",
  "Aide sage-femme":"larmen", "Délégué médical":"larmen", "Délégué pharmaceutique":"larmen",
  "Vendeur en pharmacie":"larmen", "Aide opticien":"larmen", "Parapharmacie":"larmen", "Secourisme":"larmen",
  "Soins infirmiers":"larmen", "Technicien de laboratoire":"larmen", "Secrétariat médical":"larmen"
};

/* Contenu par défaut des pages détail, par catégorie. {nom} et {etab} sont remplacés automatiquement.
   Pour personnaliser une formation, ajoutez-la dans FICHES plus bas : chaque champ présent remplace le modèle. */
const MODELES = {
  esthetique: {
    description:"La formation {nom} vous apprend à réaliser la technique en toute sécurité, de l’indication au suivi du patient, avec une large place à la pratique encadrée sur modèles.",
    programme:["Rappels d’anatomie et de physiologie de la zone traitée","Indications, contre-indications et consentement du patient","Matériel, produits et règles d’hygiène","Protocole pas à pas : démonstration par le formateur","Pratique encadrée sur modèles","Suivi post-soin, effets indésirables et gestion des complications","Évaluation finale"],
    prerequis:"Professionnels de l’esthétique et de la santé. Les actes injectables sont réservés aux professionnels habilités par la réglementation marocaine : un conseiller vérifie votre profil à l’inscription.",
    certificat:"Certificat de formation {nom}, délivré par {etab} à l’issue de l’évaluation finale."
  },
  medecin: {
    description:"La formation {nom} s’adresse aux praticiens qui veulent maîtriser un geste ou un examen et l’intégrer rapidement à leur exercice, avec des cas concrets et une pratique supervisée.",
    programme:["Rappels anatomiques et physiopathologiques","Indications, contre-indications et cadre médico-légal","Matériel et préparation","Démonstration du geste ou de l’examen","Pratique supervisée (modèles et cas cliniques)","Interprétation, compte rendu et conduite à tenir","Évaluation finale"],
    prerequis:"Médecins, internes et professionnels de santé selon le module. Un conseiller confirme l’accès selon votre profil.",
    certificat:"Certificat de formation {nom}, délivré par {etab}."
  },
  tous: {
    description:"La formation {nom} vous donne les bases théoriques et pratiques pour exercer ou compléter votre activité, avec des formateurs du terrain et des mises en situation.",
    programme:["Bases théoriques et vocabulaire professionnel","Principes, indications et limites de la pratique","Techniques et outils","Démonstrations par le formateur","Pratique encadrée et mises en situation","Éthique, cadre d’exercice et installation","Évaluation finale"],
    prerequis:"Ouverte à tous les profils, sans diplôme médical requis. Un niveau baccalauréat est conseillé pour les cursus longs.",
    certificat:"Certificat de formation {nom}, délivré par {etab}."
  }
};

// Fiches personnalisées (facultatif). Champs possibles : description, duree, programme, prerequis, certificat, faq
const FICHES = _SITE.fiches || {
  "Botox et filler": {
    description:"Toxine botulique et acide hyaluronique : la formation couvre l’anatomie du visage, le choix des produits, les points d’injection et la prise en charge des complications, avec injections encadrées sur modèles.",
    duree:"2 jours",
    programme:["Anatomie faciale : muscles, vaisseaux, zones à risque","Toxine botulique : rides du front, glabelle, pattes d’oie","Acide hyaluronique : lèvres, sillons, pommettes","Choix des produits, dilutions et dosages","Injections encadrées sur modèles","Complications : prévention, reconnaissance, prise en charge","Photographies, consentement et suivi du patient"],
    prerequis:"Réservée aux médecins et aux professionnels de santé habilités à pratiquer des injections.",
    faq:[["La pratique se fait-elle sur de vrais patients ?","La pratique se fait sur modèles, en petits groupes et sous la supervision du formateur. Un conseiller vous précise l’organisation de chaque session."]]
  },
  "PRP : plasma riche en plaquettes": {
    description:"Du prélèvement à l’injection : préparation du plasma riche en plaquettes, protocoles visage et cuir chevelu, hygiène et traçabilité.",
    duree:"1 jour",
    programme:["Principes biologiques du PRP","Prélèvement sanguin et centrifugation","Protocoles visage, cou, décolleté","Protocole cuir chevelu (chute de cheveux)","Pratique encadrée sur modèles","Hygiène, traçabilité et suivi"]
  },
  "Échographie générale": {
    description:"Une formation complète pour réaliser les examens échographiques courants au cabinet : réglages de l’appareil, coupes de référence, compte rendu.",
    duree:"5 jours",
    programme:["Physique des ultrasons et réglages de l’appareil","Échographie abdominale : foie, vésicule, reins, rate","Échographie pelvienne","Parties molles et thyroïde : notions","Pratique sur volontaires, en petits groupes","Rédaction du compte rendu"],
    prerequis:"Médecins et internes en médecine."
  },
  "Kinésithérapie (3 ans)": {
    description:"Cursus long de trois ans pour devenir kinésithérapeute : sciences fondamentales, techniques de rééducation et stages cliniques, à l’École de Santé Larmen.",
    duree:"3 ans (6 semestres), stages compris",
    programme:["Anatomie, physiologie et biomécanique","Pathologies et sémiologie","Massothérapie et techniques manuelles","Rééducation orthopédique, neurologique et respiratoire","Électrothérapie et physiothérapie","Stages cliniques en centres partenaires","Projet de fin d’études"],
    prerequis:"Baccalauréat. Admission sur dossier et entretien.",
    certificat:"Diplôme de l’École de Santé Larmen. L’exercice de la profession reste soumis à la réglementation marocaine en vigueur : un conseiller vous explique les conditions.",
    faq:[["Comment se règlent les frais du cursus ?","Les modalités de paiement du cursus (frais d’inscription, échéances) vous sont présentées par un conseiller à l’inscription."]]
  },
  "Cupping thérapie (hijama)": {
    description:"Hijama sèche et humide : indications, protocoles et règles d’hygiène strictes, enseignés par l’Institut Ibn Sina.",
    duree:"2 jours",
    programme:["Histoire et principes de la hijama","Indications et contre-indications","Hygiène, matériel à usage unique et gestion des déchets","Hijama sèche et hijama humide : protocoles","Points principaux et zones de pose","Pratique encadrée","Accueil du patient et suivi"]
  },
  "Aide-soignant": {
    description:"Une formation qualifiante pour accompagner les patients au quotidien : hygiène, confort, mobilisation, surveillance et travail en équipe soignante.",
    duree:"10 mois, stage compris",
    programme:["Hygiène hospitalière","Soins d’hygiène et de confort","Mobilisation et prévention des escarres","Surveillance des paramètres vitaux","Gestes d’urgence","Communication avec le patient et la famille","Stage pratique en établissement de santé"]
  },
  "Secrétariat médical": {
    description:"Accueil des patients, gestion des rendez-vous, dossiers médicaux et facturation : tout pour tenir le secrétariat d’un cabinet ou d’une clinique.",
    programme:["Terminologie médicale","Accueil physique et téléphonique","Gestion des agendas et des rendez-vous","Dossier patient et confidentialité","Facturation, mutuelles et AMO","Outils bureautiques et logiciels de cabinet"],
    prerequis:"Ouverte à tous, niveau baccalauréat conseillé."
  },
  "QHSE": {
    description:"Qualité, hygiène, sécurité et environnement appliqués aux établissements de santé.",
    programme:["Normes et démarche qualité","Hygiène et prévention des infections","Santé et sécurité au travail","Gestion des déchets de soins","Audit interne et indicateurs","Plan d’action et amélioration continue"],
    prerequis:"Professionnels de santé, techniciens et cadres d’établissement."
  },
  "Technicien de laboratoire": {
    description:"Prélèvements, analyses courantes et règles de sécurité au laboratoire.",
    programme:["Organisation d’un laboratoire d’analyses","Prélèvements et pré-analytique","Hématologie et biochimie de base","Microbiologie : notions","Sécurité, qualité et traçabilité","Stage pratique"],
    prerequis:"Baccalauréat scientifique conseillé."
  },
  "Soins infirmiers": {
    description:"Les soins techniques de base, réalisés dans les règles de l’art : injections, pansements, perfusions et surveillance.",
    programme:["Hygiène et asepsie","Injections et perfusions","Pansements simples et complexes","Surveillance des paramètres vitaux","Administration des médicaments","Pratique encadrée"]
  }
};

// Questions fréquentes ajoutées à toutes les pages détail
const FAQ_FORMATION = [
  ["Combien coûte cette formation ?","Le tarif dépend de la session (ville, durée, format) : il est indiqué dans les prochaines sessions ci-dessus. Pour une session sur demande, un conseiller vous envoie le tarif sur WhatsApp."],
  ["Comment réserver ma place ?","Touchez « Réserver ma place » sur la session de votre choix : un message déjà rédigé part sur notre WhatsApp, et un conseiller vous confirme la place et les modalités."],
  ["Puis-je payer en plusieurs fois ?","Des facilités de paiement sont possibles selon la formation, notamment pour les cursus longs. Demandez-les à votre conseiller."]
];

// Articles de la page Actualités (gérés dans l'admin ; sinon, ceux écrits dans actualites.html)
const ARTICLES = _SITE.articles || null;
