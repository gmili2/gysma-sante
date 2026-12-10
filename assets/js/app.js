/* Gysma Santé : logique du site (toutes les pages).
   Les contenus se modifient dans data.js (configuration, catalogue) et sessions.js (calendrier). */
(() => {
"use strict";

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PAGE = document.body.dataset.page || "";
const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slugify = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => n + " " + (n > 1 ? many : one);
const NB = " ";
const waLink = msg => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
const DEFAULT_MSG = "Bonjour Gysma Santé, je souhaite avoir des informations sur vos formations.";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("gs_" + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("gs_" + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  del(k) { try { localStorage.removeItem("gs_" + k); } catch { /* */ } }
};

const ICON = {
  wa: '<svg class="wa-ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>',
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0119 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  heart: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>',
  bell: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  cal: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};

/* ---------- Dates ---------- */
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const MOIS_C = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
const JOURS = ["dim.","lun.","mar.","mer.","jeu.","ven.","sam."];
const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const TODAY = sod(new Date());
const daysUntil = d => Math.round((sod(d) - TODAY) / 864e5);
const mKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
const mLabel = k => { const [y, m] = k.split("-").map(Number); return cap(MOIS[m - 1]) + " " + y; };
const fmtDay = d => JOURS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()];
const fmtShort = d => d.getDate() + " " + MOIS_C[d.getMonth()];
function fmtRange(s) {
  if (+s.d === +s.f) return fmtDay(s.d) + " " + s.d.getFullYear();
  if (s.d.getMonth() === s.f.getMonth()) return "du " + s.d.getDate() + " au " + s.f.getDate() + " " + MOIS[s.f.getMonth()] + " " + s.f.getFullYear();
  return "du " + s.d.getDate() + " " + MOIS[s.d.getMonth()] + " au " + s.f.getDate() + " " + MOIS[s.f.getMonth()] + " " + s.f.getFullYear();
}
const fmtPrice = s => s.prix.toLocaleString("fr-FR").replace(/\s/g, NB) + NB + "DH" + (s.prixNote ? NB + s.prixNote : "");
function sessionLength(s) {
  const n = Math.round((s.f - s.d) / 864e5) + 1;
  if (n > 1) return n + " jours";
  return s.type === "certification" ? "Rentrée" : "1 jour";
}

/* ---------- Données : formations et sessions ---------- */
const FORMATIONS = [], BY_NAME = new Map(), BY_SLUG = new Map();
CATALOGUE.forEach(g => g.items.forEach(name => {
  const f = { name, slug: slugify(name), cat: g.id, catTitle: g.title,
    level: AVANCE.includes(name) ? "avance" : "debutant", etab: ETAB_PAR_FORMATION[name] || "gysma" };
  FORMATIONS.push(f); BY_NAME.set(name, f); BY_SLUG.set(f.slug, f);
}));
const LEVELS = { debutant: "Débutant", avance: "Avancé" };
const ficheURL = f => "formation.html?f=" + f.slug;
const insURL = (f, s) => "inscription.html?f=" + f.slug + (s ? "&s=" + s.id : "");

const ALL = SESSIONS.map(s => {
  const fm = BY_NAME.get(s.formation);
  if (!fm) { console.warn("Session ignorée : formation inconnue dans le catalogue →", s.formation); return null; }
  const d = parseD(s.date), f = s.fin ? parseD(s.fin) : d;
  return Object.assign({}, s, { fm, d, f, etab: s.etab || fm.etab, titre: s.titre || s.formation, month: mKey(d),
    lim: s.limite ? parseD(s.limite) : new Date(d.getFullYear(), d.getMonth(), d.getDate() - 5),
    id: slugify(s.date + " " + s.ville + " " + (s.titre || s.formation)) });
}).filter(Boolean);
const UPCOMING = ALL.filter(s => s.f >= TODAY).sort((a, b) => a.d - b.d || a.titre.localeCompare(b.titre, "fr"));
const BY_ID = new Map(ALL.map(s => [s.id, s]));
const sessionsOf = f => UPCOMING.filter(s => s.fm === f);
const monthsOf = list => [...new Set(list.map(s => s.month))].sort();

/* ---------- Membre, favoris, rappels, historique ---------- */
const getMember = () => store.get("member", null);
const favs = new Set(store.get("fav", []));
const rems = new Set(store.get("rem", []));

function intro() {
  const m = getMember();
  if (!m) return "";
  const info = [m.profil + (m.specialite ? " – " + m.specialite : ""), m.ville, m.tel].filter(Boolean).join(", ");
  return "Je m’appelle " + m.nom + (info ? " (" + info + ")" : "") + ".\n";
}
function sessionMsg(s, wait) {
  return "Bonjour Gysma Santé,\n" + intro() +
    (wait ? "La session suivante est complète, je souhaite être inscrit(e) sur la liste d’attente :\n"
          : "Je souhaite réserver ma place pour la session suivante :\n") +
    "• Formation : " + s.titre + (s.titre !== s.formation ? " (" + s.formation + ")" : "") +
    "\n• Date : " + fmtRange(s) + "\n• Ville : " + s.ville +
    "\n• Établissement : " + ETABLISSEMENTS[s.etab].nom + "\n• Tarif affiché : " + fmtPrice(s) +
    "\n\nPouvez-vous me confirmer la place et les modalités d’inscription ?";
}
const formationMsg = name => "Bonjour Gysma Santé,\n" + intro() +
  "Je souhaite m’inscrire à la formation : " + name + ". Pouvez-vous m’envoyer le programme, les prochaines dates et le tarif ?";

function logRequest(label, msg) {
  const h = store.get("hist", []);
  h.unshift({ t: Date.now(), label, msg });
  store.set("hist", h.slice(0, 60));
}
/* ---------- Suivi publicitaire : Meta Pixel (dans le <head>) et TikTok Pixel (ID dans les réglages de l'admin) ---------- */
const TIKTOK_ID = ((window.SITE || {}).settings || {}).tiktokPixel || "";
if (TIKTOK_ID && /^[A-Za-z0-9]+$/.test(TIKTOK_ID)) {
  /* Code officiel TikTok Pixel */
  !function (w, d, t) {
    w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
    ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
    for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
    ttq.load = function (e, n) { var r = "https://analytics.tiktok.com/i18n/pixel/events.js", o = n && n.partner; ttq._i = ttq._i || {}, ttq._i[e] = [], ttq._i[e]._u = r, ttq._t = ttq._t || {}, ttq._t[e] = +new Date, ttq._o = ttq._o || {}, ttq._o[e] = n || {};
      n = document.createElement("script"); n.type = "text/javascript", n.async = !0, n.src = r + "?sdkid=" + e + "&lib=" + t; e = document.getElementsByTagName("script")[0]; e.parentNode.insertBefore(n, e); };
    ttq.load(TIKTOK_ID); ttq.page();
  }(window, document, "ttq");
}
// Un événement envoyé aux deux régies. Noms Meta → équivalents TikTok.
const TT_EVENTS = { ViewContent: "ViewContent", InitiateCheckout: "InitiateCheckout", CompleteRegistration: "CompleteRegistration", Lead: "SubmitForm", Contact: "Contact" };
function track(ev, params) {
  const p = params || {};
  try { if (typeof window.fbq === "function") window.fbq("track", ev, p); } catch { /* */ }
  try { if (window.ttq && TT_EVENTS[ev]) window.ttq.track(TT_EVENTS[ev], { content_name: p.content_name, content_type: "product", content_id: p.content_name }); } catch { /* */ }
}

// Envoie une demande à l'espace admin (en plus de WhatsApp). Sans effet hors ligne.
function sendDemande(d) {
  // Demande d'inscription = « Lead », ouverture de WhatsApp = « Contact »
  track(d.type === "clic" ? "Contact" : "Lead", d.formation ? { content_name: d.formation } : {});
  if (location.protocol === "file:") return;
  const m = getMember() || {};
  const data = JSON.stringify(Object.assign({ nom: m.nom || "", tel: m.tel || "", ville: m.ville || "",
    profil: m.profil ? m.profil + (m.specialite ? " – " + m.specialite : "") : "",
    page: location.pathname.split("/").pop() || "index.html" }, d));
  try { if (navigator.sendBeacon && navigator.sendBeacon("api/demande.php", new Blob([data], { type: "application/json" }))) return; } catch { /* */ }
  fetch("api/demande.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: data, keepalive: true }).catch(() => {});
}
// Toute ouverture de WhatsApp est enregistrée dans l'historique de l'espace membre (et comptée dans l'admin)
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="https://wa.me/"]');
  if (!a) return;
  let msg = "";
  try { msg = new URL(a.href).searchParams.get("text") || ""; } catch { /* */ }
  const label = a.dataset.label || "Demande d’information";
  logRequest(label, msg);
  let formation = a.dataset.formation || "";
  const fm = !formation && label.match(/^(?:Formation|Alerte prochaine date) : (.+)$/);
  if (fm) formation = fm[1];
  sendDemande({ type: "clic", label: label.slice(0, 120), formation, session: a.dataset.session || "", message: msg });
});
function openWA(msg, label) { logRequest(label, msg); window.open(waLink(msg), "_blank", "noopener"); }

