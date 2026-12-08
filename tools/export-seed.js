// Exporte le contenu actuel (data.js, sessions.js, actualites.html) vers api/seed.json :
// c'est le contenu de départ de la base de l'admin. Usage : node tools/export-seed.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
const ctx = { window: {} }; vm.createContext(ctx);
const code = fs.readFileSync(root + "/assets/js/data.js", "utf8") + "\n" + fs.readFileSync(root + "/assets/js/sessions.js", "utf8") +
  "\n;this.out = {WHATSAPP,PHONES,EMAIL,FOUNDER_DEADLINE,FOUNDER_SEATS,STAGIAIRES_FORMES,CENTRE,VIDEOS,AVIS_AUDIO,CATALOGUE,AVANCE,ETAB_PAR_FORMATION,FICHES,SESSIONS,VILLES};";
vm.runInContext(code, ctx);
const o = ctx.out;
const formations = [];
o.CATALOGUE.forEach(g => g.items.forEach(nom => formations.push(Object.assign(
  { nom, cat: g.id, niveau: o.AVANCE.includes(nom) ? "avance" : "debutant", etab: o.ETAB_PAR_FORMATION[nom] || "gysma" },
  JSON.parse(JSON.stringify(o.FICHES[nom] || {}))))));
// Articles : lus dans actualites.html
const html = fs.readFileSync(root + "/actualites.html", "utf8");
const strip = s => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const articles = [...html.matchAll(/<article class="news-card" id="([^"]+)" data-tag="([^"]+)"[\s\S]*?<time datetime="([^"]+)">[\s\S]*?<h2>([\s\S]*?)<\/h2>\s*<p class="chapo">([\s\S]*?)<\/p>[\s\S]*?<div class="news-body">([\s\S]*?)<\/div><\/details>/g)].map(m => {
  const a = { id: m[1], tag: m[2], date: m[3], titre: strip(m[4]), chapo: strip(m[5]), corps: "", note: "", lien: "", lienTexte: "" };
  const paras = [...m[6].matchAll(/<p( class="note")?>([\s\S]*?)<\/p>/g)];
  const body = [];
  paras.forEach(p => {
    const l = p[2].match(/<a class="link-arrow" href="([^"]+)">([\s\S]*?)<svg/);
    if (l) { a.lien = l[1]; a.lienTexte = strip(l[2]); }
    else if (p[1]) a.note = strip(p[2]);
    else body.push(strip(p[2]));
  });
  a.corps = body.join("\n\n");
  return a;
});
const seed = {
  settings: { whatsapp: o.WHATSAPP, phones: o.PHONES, email: o.EMAIL, founderDeadline: o.FOUNDER_DEADLINE, founderSeats: o.FOUNDER_SEATS,
    stagiaires: o.STAGIAIRES_FORMES, villes: o.VILLES, centre: o.CENTRE,
    categories: o.CATALOGUE.map(g => ({ id: g.id, title: g.title, note: g.note })) },
  formations, sessions: o.SESSIONS, videos: o.VIDEOS, avis: o.AVIS_AUDIO, articles
};
fs.writeFileSync(root + "/api/seed.json", JSON.stringify(seed, null, 1));
console.log("formations", formations.length, "fiches", formations.filter(f => f.description || f.programme).length,
  "sessions", seed.sessions.length, "videos", seed.videos.length, "avis", seed.avis.length, "articles", articles.length);
console.log(JSON.stringify(articles[2], null, 1));