const favBtn = f => '<button class="ico-btn fav" type="button" data-fav="' + f.slug + '" aria-pressed="' + favs.has(f.slug) +
  '" aria-label="Ajouter ' + esc(f.name) + ' à mes favoris" title="Favori">' + ICON.heart + "</button>";
const remBtn = s => '<button class="ico-btn rem" type="button" data-rem="' + s.id + '" aria-pressed="' + rems.has(s.id) +
  '" aria-label="Me rappeler la session ' + esc(s.titre) + ' du ' + fmtShort(s.d) + '" title="Me rappeler cette date">' + ICON.bell + "</button>";

function syncToggles() {
  $$("[data-fav]").forEach(b => b.setAttribute("aria-pressed", favs.has(b.dataset.fav)));
  $$("[data-rem]").forEach(b => b.setAttribute("aria-pressed", rems.has(b.dataset.rem)));
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-fav],[data-rem]");
  if (!b) return;
  const isFav = "fav" in b.dataset, set = isFav ? favs : rems, id = isFav ? b.dataset.fav : b.dataset.rem;
  const added = !set.has(id);
  added ? set.add(id) : set.delete(id);
  store.set(isFav ? "fav" : "rem", [...set]);
  syncToggles();
  toast(isFav ? (added ? "Ajoutée à vos favoris." : "Retirée de vos favoris.")
              : (added ? "Rappel enregistré pour cette date." : "Rappel supprimé."),
        added ? { href: "espace-membre.html", text: "Mon espace" } : null);
  document.dispatchEvent(new CustomEvent("gs:change"));
});

let toastTimer;
function toast(text, link) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.innerHTML = esc(text) + (link ? ' <a href="' + link.href + '">' + esc(link.text) + "</a>" : "");
  t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

/* ---------- Gabarits HTML ---------- */
const etabChip = k => { const e = ETABLISSEMENTS[k];
  return '<span class="etab"><span class="mini-logo' + (e.dark ? " dark" : "") + '"><img src="' + e.logo + '" alt="" loading="lazy"></span>' + esc(e.nom) + "</span>"; };
function seatsHTML(s) {
  if (s.places <= 0) return '<span class="seats full">Complet</span>';
  if (s.places <= 3) return '<span class="seats low">' + (s.places === 1 ? "Dernière place" : "Plus que " + s.places + " places") + "</span>";
  return '<span class="seats">' + s.places + " places restantes</span>";
}
function reserveBtn(s, cls) {
  const wait = s.places <= 0;
  return '<a class="btn btn-wa ' + (cls || "") + '" href="' + esc(waLink(sessionMsg(s, wait))) + '" target="_blank" rel="noopener" data-formation="' + esc(s.formation) +
    '" data-session="' + esc(fmtRange(s) + " · " + s.ville + (s.titre !== s.formation ? " · " + s.titre : "")) + '" data-label="' +
    esc((wait ? "Liste d’attente : " : "Réservation : ") + s.titre + " · " + fmtShort(s.d) + " · " + s.ville) + '">' +
    ICON.wa + "<span>" + (wait ? "Liste d’attente" : "Réserver ma place") + "</span></a>";
}
const dateBlock = (d, cls) => '<div class="dateblock ' + (cls || "") + '"><b>' + d.getDate() + "</b><span>" + MOIS_C[d.getMonth()] + "</span></div>";
const typeTag = s => '<span class="tag t-' + s.type + '">' + TYPES[s.type].court + "</span>";
const sKey = s => norm([s.titre, s.formation, s.ville, ETABLISSEMENTS[s.etab].nom, TYPES[s.type].nom, s.fm.catTitle].join(" "));

function sessionCard(s) {
  return '<article class="scard" data-k="' + esc(sKey(s)) + '">' +
    '<div class="scard-top">' + dateBlock(s.d) + '<div class="scard-tags">' + typeTag(s) + '<span class="len">' + ICON.clock + sessionLength(s) + "</span></div>" + remBtn(s) + "</div>" +
    '<h3><a href="' + ficheURL(s.fm) + '">' + esc(s.titre) + "</a></h3>" +
    '<p class="when">' + cap(fmtRange(s)) + "</p>" +
    '<ul class="meta"><li>' + ICON.pin + esc(s.ville) + "</li><li>" + etabChip(s.etab) + "</li></ul>" +
    '<div class="scard-foot"><strong class="price">' + fmtPrice(s) + "</strong>" + seatsHTML(s) + "</div>" +
    reserveBtn(s, "block") + "</article>";
}
function sessionRow(s, opts) {
  opts = opts || {};
  return '<li class="srow" id="s-' + s.id + '">' + dateBlock(s.d, "sm") +
    '<div class="srow-main"><p class="srow-tags">' + typeTag(s) + (opts.badge || "") + "</p>" +
    "<h3>" + (opts.noLink ? esc(s.titre) : '<a href="' + ficheURL(s.fm) + '">' + esc(s.titre) + "</a>") + "</h3>" +
    '<p class="srow-meta"><span>' + ICON.cal + cap(fmtRange(s)) + "</span><span>" + ICON.pin + esc(s.ville) + "</span>" + etabChip(s.etab) + "</p></div>" +
    '<div class="srow-price"><strong class="price">' + fmtPrice(s) + "</strong>" + seatsHTML(s) + "</div>" +
    '<div class="srow-act">' + (opts.extra || "") + remBtn(s) + reserveBtn(s) + "</div></li>";
}
function deadlineBadge(s) {
  if (s.places > 0 && s.places <= 3) return '<span class="badge hot">Dernières places</span>';
  const n = daysUntil(s.lim);
  return '<span class="badge">' + (n <= 0 ? "Dernier jour pour s’inscrire" : n === 1 ? "Plus qu’un jour" : "Plus que " + n + " jours") + "</span>";
}

/* ---------- Commun à toutes les pages ---------- */
$$("[data-wa]").forEach(a => { a.href = waLink(a.dataset.msg || DEFAULT_MSG); a.target = "_blank"; a.rel = "noopener"; });
$$("[data-yr]").forEach(el => el.textContent = new Date().getFullYear());
$$("[data-seats]").forEach(el => el.textContent = FOUNDER_SEATS);

const menuBtn = $("#menu-btn"), nav = $("#nav");
if (menuBtn && nav) {
  menuBtn.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") !== "true";
    menuBtn.setAttribute("aria-expanded", open); nav.classList.toggle("open", open);
  });
  nav.addEventListener("click", e => { if (e.target.closest("a")) { menuBtn.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); } });
}
if (getMember()) $$(".nav-member").forEach(a => a.textContent = "Mon espace");

// Apparition douce des blocs au défilement
const io = "IntersectionObserver" in window && !reduceMotion
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" })
  : null;
function reveal(root) { $$("[data-rv]", root || document).forEach(el => io ? io.observe(el) : el.classList.add("in")); }
document.documentElement.classList.add("js");
reveal();

// Accordéons FAQ → données structurées (SEO)
const faqs = $$(".faq details");
if (faqs.length) {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(d => ({ "@type": "Question",
    name: $("summary", d).textContent.trim(), acceptedAnswer: { "@type": "Answer", text: $(".faq-a", d).textContent.trim() } })) };
  addLD(ld);
}
function addLD(obj) { const s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(obj); document.head.appendChild(s); }

// Vidéos Facebook (blocs [data-videos])
$$("[data-videos]").forEach(box => {
  const list = typeof VIDEOS !== "undefined" ? VIDEOS : [];
  if (!list.length) { const sec = box.closest("[data-videos-section]"); if (sec) sec.hidden = true; return; }
  const play = '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M10 8l6 4-6 4z"/></svg>';
  const max = parseInt(box.dataset.videos, 10) || list.length;
  box.innerHTML = list.slice(0, max).map(v => {
    const e = ETABLISSEMENTS[v.etab] || ETABLISSEMENTS.gysma;
    const cap0 = '<figcaption><strong>' + esc(v.titre) + "</strong>" + etabChip(v.etab || "gysma") + "</figcaption>";
    if (v.src) return '<figure class="vid"><div class="vid-frame vid-local">' +
      '<video src="' + esc(v.src) + '" poster="' + esc(v.poster || "") + '" preload="none" playsinline controlslist="nodownload" aria-label="' + esc(v.titre) + '"></video>' +
      '<button type="button" class="vid-start" aria-label="Lire la vidéo « ' + esc(v.titre) + ' »">' + play + (v.duree ? '<span class="vid-dur">' + esc(v.duree) + "</span>" : "") + "</button></div>" + cap0 + "</figure>";
    const direct = /facebook\.com\/(reel\/\d+|[^/]+\/videos\/\d+|watch\/?\?v=\d+)/.test(v.url);
    const cap = '<figcaption><strong>' + esc(v.titre) + "</strong>" + etabChip(v.etab || "gysma") + "</figcaption>";
    if (direct) return '<figure class="vid"><div class="vid-frame"><iframe src="https://www.facebook.com/plugins/video.php?href=' +
      encodeURIComponent(v.url) + '&show_text=false" title="' + esc(v.titre) + '" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div>' + cap + "</figure>";
    return '<figure class="vid"><a class="vid-frame vid-poster" href="' + esc(v.url) + '" target="_blank" rel="noopener" aria-label="Voir la vidéo « ' + esc(v.titre) + ' » sur Facebook">' +
      '<span class="poster-logo' + (e.dark ? " dark" : "") + '"><img src="' + e.logo + '" alt="" loading="lazy"></span>' + play +
      '<span class="poster-cta">Voir sur Facebook</span></a>' + cap + "</figure>";
  }).join("");
  $$(".vid-start", box).forEach(b => b.addEventListener("click", () => {
    const v = b.previousElementSibling;
    v.controls = true; b.remove(); v.play().catch(() => {});
  }));
});

// Un seul média à la fois : lancer une vidéo ou un avis met les autres en pause
document.addEventListener("play", e => {
  $$("video, audio").forEach(m => { if (m !== e.target && !m.paused) m.pause(); });
}, true);

// Avis vocaux de stagiaires (blocs [data-avis])
$$("[data-avis]").forEach(box => {
  const list = typeof AVIS_AUDIO !== "undefined" ? AVIS_AUDIO : [];
  if (!list.length) { const sec = box.closest("[data-avis-section]"); if (sec) sec.hidden = true; return; }
  const max = parseInt(box.dataset.avis, 10) || list.length;
  const fmt = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
  const wave = Array.from({ length: 28 }, (_, i) => '<i style="--h:' + (30 + Math.round(70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .45)))) + '%"></i>').join("");
  box.innerHTML = list.map((a, i) =>
    '<li class="avis' + (i >= max ? " avis-more" : "") + '"' + (i >= max ? " hidden" : "") + '>' +
      '<button type="button" class="avis-btn" aria-label="Écouter l’avis ' + (i + 1) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ic-play" d="M8 5.5v13l11-6.5z"/><path class="ic-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>' +
      '<div class="avis-body"><p class="avis-who"><strong>' + esc(a.nom || "Stagiaire") + "</strong>" + (a.formation ? " · " + esc(a.formation) : "") + "</p>" +
      '<div class="avis-wave" role="slider" tabindex="0" aria-label="Position de lecture" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' + wave + "</div></div>" +
      '<span class="avis-time">' + esc(a.duree || "") + "</span>" +
      '<audio preload="none" src="' + esc(a.src) + '"></audio></li>').join("");
  const more = box.nextElementSibling;
  if (more && more.matches(".avis-moreBtn")) {
    if (list.length <= max) more.hidden = true;
    more.addEventListener("click", () => { $$(".avis-more", box).forEach(li => li.hidden = false); more.hidden = true; });
  }
  $$(".avis", box).forEach((li, i) => {
    const au = $("audio", li), btn = $(".avis-btn", li), wave = $(".avis-wave", li), time = $(".avis-time", li), bars = $$("i", wave);
    const paint = () => {
      const p = au.duration ? au.currentTime / au.duration : 0;
      const n = Math.round(p * bars.length);
      bars.forEach((b, k) => b.classList.toggle("f", k < n));
      wave.setAttribute("aria-valuenow", Math.round(p * 100));
      time.textContent = au.currentTime > 0 ? fmt(au.currentTime) : (list[i].duree || fmt(au.duration));
    };
    btn.addEventListener("click", () => { au.paused ? au.play().catch(() => {}) : au.pause(); });
    au.addEventListener("play", () => li.classList.add("on"));
    au.addEventListener("pause", () => li.classList.remove("on"));
    au.addEventListener("ended", () => { au.currentTime = 0; paint(); });
    au.addEventListener("timeupdate", paint);
    const seek = p => {
      const go = () => { au.currentTime = p * au.duration; paint(); };
      if (au.duration) go(); else { au.addEventListener("loadedmetadata", go, { once: true }); au.load(); }
    };
    wave.addEventListener("click", e => { const r = wave.getBoundingClientRect(); seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); });
    wave.addEventListener("keydown", e => {
      if (!au.duration || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault(); au.currentTime = Math.max(0, au.currentTime + (e.key === "ArrowRight" ? 5 : -5)); paint();
    });
  });
});

// Carte du centre (blocs [data-map])
$$("[data-map]").forEach(box => {
  if (typeof CENTRE === "undefined") { box.hidden = true; return; }
  box.innerHTML = '<div class="map-frame"><iframe src="' + esc(CENTRE.embed) + '" title="Plan d’accès : ' + esc(CENTRE.nom) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>' +
    '<div class="map-foot"><p><strong>' + esc(CENTRE.nom) + '</strong><span>Venez nous rencontrer au centre.</span></p>' +
    '<a class="btn btn-dark" href="' + esc(CENTRE.maps) + '" target="_blank" rel="noopener"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>Itinéraire</a></div>';
});

// Coordonnées (bloc contact)
const lines = $("#lines");
if (lines) {
  const ico = {
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };
  const add = (href, icon, text, blank) => {
    const li = document.createElement("li");
    li.innerHTML = '<a href="' + esc(href) + '"' + (blank ? ' target="_blank" rel="noopener"' : "") + ">" + icon + "<span></span></a>";
    $("span", li).textContent = text; lines.appendChild(li);
  };
  add(waLink(DEFAULT_MSG), '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>', "WhatsApp : " + PHONES[0], true);
  PHONES.forEach(p => add("tel:" + p.replace(/\s/g, ""), ico.tel, p));
  add("mailto:" + EMAIL, ico.mail, EMAIL);
}

// Formulaire de demande d'inscription → WhatsApp
const enrol = $("#enrol");
if (enrol) {
  const sel = $("#f-course");
  CATALOGUE.forEach(g => {
    const og = document.createElement("optgroup"); og.label = g.title;
    g.items.forEach(n => { const o = document.createElement("option"); o.textContent = n; og.appendChild(o); });
    sel.appendChild(og);
  });
  const m = getMember();
  if (m) { $("#f-name").value = m.nom || ""; $("#f-city").value = m.ville || ""; if ($("#f-tel")) $("#f-tel").value = m.tel || ""; }
  enrol.addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#f-name").value.trim(), city = $("#f-city").value.trim(), course = sel.value, msg = $("#f-msg").value.trim();
    const tel = $("#f-tel") ? $("#f-tel").value.trim() : "";
    const err = $("#f-err");
    if (!name || !course || tel.replace(/\D/g, "").length < 9) { err.hidden = false; return; }
    err.hidden = true;
    sendDemande({ type: "formulaire", nom: name, tel, ville: city, formation: course, message: msg });
    const text = "Bonjour Gysma Santé,\nJe m’appelle " + name + (city ? " (" + city + ")" : "") +
      ".\nJe souhaite m’inscrire à la formation : " + course + "." + (msg ? "\n\n" + msg : "");
    openWA(text, "Demande d’inscription : " + course);
  });
}

// Compteurs animés
function countUp(el) {
  const target = +el.dataset.count, dur = 1400, t0 = performance.now();
  const fmt = n => Math.round(n).toLocaleString("fr-FR").replace(/\s/g, NB);
  if (reduceMotion) { el.textContent = fmt(target); return; }
  const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function initCounters() {
  const els = $$("[data-count]");
  if (!("IntersectionObserver" in window)) return els.forEach(countUp);
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); o.unobserve(e.target); } }), { threshold: .4 });
  els.forEach(el => o.observe(el));
}

function fillSelect(sel, items, allLabel) {
  sel.innerHTML = '<option value="">' + allLabel + "</option>" + items.map(([v, l]) => '<option value="' + esc(v) + '">' + esc(l) + "</option>").join("");
}
const villesOf = list => [...new Set(VILLES.concat(list.map(s => s.ville)))];

/* ================= ACCUEIL ================= */
function initHome() {
  // Mot qui change dans le titre
  const rot = $("#rot");
  if (rot && !reduceMotion) {
    const words = ["formation", "session", "masterclass", "certification"];
    let i = 0;
    setInterval(() => {
      rot.classList.add("out");
      setTimeout(() => { i = (i + 1) % words.length; rot.textContent = words[i]; rot.classList.remove("out"); }, 320);
    }, 2600);
  }

  // Compte à rebours « membre fondateur »
  const cd = $("#countdown"), end = new Date(FOUNDER_DEADLINE);
  if (cd) {
    const parts = { d: $("[data-cd=d]", cd), h: $("[data-cd=h]", cd), m: $("[data-cd=m]", cd), s: $("[data-cd=s]", cd) };
    $("#founder-end").textContent = end.getDate() + " " + MOIS[end.getMonth()] + " " + end.getFullYear();
    const tick = () => {
      let ms = end - Date.now();
      if (ms <= 0) { $("#founder").hidden = true; return false; }
      const p = n => String(n).padStart(2, "0");
      parts.d.textContent = Math.floor(ms / 864e5); ms %= 864e5;
      parts.h.textContent = p(Math.floor(ms / 36e5)); ms %= 36e5;
      parts.m.textContent = p(Math.floor(ms / 6e4)); ms %= 6e4;
      parts.s.textContent = p(Math.floor(ms / 1e3));
      return true;
    };
    if (tick()) setInterval(tick, 1000);
  }

  // Les prochaines dates : carrousel + recherche
  const track = $("#upcoming"), sq = $("#s-q"), count = $("#s-count"), none = $("#s-none");
  track.innerHTML = UPCOMING.map(sessionCard).join("");
  const cards = $$(".scard", track);
  const filterCards = () => {
    const t = norm(sq.value.trim());
    let n = 0;
    cards.forEach(c => { const ok = !t || t.split(/\s+/).every(w => c.dataset.k.includes(w)); c.hidden = !ok; if (ok) n++; });
    count.textContent = plural(n, "session à venir", "sessions à venir");
    none.hidden = n > 0;
    track.scrollTo({ left: 0 });
    updateArrows();
  };
  const prev = $("#c-prev"), next = $("#c-next");
  const stepW = () => { const c = cards.find(c => !c.hidden); return c ? c.offsetWidth + 16 : 300; };
  prev.onclick = () => track.scrollBy({ left: -stepW() * (innerWidth > 700 ? 2 : 1), behavior: reduceMotion ? "auto" : "smooth" });
  next.onclick = () => track.scrollBy({ left: stepW() * (innerWidth > 700 ? 2 : 1), behavior: reduceMotion ? "auto" : "smooth" });
  function updateArrows() {
    prev.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
  }
  track.addEventListener("scroll", updateArrows, { passive: true });
  addEventListener("resize", updateArrows);
  sq.addEventListener("input", filterCards);
  $("#s-form").addEventListener("submit", e => { e.preventDefault(); location.href = "calendrier.html?q=" + encodeURIComponent(sq.value.trim()); });
  filterCards();

  // À ne pas laisser passer
  const urgent = UPCOMING.filter(s => s.places > 0 && s.lim >= TODAY && (daysUntil(s.lim) <= 14 || s.places <= 3))
    .sort((a, b) => a.lim - b.lim).slice(0, 6);
  const ul = $("#urgent");
  ul.innerHTML = urgent.length
    ? urgent.map(s => sessionRow(s, { badge: deadlineBadge(s) + '<span class="lim">Inscriptions jusqu’au ' + fmtShort(s.lim) + "</span>" })).join("")
    : '<li class="empty-row">Aucune date limite imminente : toutes les sessions sont dans le <a href="calendrier.html">calendrier</a>.</li>';

  // Parcours : nombre de sessions par type
  $$("[data-type-count]").forEach(el => {
    const n = UPCOMING.filter(s => s.type === el.dataset.typeCount).length;
    el.textContent = n ? plural(n, "session programmée", "sessions programmées") : "Sur demande";
  });

  // Chiffres clés
  const thisMonth = ALL.filter(s => s.month === mKey(TODAY)).length;
  $("#k-formations").dataset.count = FORMATIONS.length;
  $("#k-etabs").dataset.count = Object.keys(ETABLISSEMENTS).length;
  if (thisMonth) { $("#k-month").dataset.count = thisMonth; }
  else { $("#k-month").dataset.count = UPCOMING.length; $("#k-month-l").textContent = "sessions à venir"; }
  $("#k-trained").dataset.count = STAGIAIRES_FORMES;
  $$("[data-total]").forEach(el => el.textContent = FORMATIONS.length);
  initCounters();

  initCatalogue();
}

/* ---------- Catalogue (accueil) ---------- */
function initCatalogue() {
  const tabs = $("#tabs"), groupsEl = $("#groups"), q = $("#q"), empty = $("#empty");
  const fVille = $("#f-ville"), fMois = $("#f-mois"), fNiv = $("#f-niveau"), hint = $("#cat-hint");
  const selected = new Set();
  let current = "all";

  fillSelect(fVille, villesOf(UPCOMING).map(v => [v, v]), "Toutes les villes");
  fillSelect(fMois, monthsOf(UPCOMING).map(k => [k, mLabel(k)]), "Tous les mois");
  fillSelect(fNiv, Object.entries(LEVELS), "Tous les niveaux");

  [{ id: "all", title: "Toutes", count: FORMATIONS.length }, ...CATALOGUE.map(g => ({ id: g.id, title: g.title, count: g.items.length }))]
    .forEach(t => {
      const b = document.createElement("button");
      b.className = "tab"; b.type = "button"; b.setAttribute("role", "tab");
      b.dataset.id = t.id; b.setAttribute("aria-selected", t.id === "all");
      b.innerHTML = esc(t.title) + "<small>" + t.count + "</small>";
      b.onclick = () => { current = t.id; $$(".tab", tabs).forEach(x => x.setAttribute("aria-selected", x === b)); render(); };
      tabs.appendChild(b);
    });

  let uid = 0;
  CATALOGUE.forEach(g => {
    const sec = document.createElement("div");
    sec.className = "group"; sec.dataset.id = g.id;
    sec.innerHTML = '<div class="group-title"><h3>' + esc(g.title) + "</h3><p>" + esc(g.note) + '</p></div><ul class="list"></ul>';
    const ul = $("ul", sec);
    g.items.forEach(name => {
      const f = BY_NAME.get(name), id = "c" + (uid++);
      const li = document.createElement("li");
      li.className = "item"; li.dataset.slug = f.slug;
      li.innerHTML = '<input type="checkbox" id="' + id + '" aria-label="Sélectionner ' + esc(name) + '">' +
        '<div class="item-main"><a href="' + ficheURL(f) + '">' + esc(name) + "</a><small></small></div>" + favBtn(f) +
        '<a class="quick" target="_blank" rel="noopener" title="Demander cette formation sur WhatsApp" aria-label="Demander ' + esc(name) + ' sur WhatsApp" data-label="Formation : ' + esc(name) + '"></a>';
      const quick = $(".quick", li);
      quick.href = waLink(formationMsg(name));
      quick.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>';
      $("input", li).onchange = e => { e.target.checked ? selected.add(name) : selected.delete(name); updateSel(); };
      f.li = li;
      ul.appendChild(li);
    });
    groupsEl.appendChild(sec);
  });

  function render() {
    const term = norm(q.value.trim()), ville = fVille.value, mois = fMois.value, niv = fNiv.value;
    const bySession = ville || mois;
    let shown = 0;
    $$(".group", groupsEl).forEach(sec => {
      let n = 0;
      CATALOGUE.find(g => g.id === sec.dataset.id).items.forEach(name => {
        const f = BY_NAME.get(name);
        const ss = sessionsOf(f).filter(s => (!ville || s.ville === ville) && (!mois || s.month === mois));
        const ok = (!term || norm(name).includes(term)) && (!niv || f.level === niv) && (!bySession || ss.length > 0);
        f.li.hidden = !ok;
        if (ok) n++;
        const next = ss[0];
        $("small", f.li).innerHTML = '<span class="lvl lvl-' + f.level + '">' + LEVELS[f.level] + "</span>" +
          (next ? '<span class="nx">' + ICON.cal + fmtShort(next.d) + " · " + esc(next.ville) + "</span>" : "");
      });
      const vis = (current === "all" || current === sec.dataset.id) && n > 0;
      sec.hidden = !vis; if (vis) shown += n;
    });
    empty.hidden = shown > 0;
    hint.hidden = !bySession;
    $("#cat-count").textContent = plural(shown, "formation", "formations");
  }
  [q, fVille, fMois, fNiv].forEach(el => el.addEventListener("input", render));
  $("#cat-reset").onclick = () => { q.value = fVille.value = fMois.value = fNiv.value = ""; render(); };
  render();

  const selbar = $("#selbar"), fab = $("#fab");
  function updateSel() {
    const list = [...selected];
    selbar.classList.toggle("show", list.length > 0);
    fab.classList.toggle("lift", list.length > 0);
    $("#sel-count").textContent = list.length + (list.length > 1 ? " formations sélectionnées" : " formation sélectionnée");
    $("#sel-list").textContent = list.join(", ");
    const send = $("#sel-send");
    send.href = waLink("Bonjour Gysma Santé,\n" + intro() + "Je souhaite m’inscrire aux formations suivantes :\n" +
      list.map(n => "• " + n).join("\n") + "\n\nPouvez-vous m’envoyer les programmes, les dates et les tarifs ?");
    send.dataset.label = "Sélection : " + list.join(", ");
  }
  $("#sel-clear").onclick = () => { selected.clear(); $$("input:checked", groupsEl).forEach(i => i.checked = false); updateSel(); };
}

/* ================= CALENDRIER ================= */
function initCalendar() {
  const P = new URLSearchParams(location.search);
  const el = { q: $("#k-q"), cat: $("#k-cat"), ville: $("#k-ville"), mois: $("#k-mois"), type: $("#k-type"), etab: $("#k-etab") };
  fillSelect(el.cat, CATALOGUE.map(g => [g.id, g.title]), "Toutes les catégories");
  fillSelect(el.ville, villesOf(UPCOMING).map(v => [v, v]), "Toutes les villes");
  fillSelect(el.mois, monthsOf(UPCOMING).map(k => [k, mLabel(k)]), "Tous les mois");
  fillSelect(el.type, Object.entries(TYPES).map(([k, t]) => [k, t.nom]), "Tous les formats");
  fillSelect(el.etab, Object.entries(ETABLISSEMENTS).map(([k, e]) => [k, e.nom]), "Tous les établissements");
  Object.entries(el).forEach(([k, input]) => { if (P.get(k)) input.value = P.get(k); });
  const fFormation = P.get("f") && BY_SLUG.get(P.get("f"));
  if (fFormation && !el.q.value) el.q.value = fFormation.name;

  const months = monthsOf(UPCOMING);
  let view = P.get("vue") === "mois" ? "mois" : store.get("calview", "liste");
  let cursor = el.mois.value || months[0] || mKey(TODAY);
  let selDay = null;

  const filtered = () => {
    const t = norm(el.q.value.trim());
    return UPCOMING.filter(s => (!t || t.split(/\s+/).every(w => sKey(s).includes(w))) &&
      (!el.cat.value || s.fm.cat === el.cat.value) && (!el.ville.value || s.ville === el.ville.value) &&
      (!el.mois.value || s.month === el.mois.value) && (!el.type.value || s.type === el.type.value) &&
      (!el.etab.value || s.etab === el.etab.value));
  };

  function render() {
    const list = filtered();
    $("#k-count").textContent = plural(list.length, "session", "sessions");
    $$(".vt").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
    $("#v-liste").hidden = view !== "liste";
    $("#v-mois").hidden = view !== "mois";
    // URL partageable
    const u = new URLSearchParams();
    Object.entries(el).forEach(([k, input]) => { if (input.value.trim()) u.set(k, input.value.trim()); });
    if (view === "mois") u.set("vue", "mois");
    history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));

    if (view === "liste") {
      const groups = monthsOf(list);
      $("#v-liste").innerHTML = list.length ? groups.map(k => {
        const ss = list.filter(s => s.month === k);
        return '<section class="mgroup"><h2 class="mhead">' + mLabel(k) + "<small>" + plural(ss.length, "session", "sessions") + "</small></h2>" +
          '<ul class="srows">' + ss.map(s => sessionRow(s, { badge: urgentBadge(s) })).join("") + "</ul></section>";
      }).join("") : emptyMsg();
    } else renderMonth(list);
  }
  const urgentBadge = s => (s.places > 0 && s.lim >= TODAY && (daysUntil(s.lim) <= 14 || s.places <= 3)) ? deadlineBadge(s) : "";
  const emptyMsg = () => '<p class="empty">Aucune session ne correspond à ces filtres. <a href="#" data-reset>Réinitialiser les filtres</a> ou <a href="' +
    esc(waLink(DEFAULT_MSG)) + '" target="_blank" rel="noopener">demandez une date sur WhatsApp</a>.</p>';

  function renderMonth(list) {
    const [y, m] = cursor.split("-").map(Number);
    const first = new Date(y, m - 1, 1), daysIn = new Date(y, m, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // lundi en premier
    const inMonth = list.filter(s => s.month === cursor || mKey(s.f) === cursor);
    const onDay = d => inMonth.filter(s => s.d <= d && s.f >= d);
    if (!selDay || mKey(selDay) !== cursor) {
      const firstWith = inMonth.find(s => s.d >= TODAY) || inMonth[0];
      selDay = firstWith ? (firstWith.d < first ? first : firstWith.d) : null;
    }
    const idx = months.indexOf(cursor);
    let h = '<div class="mnav"><button class="ico-btn" type="button" id="m-prev" aria-label="Mois précédent"' + (idx <= 0 ? " disabled" : "") + '><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      "<h2>" + mLabel(cursor) + "<small>" + plural(inMonth.length, "session", "sessions") + "</small></h2>" +
      '<button class="ico-btn" type="button" id="m-next" aria-label="Mois suivant"' + (idx >= months.length - 1 || idx < 0 ? " disabled" : "") + '><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>';
    h += '<div class="mgrid" role="grid" aria-label="' + mLabel(cursor) + '">' + ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map(d => '<div class="dow" role="columnheader">' + d + "</div>").join("");
    for (let i = 0; i < offset; i++) h += '<div class="day pad" aria-hidden="true"></div>';
    for (let n = 1; n <= daysIn; n++) {
      const d = new Date(y, m - 1, n), ss = onDay(d);
      const cls = ["day"]; if (+d === +TODAY) cls.push("today"); if (d < TODAY) cls.push("past");
      if (ss.length) cls.push("has"); if (selDay && +d === +selDay) cls.push("sel");
      h += '<button type="button" class="' + cls.join(" ") + '" data-day="' + n + '"' + (ss.length ? "" : " disabled") +
        ' aria-label="' + fmtDay(d) + (ss.length ? ", " + plural(ss.length, "session", "sessions") : "") + '"><span class="dn">' + n + "</span>" +
        (ss.length ? '<span class="chips">' + ss.slice(0, 3).map(s => '<span class="chip t-' + s.type + '">' + esc(s.titre) + "</span>").join("") +
          (ss.length > 3 ? '<span class="more">+' + (ss.length - 3) + "</span>" : "") + '</span><span class="dots">' + ss.map(s => '<i class="t-' + s.type + '"></i>').join("") + "</span>" : "") + "</button>";
    }
    h += "</div>";
    const daySess = selDay ? onDay(selDay) : [];
    h += '<div class="dayl">' + (selDay ? "<h3>" + cap(fmtDay(selDay)) + " " + selDay.getFullYear() + "</h3>" : "") +
      (daySess.length ? '<ul class="srows">' + daySess.map(s => sessionRow(s, { badge: urgentBadge(s) })).join("") + "</ul>"
        : inMonth.length ? "" : emptyMsg()) + "</div>";
    $("#v-mois").innerHTML = h;
    $("#m-prev").onclick = () => { cursor = months[idx - 1]; selDay = null; render(); };
    $("#m-next").onclick = () => { cursor = months[idx + 1]; selDay = null; render(); };
    $$(".day[data-day]", $("#v-mois")).forEach(b => b.onclick = () => {
      selDay = new Date(y, m - 1, +b.dataset.day); render();
      $(".dayl", $("#v-mois")).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });
  }

  Object.values(el).forEach(input => input.addEventListener("input", () => {
    if (input === el.mois && el.mois.value) { cursor = el.mois.value; selDay = null; }
    render();
  }));
  $$(".vt").forEach(b => b.onclick = () => { view = b.dataset.view; store.set("calview", view); render(); });
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-reset]")) return;
    e.preventDefault(); Object.values(el).forEach(i => i.value = ""); render();
  });
  render();
}

/* ================= FICHE FORMATION ================= */
function ficheOf(f) {
  const etab = ETABLISSEMENTS[f.etab].nom;
  const fill = v => typeof v === "string" ? v.replace(/\{nom\}/g, f.name).replace(/\{etab\}/g, etab) : v;
  const base = Object.assign({}, MODELES[f.cat], FICHES[f.name] || {});
  const out = {};
  Object.keys(base).forEach(k => out[k] = Array.isArray(base[k]) ? base[k].map(fill) : fill(base[k]));
  return out;
}
function initFormation() {
  const root = $("#fiche");
  const f = BY_SLUG.get(new URLSearchParams(location.search).get("f"));
  if (!f) {
    root.innerHTML = '<section class="page-hero"><div class="wrap"><h1>Formation introuvable</h1><p class="lede">Cette formation n’existe pas ou a été renommée.</p>' +
      '<div class="actions"><a class="btn btn-dark" href="index.html#formations">Voir les ' + FORMATIONS.length + ' formations</a></div></div></section>';
    return;
  }
  const fi = ficheOf(f), ss = sessionsOf(f), e = ETABLISSEMENTS[f.etab];
  const duree = fi.duree || (ss[0] ? sessionLength(ss[0]) : "Communiquée par un conseiller");
  const faq = (fi.faq || []).concat(FAQ_FORMATION);
  const related = FORMATIONS.filter(x => x.cat === f.cat && x !== f)
    .sort((a, b) => (sessionsOf(b).length > 0) - (sessionsOf(a).length > 0)).slice(0, 8);

  document.title = f.name + " : formation, dates et tarifs | Gysma Santé";
  track("ViewContent", { content_name: f.name, content_category: f.catTitle });
  const desc = fi.description.slice(0, 155);
  $('meta[name="description"]').content = desc;
  $('meta[property="og:title"]').content = document.title;
  $('meta[property="og:description"]').content = desc;
  const canon = document.createElement("link"); canon.rel = "canonical"; canon.href = SITE_URL + "/" + ficheURL(f); document.head.appendChild(canon);

  root.innerHTML =
    '<section class="page-hero fiche-hero"><div class="wrap">' +
      '<nav class="crumbs" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a><span>/</span><a href="index.html#formations">Formations</a><span>/</span><span>' + esc(f.catTitle) + "</span></nav>" +
      '<p class="kicker">' + esc(f.catTitle) + "</p><h1>" + esc(f.name) + "</h1>" +
      '<p class="lede">' + esc(fi.description) + "</p>" +
      '<ul class="facts-inline"><li><span class="lvl lvl-' + f.level + '">' + LEVELS[f.level] + "</span></li><li>" + ICON.clock + esc(duree) + "</li><li>" + etabChip(f.etab) + "</li></ul>" +
      '<div class="actions"><a class="btn btn-lime" href="' + insURL(f) + '">' + ICON.arrow + "S’inscrire en ligne</a>" +
        (ss[0] ? '<a class="btn btn-dark" href="#sessions">' + ICON.cal + "Voir les " + plural(ss.length, "date", "dates") + "</a>" : "") +
        '<a class="btn btn-wa" href="' + esc(waLink(formationMsg(f.name))) + '" target="_blank" rel="noopener" data-label="Formation : ' + esc(f.name) + '">' + ICON.wa + "Demander le programme</a>" +
        '<button class="btn btn-ghost fav-big" type="button" data-fav="' + f.slug + '" aria-pressed="' + favs.has(f.slug) + '">' + ICON.heart + "<span>Favori</span></button></div>" +
    "</div></section>" +
    '<div class="wrap fiche-grid">' +
      '<div class="fiche-main">' +
        '<section id="sessions" class="fsec"><h2>Prochaines sessions</h2>' +
          (ss.length ? '<ul class="srows">' + ss.map(s => sessionRow(s, { noLink: true, extra: s.places > 0 ? '<a class="btn btn-ghost sm" href="' + insURL(f, s) + '">S’inscrire</a>' : "", badge: (s.places > 0 && s.places <= 3) || (s.lim >= TODAY && daysUntil(s.lim) <= 14) ? deadlineBadge(s) : "" })).join("") + "</ul>"
            : '<div class="nosession"><p>Aucune session n’est programmée pour le moment. Cette formation peut aussi être organisée sur demande, en groupe ou en individuel.</p>' +
              '<a class="btn btn-wa" href="' + esc(waLink("Bonjour Gysma Santé,\n" + intro() + "Je souhaite être prévenu(e) de la prochaine session de la formation : " + f.name + ".")) +
              '" target="_blank" rel="noopener" data-label="Alerte prochaine date : ' + esc(f.name) + '">' + ICON.wa + "Être prévenu(e) de la prochaine date</a></div>") +
        "</section>" +
        '<section class="fsec"><h2>Programme</h2><ol class="prog">' + fi.programme.map(p => "<li>" + esc(p) + "</li>").join("") + "</ol></section>" +
        '<section class="fsec faq"><h2>Questions fréquentes</h2>' + faq.map(([q, a]) => "<details><summary>" + esc(q) + '</summary><div class="faq-a"><p>' + esc(a) + "</p></div></details>").join("") + "</section>" +
      "</div>" +
      '<aside class="fiche-side"><div class="side-card">' +
        "<h2>L’essentiel</h2><dl>" +
          "<dt>Durée</dt><dd>" + esc(duree) + "</dd>" +
          "<dt>Niveau</dt><dd>" + LEVELS[f.level] + "</dd>" +
          "<dt>Prérequis</dt><dd>" + esc(fi.prerequis) + "</dd>" +
          "<dt>Certificat délivré</dt><dd>" + esc(fi.certificat) + "</dd>" +
          "<dt>Établissement</dt><dd>" + etabChip(f.etab) + '<small class="muted">' + esc(e.desc) + "</small></dd>" +
          (ss[0] ? "<dt>À partir de</dt><dd><strong class=\"price\">" + fmtPrice(ss.slice().sort((a, b) => a.prix - b.prix)[0]) + "</strong></dd>" : "") +
        "</dl>" +
        '<a class="btn btn-lime block" href="' + insURL(f) + '">S’inscrire en ligne</a>' +
        '<a class="btn btn-wa block" href="' + esc(waLink(formationMsg(f.name))) + '" target="_blank" rel="noopener" data-label="Formation : ' + esc(f.name) + '">' + ICON.wa + "Écrire à un conseiller</a>" +
      "</div></aside>" +
    "</div>" +
    '<section class="related"><div class="wrap"><h2>Dans la même catégorie</h2><ul class="rel-list">' +
      related.map(x => { const n = sessionsOf(x)[0];
        return '<li><a href="' + ficheURL(x) + '"><strong>' + esc(x.name) + "</strong><span>" + (n ? "Prochaine session : " + fmtShort(n.d) + ", " + esc(n.ville) : "Sur demande") + "</span>" + ICON.arrow + "</a></li>"; }).join("") +
    "</ul></div></section>";

  addLD({ "@context": "https://schema.org", "@type": "Course", name: f.name, description: fi.description,
    provider: { "@type": "EducationalOrganization", name: e.nom, sameAs: SITE_URL },
    hasCourseInstance: ss.map(s => ({ "@type": "CourseInstance", courseMode: "Onsite", startDate: s.date, endDate: s.fin || s.date,
      location: { "@type": "Place", name: e.nom + " " + s.ville, address: { "@type": "PostalAddress", addressLocality: s.ville, addressCountry: "MA" } },
      offers: { "@type": "Offer", price: s.prix, priceCurrency: "MAD", availability: s.places > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut" } })) });
  const faqLD = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  addLD(faqLD);
}

/* ================= ESPACE MEMBRE ================= */
function icsFor(s) {
  const d = x => x.getFullYear() + String(x.getMonth() + 1).padStart(2, "0") + String(x.getDate()).padStart(2, "0");
  const end = new Date(s.f.getFullYear(), s.f.getMonth(), s.f.getDate() + 1);
  const lim = s.lim >= TODAY ? "\\nDate limite d’inscription : " + fmtShort(s.lim) : "";
  const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gysma Santé//Calendrier//FR", "BEGIN:VEVENT",
    "UID:" + s.id + "@gysma-sante", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART;VALUE=DATE:" + d(s.d), "DTEND;VALUE=DATE:" + d(end),
    "SUMMARY:" + s.titre.replace(/[,;]/g, "\\$&") + " (Gysma Santé)", "LOCATION:" + s.ville + "\\, Maroc",
    "DESCRIPTION:" + ETABLISSEMENTS[s.etab].nom + " · " + fmtPrice(s).replace(/ /g, " ") + lim,
    "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", "DESCRIPTION:Formation dans 3 jours", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(txt);
}

function initMember() {
  const signup = $("#m-signup"), dash = $("#m-dash"), form = $("#m-form");
  const founderOpen = new Date(FOUNDER_DEADLINE) > new Date();
  $("#m-villes").innerHTML = VILLES.map(v => '<option value="' + esc(v) + '">').join("");
  if (!founderOpen) $$(".founder-only").forEach(x => x.hidden = true);

  function showForm(edit) {
    const m = getMember() || {};
    signup.hidden = false; dash.hidden = true;
    $("#m-title").textContent = edit ? "Modifier mon profil" : "Créer mon espace membre";
    $("#m-submit span").textContent = edit ? "Enregistrer" : "Créer mon espace";
    ["nom", "profil", "specialite", "ville", "tel"].forEach(k => form.elements[k].value = m[k] || "");
    $("#m-notify-row").hidden = !!edit;
    $("#m-cancel").hidden = !edit;
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = k => form.elements[k].value.trim();
    const err = $("#m-err");
    if (!v("nom") || !v("profil") || !v("ville") || v("tel").replace(/\D/g, "").length < 9) { err.hidden = false; return; }
    err.hidden = true;
    const old = getMember();
    const m = { nom: v("nom"), profil: v("profil"), specialite: v("specialite"), ville: v("ville"), tel: v("tel"),
      since: old ? old.since : Date.now(), fondateur: old ? old.fondateur : founderOpen };
    store.set("member", m);
    if (!old) sendDemande({ type: "membre", message: m.fondateur ? "Inscription espace membre (offre membre fondateur)" : "Inscription espace membre" });
    $$(".nav-member").forEach(a => a.textContent = "Mon espace");
    if (!old && form.elements.notify.checked) {
      openWA("Bonjour Gysma Santé,\nJe viens de créer mon espace membre" + (m.fondateur ? " (offre membre fondateur)" : "") + ".\n" +
        "• Nom : " + m.nom + "\n• Profil : " + m.profil + (m.specialite ? " – " + m.specialite : "") + "\n• Ville : " + m.ville + "\n• Téléphone : " + m.tel +
        "\n\nMerci de me tenir informé(e) des prochaines sessions.", "Inscription espace membre");
    }
    renderDash();
    scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });
  $("#m-cancel").onclick = renderDash;

  function renderDash() {
    const m = getMember();
    if (!m) return showForm(false);
    signup.hidden = true; dash.hidden = false;
    $("#d-name").textContent = m.nom.split(" ")[0];
    $("#d-profile").textContent = [m.profil + (m.specialite ? " – " + m.specialite : ""), m.ville, m.tel].join(" · ");
    $("#d-founder").hidden = !m.fondateur;

    // Favoris
    const favList = [...favs].map(s => BY_SLUG.get(s)).filter(Boolean);
    $("#d-fav-n").textContent = favList.length;
    $("#d-fav").innerHTML = favList.length ? favList.map(f => { const n = sessionsOf(f)[0];
      return '<li class="dl-item"><div><a href="' + ficheURL(f) + '"><strong>' + esc(f.name) + "</strong></a><span>" +
        (n ? ICON.cal + "Prochaine session : " + fmtShort(n.d) + ", " + esc(n.ville) : "Pas encore de date : sur demande") + "</span></div>" + favBtn(f) + "</li>"; }).join("")
      : '<li class="dl-empty">Touchez le cœur ' + ICON.heart + ' d’une formation pour la retrouver ici. <a href="index.html#formations">Parcourir le catalogue</a></li>';

    // Rappels : sessions suivies + sessions des formations favorites
    const remList = UPCOMING.filter(s => rems.has(s.id) || favs.has(s.fm.slug));
    $("#d-rem-n").textContent = remList.length;
    $("#d-rem").innerHTML = remList.length ? remList.map(s => {
      const n = daysUntil(s.d);
      const when = n <= 0 ? "En cours" : n === 1 ? "Demain" : "Dans " + n + " jours";
      const why = rems.has(s.id) ? "" : '<span class="badge soft">Formation favorite</span>';
      const limTxt = s.lim >= TODAY ? '<span class="lim">Inscriptions jusqu’au ' + fmtShort(s.lim) + "</span>" : "";
      return sessionRow(s, { badge: '<span class="badge">' + when + "</span>" + why + limTxt,
        extra: '<a class="ico-btn" href="' + icsFor(s) + '" download="' + s.id + '.ics" title="Ajouter à mon agenda" aria-label="Ajouter ' + esc(s.titre) + ' à mon agenda">' + ICON.cal + "</a>" });
    }).join("") : '<li class="dl-empty">Touchez la cloche ' + ICON.bell + ' d’une session pour être rappelé(e) ici. <a href="calendrier.html">Ouvrir le calendrier</a></li>';

    // Historique
    const hist = store.get("hist", []);
    $("#d-hist-n").textContent = hist.length;
    const dt = t => { const d = new Date(t); return d.getDate() + " " + MOIS_C[d.getMonth()] + " " + d.getFullYear() + ", " + String(d.getHours()).padStart(2, "0") + "h" + String(d.getMinutes()).padStart(2, "0"); };
    $("#d-hist").innerHTML = hist.length ? hist.map(h => '<li class="dl-item"><div><strong>' + esc(h.label) + "</strong><span>" + ICON.wa + "Envoyée le " + dt(h.t) + "</span></div>" +
      (h.msg ? '<a class="btn btn-ghost sm" href="' + esc(waLink(h.msg)) + '" target="_blank" rel="noopener" data-label="' + esc("Relance : " + h.label) + '">Renvoyer</a>' : "") + "</li>").join("")
      : '<li class="dl-empty">Vos demandes envoyées sur WhatsApp depuis ce site apparaîtront ici.</li>';
    syncToggles();
  }
  $("#d-edit").onclick = () => showForm(true);
  $("#d-logout").onclick = () => {
    if (!confirm("Effacer votre profil, vos favoris, vos rappels et votre historique de cet appareil ?")) return;
    ["member", "fav", "rem", "hist"].forEach(k => store.del(k));
    favs.clear(); rems.clear();
    $$(".nav-member").forEach(a => a.textContent = "Espace membre");
    showForm(false);
  };
  document.addEventListener("gs:change", renderDash);
  renderDash();
}

/* ================= ACTUALITÉS ================= */
const TAGS = { techniques: "Techniques", reglementation: "Réglementation", conseils: "Conseils" };
function renderArticles() {
  const grid = $(".news-grid");
  if (!grid || !Array.isArray(ARTICLES)) return;
  const arrow = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const safeHref = h => /^(https?:|mailto:|tel:|[a-z0-9-]+\.html|#)/i.test(h) ? h : "#";
  grid.innerHTML = ARTICLES.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(a => {
    const d = a.date ? parseD(a.date) : null;
    const paras = String(a.corps || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
      .map(p => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("");
    return '<article class="news-card" id="' + esc(a.id || slugify(a.titre || "")) + '" data-tag="' + esc(a.tag || "") + '">' +
      '<p class="news-meta"><span class="tag n-' + esc(a.tag || "") + '">' + esc(TAGS[a.tag] || a.tag || "") + "</span>" +
      (d ? '<time datetime="' + esc(a.date) + '">' + d.getDate() + " " + MOIS[d.getMonth()] + " " + d.getFullYear() + "</time>" : "") + "</p>" +
      "<h2>" + esc(a.titre || "") + "</h2>" + (a.chapo ? '<p class="chapo">' + esc(a.chapo) + "</p>" : "") +
      '<details><summary>Lire l’article</summary><div class="news-body">' + paras +
      (a.note ? '<p class="note">' + esc(a.note) + "</p>" : "") +
      (a.lien ? '<p><a class="link-arrow" href="' + esc(safeHref(a.lien)) + '">' + esc(a.lienTexte || "En savoir plus") + " " + arrow + "</a></p>" : "") +
      "</div></details></article>";
  }).join("");
}
function initNews() {
  renderArticles();
  const btns = $$(".ntag"), arts = $$(".news-card");
  btns.forEach(b => b.onclick = () => {
    btns.forEach(x => x.setAttribute("aria-pressed", x === b));
    arts.forEach(a => a.hidden = b.dataset.tag !== "all" && a.dataset.tag !== b.dataset.tag);
  });
  // Ouvre l'article ciblé par l'ancre (#article)
  const target = location.hash && $(location.hash);
  if (target) { const d = $("details", target); if (d) d.open = true; }
}

/* ---------- Inscription en ligne ---------- */
function initInscription() {
  const form = $("#ins-form"), selF = $("#i-formation"), selS = $("#i-session");
  const qs = new URLSearchParams(location.search);
  CATALOGUE.forEach(g => {
    const og = document.createElement("optgroup"); og.label = g.title;
    g.items.forEach(n => { const o = document.createElement("option"); o.value = o.textContent = n; og.appendChild(o); });
    selF.appendChild(og);
  });
  $("#i-villes").innerHTML = VILLES.map(v => '<option value="' + esc(v) + '">').join("");
  const m = getMember();
  if (m) { form.elements.nom.value = m.nom || ""; form.elements.tel.value = m.tel || ""; form.elements.ville.value = m.ville || "";
    form.elements.profil.value = m.profil ? m.profil + (m.specialite ? " – " + m.specialite : "") : ""; }
  const sessionText = s => cap(fmtRange(s)) + " · " + s.ville + (s.titre !== s.formation ? " · " + s.titre : "") + " · " + fmtPrice(s);
  function fill() {
    const f = BY_NAME.get(selF.value);
    const ss = f ? sessionsOf(f).filter(s => s.places > 0) : [];
    selS.innerHTML = '<option value="">' + (ss.length ? "Pas de préférence : proposez-moi une date" : "Pas encore de date : prévenez-moi de la prochaine") + "</option>" +
      ss.map(s => '<option value="' + esc(sessionText(s)) + '" data-id="' + s.id + '">' + esc(sessionText(s)) + "</option>").join("");
    $("#ins-recap").innerHTML = f ? "<h2>" + esc(f.name) + '</h2><p class="muted" style="margin:0 0 10px">' + esc(f.catTitle) + " · " + LEVELS[f.level] + "</p>" + etabChip(f.etab) +
      (ss[0] ? '<p style="margin:12px 0 0">Prochaine session : <b>' + esc(fmtShort(ss[0].d)) + "</b>, " + esc(ss[0].ville) + "<br>À partir de <b>" + fmtPrice(ss.slice().sort((a, b) => a.prix - b.prix)[0]) + "</b></p>" : "") +
      '<p style="margin:12px 0 0"><a class="link-arrow" href="' + ficheURL(f) + '">Programme et détails ' + ICON.arrow + "</a></p>"
      : "<h2>Choisissez votre formation</h2><p class=\"muted\" style=\"margin:0\">" + FORMATIONS.length + " formations en médico-esthétique, santé et bien-être.</p>";
  }
  const f0 = BY_SLUG.get(qs.get("f"));
  if (f0) { selF.value = f0.name; $("#ins-title").textContent = "Inscription : " + f0.name; document.title = "Inscription : " + f0.name + " | Gysma Santé"; }
  fill();
  if (qs.get("s")) { const o = $('option[data-id="' + CSS.escape(qs.get("s")) + '"]', selS); if (o) selS.value = o.value; }
  selF.onchange = fill;
  // Début d'inscription : une seule fois, au premier champ rempli
  let started = false;
  form.addEventListener("input", () => { if (!started) { started = true; track("InitiateCheckout", { content_name: selF.value || undefined }); } });
  // Aperçu et réduction de la photo (900 px max) avant envoi
  let photo = null;
  $("#i-photo").onchange = e => {
    const file = e.target.files[0]; photo = null;
    const prev = $("#i-prev"); prev.style.backgroundImage = ""; prev.classList.remove("has");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast("Choisissez une photo JPG ou PNG."); e.target.value = ""; return; }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => { photo = b || file; prev.style.backgroundImage = "url(" + c.toDataURL("image/jpeg", .7) + ")"; prev.classList.add("has"); }, "image/jpeg", .85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("Cette image ne peut pas être lue : essayez une autre photo."); e.target.value = ""; };
    img.src = url;
  };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const el = form.elements, err = $("#i-err");
    const bad = [];
    const need = (k, ok) => { el[k].setAttribute("aria-invalid", ok ? "false" : "true"); if (!ok) bad.push(k); };
    need("formation", !!el.formation.value); need("nom", el.nom.value.trim().length > 1);
    need("tel", el.tel.value.replace(/\D/g, "").length >= 9); need("ville", !!el.ville.value.trim());
    if (el.email.value.trim()) need("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim()));
    if (!el.accord.checked) bad.push("accord");
    if (bad.length) {
      err.textContent = bad.includes("accord") && bad.length === 1 ? "Cochez la case d’accord pour envoyer votre demande." : "Vérifiez les champs en rouge : formation, nom, téléphone (au moins 9 chiffres) et ville sont obligatoires.";
      err.hidden = false; (el[bad[0]] || el.accord).focus(); return;
    }
    err.hidden = true;
    const fd = new FormData(form);
    fd.delete("photo"); if (photo) fd.append("photo", photo, "photo.jpg");
    const btn = $("#i-submit"); btn.disabled = true; btn.textContent = "Envoi en cours…";
    try {
      const r = await fetch("api/inscription.php", { method: "POST", body: fd }).then(x => x.json());
      if (!r.ok) throw new Error(r.error || "Envoi impossible.");
      track("CompleteRegistration", { content_name: el.formation.value, status: "preinscription" });
      const prenom = el.nom.value.trim().split(/\s+/)[0];
      if (!getMember()) store.set("member", { nom: el.nom.value.trim(), profil: el.profil.value.trim(), specialite: "", ville: el.ville.value.trim(), tel: el.tel.value.trim(), since: Date.now(), fondateur: false });
      $("#d-prenom").textContent = prenom; $("#d-formation").textContent = el.formation.value; $("#d-ref").textContent = r.ref;
      const msg = "Bonjour Gysma Santé,\nJe viens d’envoyer ma demande d’inscription en ligne (réf. " + r.ref + ").\n• Formation : " + el.formation.value +
        (el.session.value ? "\n• Session : " + el.session.value : "") + "\n• Nom : " + el.nom.value.trim() + "\n• Ville : " + el.ville.value.trim() + "\n\nMerci de me confirmer ma place.";
      const wa = $("#d-wa"); wa.href = waLink(msg); wa.dataset.label = "Confirmation d’inscription : " + el.formation.value;
      logRequest("Inscription en ligne : " + el.formation.value, msg);
      form.hidden = true; const done = $("#ins-done"); done.hidden = false; done.focus();
      scrollTo({ top: done.getBoundingClientRect().top + scrollY - 100, behavior: reduceMotion ? "auto" : "smooth" });
    } catch (x) {
      err.textContent = (location.protocol === "file:" ? "L’envoi ne fonctionne que sur le site en ligne. " : "") + x.message + " Vous pouvez aussi nous écrire sur WhatsApp.";
      err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = "Envoyer ma demande d’inscription"; }
  });
}

/* ---------- Démarrage ---------- */
({ home: initHome, calendrier: initCalendar, formation: initFormation, membre: initMember, actualites: initNews, inscription: initInscription }[PAGE] || (() => {}))();
syncToggles();
})();
