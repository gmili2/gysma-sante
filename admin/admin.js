/* Gysma Santé : espace admin (clients, demandes, contenu du site). */
(() => {
"use strict";

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slugify = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const NB = " ";
const money = n => (+n || 0).toLocaleString("fr-FR").replace(/\s/g, NB) + NB + "DH";
const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const parseD = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtD = s => { if (!s) return ""; const d = parseD(s); return d.getDate() + " " + MOIS_C[d.getMonth()] + " " + d.getFullYear(); };
const fmtTs = ts => { const d = new Date(ts * 1000); return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); };
const ago = ts => {
  const s = Date.now() / 1000 - ts;
  if (s < 60) return "à l’instant"; if (s < 3600) return "il y a " + Math.floor(s / 60) + " min";
  if (s < 86400) return "il y a " + Math.floor(s / 3600) + " h"; if (s < 86400 * 7) return "il y a " + Math.floor(s / 86400) + " j";
  return fmtTs(ts).split(" · ")[0];
};
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const waNum = t => { let d = String(t || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1); return d; };
const waHref = (t, msg) => "https://wa.me/" + waNum(t) + (msg ? "?text=" + encodeURIComponent(msg) : "");

const STATUTS = { nouveau: "Préinscrit", contacte: "Contacté", attente: "En attente", inscrit: "Inscrit", termine: "Terminé", refuse: "Refusé", perdu: "Abandon" };
const ST_COLORS = { nouveau: "#E08A2E", contacte: "#2B4C9B", attente: "#6B3FA0", inscrit: "#1F7A57", termine: "#6C8C7C", refuse: "#B83A22", perdu: "#B5B5B5" };
const TYPES_D = { inscription: "Inscription en ligne", formulaire: "Formulaire", membre: "Espace membre", clic: "Clic WhatsApp" };
const ETABS = { gysma: "Gysma Santé", ibnsina: "Institut Ibn Sina", larmen: "École de Santé Larmen" };
const SESSION_TYPES = { certification: "Certification", atelier: "Atelier pratique", masterclass: "Masterclass", stage: "Stage en cabinet" };
const NIVEAUX = { debutant: "Débutant", avance: "Avancé" };
const TAGS = { techniques: "Techniques", reglementation: "Réglementation", conseils: "Conseils" };

const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.8.3 5 2.7 5 5.8"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  group: '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="9" r="2.2"/><circle cx="19" cy="9" r="2.2"/><path d="M6.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5M1.5 18c0-2 1.6-3.8 3.6-4M22.5 18c0-2-1.6-3.8-3.6-4"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 22l5-2.6 5 2.6-1.5-8.5"/>',
  box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6l2-8H6.6"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  phone: '<path d="M5 3.5h3.5l1.6 4.2-2.2 1.4a11 11 0 006 6l1.4-2.2 4.2 1.6V18a2 2 0 01-2 2A16.5 16.5 0 013 5.5a2 2 0 012-2z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'
};
const svg = (k, s = 18) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + ICONS[k] + "</svg>";

function toast(msg, bad) {
  const t = $("#toast");
  t.textContent = msg; t.classList.toggle("bad", !!bad); t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, bad ? 5000 : 2600);
}

/* ---------- API ---------- */
let CSRF = "";
async function api(action, { body, query, method } = {}) {
  const url = "../api/admin.php?a=" + action + (query ? "&" + new URLSearchParams(query) : "");
  const opt = { method: method || (body ? "POST" : "GET"), headers: { "X-CSRF": CSRF }, credentials: "same-origin" };
  if (body) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  let r, j;
  try { r = await fetch(url, opt); j = await r.json(); }
  catch { throw new Error("Connexion au serveur impossible."); }
  if (r.status === 401 && action !== "login") { showLogin(); throw new Error(j.error || "Session expirée."); }
  if (!j.ok) throw new Error(j.error || "Erreur.");
  return j;
}
const run = async (p, okMsg) => { try { const r = await p; if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message, true); throw e; } };

function upload(file, kind, onProgress) {
  return new Promise((resolve, reject) => {
    const fd = new FormData(); fd.append("file", file); fd.append("kind", kind);
    const x = new XMLHttpRequest();
    x.open("POST", "../api/admin.php?a=upload");
    x.setRequestHeader("X-CSRF", CSRF);
    x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* */ }
      if (x.status === 413) return reject(new Error("Fichier trop lourd pour le serveur."));
      j.ok ? resolve(j) : reject(new Error(j.error || "Échec de l’envoi (" + x.status + ").")); };
    x.onerror = () => reject(new Error("Envoi interrompu : vérifiez la connexion."));
    x.send(fd);
  });
}

/* ---------- État ---------- */
const S = { content: null, view: "", params: new URLSearchParams() };
async function loadContent() { S.content = (await api("content")).content; }
async function saveContent(key, msg) {
  await run(api("content.save", { body: { key, value: S.content[key] } }), msg || "Enregistré : le site est à jour.");
}

/* ---------- Connexion ---------- */
function showLogin() { $("#app").hidden = true; $("#login").hidden = false; setTimeout(() => $("#login-pw").focus(), 50); }
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("#login-err"); err.hidden = true;
  try {
    const r = await api("login", { body: { password: $("#login-pw").value } });
    CSRF = r.csrf; $("#login-pw").value = ""; start();
  } catch (x) { err.textContent = x.message; err.hidden = false; }
});
$("#logout").onclick = async () => { await api("logout", { body: {} }).catch(() => {}); CSRF = ""; showLogin(); };

async function start() {
  $("#login").hidden = true; $("#app").hidden = false;
  try { await loadContent(); } catch (e) { toast(e.message, true); return; }
  route();
  refreshBadge();
}
async function refreshBadge() {
  try { const d = await api("dashboard"); const b = $("#nav-atraiter"); b.textContent = d.aTraiter; b.hidden = !d.aTraiter; return d; } catch { return null; }
}

/* ---------- Navigation ---------- */
$$("#nav a").forEach(a => a.insertAdjacentHTML("afterbegin", svg(a.dataset.ico)));
const VIEWS = {};
const TITLES = { tableau: "Tableau de bord", demandes: "Demandes", clients: "Étudiants", groupes: "Groupes et présences", paiements: "Paiements", certificats: "Certificats",
  stock: "Produits et stock", ventes: "Ventes",
  saisie: "Saisie intelligente",
  appels: "Appels",
  formations: "Formations", sessions: "Sessions",
  videos: "Vidéos", avis: "Avis vocaux", articles: "Actualités", reglages: "Réglages" };
function route() {
  const [v0, qs] = (location.hash.slice(1) || "tableau").split("?");
  const v = v0; S.params = new URLSearchParams(qs || "");
  const name = VIEWS[v] ? v : "tableau";
  S.view = name;
  $$("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + name));
  $("#page-title").textContent = TITLES[name];
  document.title = TITLES[name] + " · Admin Gysma Santé";
  $("#top-actions").innerHTML = "";
  $$("dialog[open]").forEach(d => d.close());   // une fenêtre ouverte ne survit pas au changement de page
  $("#view").onclick = null; $("#view").onchange = null; $("#view").oninput = null;
  $("#side").classList.remove("open"); $("#menu-btn").setAttribute("aria-expanded", "false");
  VIEWS[name]($("#view"));
  scrollTo(0, 0);
}
addEventListener("hashchange", () => { if (!$("#app").hidden) route(); });
$("#menu-btn").onclick = () => { const o = $("#side").classList.toggle("open"); $("#menu-btn").setAttribute("aria-expanded", o); };
const topActions = html => { $("#top-actions").innerHTML = html; };

/* ---------- Fenêtre d'édition générique ---------- */
const modal = $("#modal");
modal.addEventListener("click", e => { if (e.target === modal || e.target.closest("[data-close]")) modal.close(); });
function openModal(title, bodyHTML, footHTML) {
  if (modal.open) modal.close();
  $("#modal-title").textContent = title;
  $("#modal-body").innerHTML = bodyHTML;
  $("#modal-foot").innerHTML = footHTML;
  modal.showModal();
  const first = $("#modal-body input:not([type=hidden]):not([type=file]), #modal-body select, #modal-body textarea");
  if (first && matchMedia("(min-width:700px)").matches) first.focus();
  return $("#modal-form");
}
$("#modal-form").addEventListener("submit", e => {   // Entrée dans un champ = Enregistrer (et pas fermer)
  e.preventDefault();
  const p = $("#modal-foot .primary"); if (p && !p.disabled) p.click();
});
// Confirmation dans une petite fenêtre à part (peut s'ouvrir par-dessus une fiche)
function confirmBox(msg, okLabel = "Supprimer") {
  return new Promise(res => {
    const d = document.createElement("dialog");
    d.className = "modal"; d.style.width = "min(420px, calc(100% - 24px))";
    d.innerHTML = '<div class="modal-card"><div class="modal-body"><p style="margin:0">' + esc(msg) + "</p></div>" +
      '<footer><button type="button" class="btn" data-no>Annuler</button><button type="button" class="btn danger" data-yes>' + esc(okLabel) + "</button></footer></div>";
    document.body.appendChild(d);
    let v = false;
    d.addEventListener("click", e => { if (e.target.closest("[data-yes]")) { v = true; d.close(); } else if (e.target === d || e.target.closest("[data-no]")) d.close(); });
    d.addEventListener("close", () => { d.remove(); res(v); });
    d.showModal();
  });
}

/* Champs : { k, label, type, options, hint, full, req, kind } */
function fieldHTML(f, v) {
  const id = "fd-" + f.k.replace(/\W/g, "_");
  const hint = f.hint ? '<span class="hint">' + esc(f.hint) + "</span>" : "";
  const cls = f.full || ["textarea", "lines", "faq", "file"].includes(f.type) ? ' class="full"' : "";
  const req = f.req ? " required" : "";
  if (f.type === "check") return '<label class="check' + (f.full ? " full" : "") + '"><input type="checkbox" name="' + f.k + '"' + (v ? " checked" : "") + "> " + esc(f.label) + "</label>";
  if (f.type === "file") {
    const prev = v ? previewHTML(f.kind, v) : "";
    return "<div" + cls + '><label for="' + id + '"><span>' + esc(f.label) + hint + '</span></label><div class="file" data-kind="' + f.kind + '">' +
      '<input type="hidden" name="' + f.k + '" value="' + esc(v || "") + '">' +
      '<div class="file-prev">' + prev + "</div>" +
      '<div class="file-row"><input type="file" id="' + id + '" accept="' + ({ video: "video/mp4,video/quicktime,video/webm", avis: "audio/*,.m4a,.ogg,.opus,.mp3", image: "image/jpeg,image/png,image/webp" }[f.kind]) + '">' +
      (v ? '<button type="button" class="linkbtn" data-clear>Retirer</button>' : "") + "</div>" +
      '<div class="prog" hidden><i></i></div><span class="file-cur">' + esc(v || "Aucun fichier") + "</span></div></div>";
  }
  let input;
  if (f.type === "select") {
    const opts = typeof f.options === "function" ? f.options() : f.options;
    input = '<select id="' + id + '" name="' + f.k + '"' + req + ">" + (f.empty !== undefined ? '<option value="">' + esc(f.empty) + "</option>" : "") +
      opts.map(o => o.group ? '<optgroup label="' + esc(o.group) + '">' + o.items.map(([ov, ol]) => '<option value="' + esc(ov) + '"' + (String(ov) === String(v ?? "") ? " selected" : "") + ">" + esc(ol) + "</option>").join("") + "</optgroup>"
        : '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v ?? "") ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>";
  } else if (["textarea", "lines", "faq"].includes(f.type)) {
    const val = f.type === "lines" ? (v || []).join("\n") : f.type === "faq" ? (v || []).map(p => p[0] + " | " + p[1]).join("\n") : (v || "");
    input = '<textarea id="' + id + '" name="' + f.k + '" rows="' + (f.rows || 4) + '"' + req + ">" + esc(val) + "</textarea>";
  } else {
    const t = { number: "number", date: "date", time: "time", datetime: "datetime-local", email: "email", tel: "tel" }[f.type] || "text";
    input = '<input id="' + id + '" type="' + t + '" name="' + f.k + '" value="' + esc(v ?? "") + '"' + req +
      (f.list ? ' list="' + f.list + '"' : "") + (f.type === "number" ? ' min="0" step="' + (f.step || 1) + '"' : "") + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : "") + ">";
  }
  return "<label" + cls + ' for="' + id + '"><span>' + esc(f.label) + hint + "</span>" + input + "</label>";
}
function previewHTML(kind, src) {
  const u = /^https?:/i.test(src) ? src : "../" + src;
  if (kind === "video") return '<video src="' + esc(u) + '" controls preload="metadata" playsinline></video>';
  if (kind === "avis") return '<audio src="' + esc(u) + '" controls preload="none"></audio>';
  return '<img src="' + esc(u) + '" alt="">';
}
function formFields(fields, obj) { return '<div class="fields">' + fields.map(f => fieldHTML(f, obj[f.k])).join("") + "</div>"; }
function readFields(form, fields, base) {
  const o = Object.assign({}, base);
  fields.forEach(f => {
    const el = form.elements[f.k]; if (!el) return;
    let v;
    if (f.type === "check") v = el.checked;
    else if (f.type === "number") v = el.value === "" ? "" : Number(el.value);
    else if (f.type === "lines") v = el.value.split("\n").map(s => s.trim()).filter(Boolean);
    else if (f.type === "faq") v = el.value.split("\n").map(s => s.split("|")).filter(p => p.length >= 2 && p[0].trim())
      .map(p => [p[0].trim(), p.slice(1).join("|").trim()]);
    else v = el.value.trim();
    if (v === "" || v === false || (Array.isArray(v) && !v.length)) delete o[f.k]; else o[f.k] = v;
  });
  return o;
}
function missing(form, fields) {
  const f = fields.find(f => f.req && !String(form.elements[f.k]?.value || "").trim());
  if (f) { toast("Champ obligatoire : " + f.label, true); form.elements[f.k]?.focus(); return true; }
  return false;
}

/* Envoi de fichier dans un formulaire : remplit le champ caché, plus durée et aperçu si possible */
function wireFiles(form, onMeta) {
  $$(".file", form).forEach(box => {
    const kind = box.dataset.kind, hidden = $("input[type=hidden]", box), inp = $("input[type=file]", box);
    const prog = $(".prog", box), bar = $(".prog i", box), cur = $(".file-cur", box);
    const clear = $("[data-clear]", box);
    if (clear) clear.onclick = () => { hidden.value = ""; $(".file-prev", box).innerHTML = ""; cur.textContent = "Aucun fichier"; clear.remove(); };
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      if (file.size > 95 * 1024 * 1024) { toast("Fichier trop lourd (" + Math.round(file.size / 1048576) + " Mo). Maximum : 95 Mo.", true); inp.value = ""; return; }
      const save = $("#modal-foot .primary"); if (save) save.disabled = true;
      prog.hidden = false; bar.style.width = "0";
      cur.textContent = "Envoi de " + file.name + "…";
      try {
        const meta = kind === "image" ? null : await mediaMeta(file, kind);
        const r = await upload(file, kind, p => { bar.style.width = Math.round(p * 100) + "%"; cur.textContent = "Envoi : " + Math.round(p * 100) + " %"; });
        hidden.value = r.path;
        $(".file-prev", box).innerHTML = previewHTML(kind, r.path);
        cur.textContent = r.path + " · " + (r.size / 1048576).toFixed(1) + " Mo";
        if (meta && onMeta) await onMeta(meta, kind);
        toast("Fichier envoyé.");
      } catch (e) { cur.textContent = "Échec : " + e.message; toast(e.message, true); }
      finally { prog.hidden = true; inp.value = ""; if (save) save.disabled = false; }
    };
  });
}
// Lit la durée (et, pour une vidéo, une image d'aperçu) directement dans le navigateur
function mediaMeta(file, kind) {
  return new Promise(res => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(kind === "video" ? "video" : "audio");
    el.preload = "metadata"; el.muted = true; el.playsInline = true; el.src = url;
    const fmt = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.round(s % 60) === 60 ? 59 : Math.round(s % 60)).padStart(2, "0") : "";
    const done = poster => { URL.revokeObjectURL(url); res({ duree: fmt(el.duration), poster }); };
    const timer = setTimeout(() => done(null), 8000);
    el.onerror = () => { clearTimeout(timer); done(null); };
    el.onloadedmetadata = () => {
      if (kind !== "video") { clearTimeout(timer); return done(null); }
      el.currentTime = Math.min(1.5, (el.duration || 2) / 2);
    };
    el.onseeked = () => {
      clearTimeout(timer);
      try {
        const w = Math.min(540, el.videoWidth || 540), h = Math.round(w * (el.videoHeight || 960) / (el.videoWidth || 540));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        c.getContext("2d").drawImage(el, 0, 0, w, h);
        c.toBlob(b => done(b), "image/jpeg", .75);
      } catch { done(null); }
    };
  });
}

/* ---------- Demandes ---------- */
function feedItem(x) {
  const who = x.nom || x.cnom || (x.tel ? x.tel : "Visiteur anonyme");
  const isClic = x.type === "clic";
  return '<li class="' + (+x.traitee ? "done" : "") + '" data-id="' + x.id + '">' +
    '<div><div class="who">' + esc(who) + (x.tel && x.nom ? ' <span class="muted small">' + esc(x.tel) + "</span>" : "") + "</div>" +
    '<div class="meta"><span class="pill t-' + esc(x.type) + '">' + esc(isClic ? (x.label || "Clic WhatsApp") : TYPES_D[x.type] || x.type) + "</span>" +
    "<span>" + ago(+x.ts) + "</span>" + (x.ville ? "<span>" + esc(x.ville) + "</span>" : "") +
    (x.statut ? '<span class="pill st-' + esc(x.statut) + '">' + esc(STATUTS[x.statut] || x.statut) + "</span>" : "") + "</div></div>" +
    '<div class="acts">' +
      (x.client_id ? '<button type="button" class="btn sm" data-open-client="' + x.client_id + '">Fiche client</button>' : "") +
      (x.tel ? '<a class="btn sm wa" href="' + esc(waHref(x.tel, "Bonjour " + (x.nom || "") + ", ")) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") +
      (!isClic ? '<button type="button" class="btn sm" data-done="' + (+x.traitee ? 0 : 1) + '">' + (+x.traitee ? "Rouvrir" : "Traitée ✓") + "</button>" : "") +
    "</div>" +
    ((x.formation || x.session) ? '<div class="what">' + (x.formation ? "<b>" + esc(x.formation) + "</b>" : "") + (x.session ? ' · <span class="muted">' + esc(x.session) + "</span>" : "") + "</div>" : "") +
    (x.message ? "<details><summary>" + (isClic ? "Message WhatsApp préparé" : "Message") + "</summary><pre>" + esc(x.message) + "</pre></details>" : "") +
    "</li>";
}
function wireFeed(root, reload) {
  root.onclick = async e => {
    const oc = e.target.closest("[data-open-client]");
    if (oc) return openClient(+oc.dataset.openClient, reload);
    const dn = e.target.closest("[data-done]");
    if (dn) {
      const li = dn.closest("li");
      await run(api("demande.update", { body: { id: +li.dataset.id, traitee: dn.dataset.done === "1" } }));
      refreshBadge();
      reload ? reload() : route();
    }
  };
}
VIEWS.demandes = async view => {
  const filters = [["atraiter", "À traiter"], ["inscription", "Inscriptions en ligne"], ["formulaire", "Formulaires"], ["membre", "Espace membre"], ["clic", "Clics WhatsApp"], ["", "Toutes"]];
  let cur = S.demFilter ?? "atraiter";
  view.innerHTML = '<div class="toolbar"><div class="chips" id="d-chips">' +
    filters.map(([k, l]) => '<button type="button" class="chip" data-f="' + k + '" aria-pressed="' + (k === cur) + '">' + l + "</button>").join("") + "</div></div>" +
    '<p class="muted small" style="margin:0">Les <b>inscriptions en ligne</b>, les <b>formulaires</b> et l’<b>espace membre</b> créent une fiche étudiant (préinscription). Les <b>clics WhatsApp</b> montrent ce qui intéresse les visiteurs ; ils sont rattachés à un client quand le visiteur a un espace membre.</p>' +
    '<ul class="feed" id="d-list"><li class="empty">Chargement…</li></ul>';
  const load = async () => {
    const r = await api("demandes", { query: { type: cur } });
    const list = $("#d-list");
    if (!list) return;
    list.innerHTML = r.demandes.length ? r.demandes.map(feedItem).join("") : '<li class="empty" style="display:block">' + (cur === "atraiter" ? "Tout est traité. 🎉" : "Aucune demande.") + "</li>";
  };
  $("#d-chips").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; cur = S.demFilter = b.dataset.f;
    $$("#d-chips .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); load(); };
  wireFeed($("#d-list"), load);
  load().catch(e => toast(e.message, true));
};

/* ---------- Tableau de bord ---------- */
VIEWS.tableau = async view => {
  view.innerHTML = '<p class="muted">Chargement…</p>';
  const d = await refreshBadge(); if (!d || S.view !== "tableau") return;
  const st = d.statuts, total = Object.values(st).reduce((a, b) => a + b, 0);
  const nPre = ["nouveau", "contacte", "attente"].reduce((n, k) => n + (st[k] || 0), 0);
  const nIns = (st.inscrit || 0) + (st.termine || 0);
  const days = []; const map = new Map(d.jours.map(j => [j.j, +j.n]));
  for (let i = 29; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const k = x.toISOString().slice(0, 10); days.push([k, map.get(k) || 0]); }
  const maxDay = Math.max(1, ...days.map(x => x[1]));
  const maxTop = Math.max(1, ...d.top.map(t => +t.n));
  view.innerHTML =
    '<div class="kpis">' +
      '<a class="kpi' + (d.aTraiter ? " alert" : "") + '" href="#demandes"><b>' + d.aTraiter + "</b><span>demandes à traiter</span></a>" +
      '<a class="kpi" href="#clients?tab=pre"><b>' + nPre + "</b><span>préinscriptions en cours</span></a>" +
      '<a class="kpi" href="#clients?tab=inscrits"><b>' + nIns + "</b><span>étudiants inscrits</span></a>" +
      '<a class="kpi" href="#groupes"><b>' + d.groupesActifs + "</b><span>groupes en cours</span></a>" +
      '<a class="kpi" href="#paiements"><b>' + money(d.payeMois) + "</b><span>encaissé ce mois-ci</span></a>" +
      '<a class="kpi" href="#paiements?tab=soldes"><b>' + money(d.reste) + "</b><span>reste à encaisser</span></a>" +
      '<a class="kpi" href="#groupes"><b>' + (d.tauxPresence === null ? "—" : d.tauxPresence + " %") + "</b><span>taux de présence</span></a>" +
      '<a class="kpi" href="#certificats"><b>' + d.certifsAttente + "</b><span>certificats en attente</span></a>" +
      (d.rappelsDus ? '<a class="kpi alert" href="#appels"><b>' + d.rappelsDus + "</b><span>rappel" + (d.rappelsDus > 1 ? "s" : "") + " à faire maintenant</span></a>" : "") +
      (d.nbProduits ? '<a class="kpi" href="#ventes"><b>' + money(d.ventesMois) + "</b><span>ventes de produits ce mois-ci</span></a>" +
        '<a class="kpi' + (d.stockBas.length ? " alert" : "") + '" href="#stock?filtre=bas"><b>' + d.stockBas.length + "</b><span>produit" + (d.stockBas.length > 1 ? "s" : "") + " à commander</span></a>" : "") +
    "</div>" +
    (d.seancesAujourdhui.length ? '<div class="card"><h2>Séances d’aujourd’hui</h2><ul class="bars">' + d.seancesAujourdhui.map(s =>
      '<li><span><b>' + esc(s.debut || "") + (s.fin ? "–" + esc(s.fin) : "") + "</b> · " + esc(s.gnom) + ' <span class="muted">· ' + esc(s.formation) + (s.formateur ? " · " + esc(s.formateur) : "") + "</span></span>" +
      '<a class="btn sm primary" href="#groupes?id=' + s.groupe_id + "&appel=" + s.id + '">Faire l’appel</a></li>').join("") + "</ul></div>" : "") +
    (d.stockBas.length ? '<div class="card"><div class="card-head"><h2>Stock bas : à commander</h2><a href="#stock?filtre=bas" class="small">Voir le stock</a></div><ul class="bars">' + d.stockBas.map(p =>
      "<li><span>" + esc(p.nom) + '</span><b class="' + (+p.stock <= 0 ? "moins" : "") + '">' + p.stock + " / alerte " + p.seuil + "</b></li>").join("") + "</ul></div>" : "") +
    '<div class="grid2">' +
      '<div class="card"><h2>Suivi des candidats</h2>' +
        (total ? '<div class="pipeline">' + Object.keys(STATUTS).filter(k => st[k]).map(k => '<span style="width:' + (st[k] / total * 100) + "%;background:" + ST_COLORS[k] + '" title="' + STATUTS[k] + " : " + st[k] + '"></span>').join("") + "</div>" +
          '<ul class="legend">' + Object.keys(STATUTS).map(k => '<li><i style="background:' + ST_COLORS[k] + '"></i>' + STATUTS[k] + " <b>" + (st[k] || 0) + "</b></li>").join("") + "</ul>"
          : '<p class="empty">Aucun candidat pour l’instant. Les inscriptions du site arriveront ici.</p>') + "</div>" +
      '<div class="card"><h2>Demandes des 30 derniers jours</h2><div class="spark">' +
        days.map(([k, n]) => '<span style="height:' + (n / maxDay * 100) + '%" title="' + fmtD(k) + " : " + n + '"></span>').join("") + "</div></div>" +
      '<div class="card"><h2>Formations les plus demandées <span class="muted small">(30 jours)</span></h2>' +
        (d.top.length ? '<ul class="bars">' + d.top.map(t => "<li><span>" + esc(t.formation) + "</span><b>" + t.n + '</b><i style="--w:' + (t.n / maxTop * 100) + '%"></i></li>').join("") + "</ul>"
          : '<p class="empty">Pas encore de données.</p>') + "</div>" +
      '<div class="card"><div class="card-head"><h2>Dernières demandes</h2><a href="#demandes" class="small">Tout voir</a></div>' +
        (d.recentes.length ? '<ul class="feed">' + d.recentes.slice(0, 5).map(feedItem).join("") + "</ul>" : '<p class="empty">Aucune demande pour l’instant.</p>') + "</div>" +
    "</div>";
  wireFeed(view);
};

/* ---------- Étudiants : préinscriptions, inscrits, fiche complète ---------- */
const NIVEAUX_ETUDES = ["Sans diplôme", "Niveau collège", "Niveau lycée", "Baccalauréat", "Bac +2", "Licence (Bac +3)", "Master (Bac +5)", "Doctorat"];
const CONNU = ["Facebook", "Instagram", "TikTok", "Google", "WhatsApp", "Bouche-à-oreille", "Ancien stagiaire", "Autre"];
const PAY = { paye: ["Payé", "st-inscrit"], partiel: ["Partiellement payé", "st-nouveau"], non: ["Non payé", "st-perdu"] };
const MODES = ["Espèces", "Virement", "Chèque", "Carte", "Autre"];
const PRES = { present: ["Présent", "p-ok", "✓"], absent: ["Absent", "p-ko", "✗"], retard: ["En retard", "p-late", "R"], excuse: ["Excusé", "p-exc", "E"] };
const CERT_TYPES = ["Attestation de formation", "Certificat de formation", "Attestation de stage", "Attestation de présence", "Diplôme"];
const rateOf = (np, na) => np + na ? Math.round(np / (np + na) * 100) : null;
const ratePill = (np, na) => { const r = rateOf(np, na); return r === null ? '<span class="muted small">—</span>' : '<span class="pill ' + (r >= 80 ? "st-inscrit" : r >= 60 ? "st-nouveau" : "st-refuse") + '">' + r + " %</span>"; };
const payPill = c => !c.montant && !c.paye ? '<span class="muted small">Montant à fixer</span>' : '<span class="pill ' + PAY[c.paiement][1] + '">' + PAY[c.paiement][0] + "</span>";
const initials = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase();
const photoURL = c => "../api/admin.php?a=photo&id=" + c.id + "&t=" + (c.updated || 0);
const avatar = (c, cls) => c.photo ? '<img class="avatar ' + (cls || "") + '" src="' + photoURL(c) + '" alt="" loading="lazy">' : '<span class="avatar ' + (cls || "") + '">' + esc(initials(c.nom)) + "</span>";
const stPill = s => '<span class="pill st-' + esc(s) + '">' + esc(STATUTS[s] || s) + "</span>";
const isPre = s => ["nouveau", "contacte", "attente"].includes(s);

let GROUPES = null;
async function loadGroupes(force) { if (!GROUPES || force) GROUPES = (await api("groupes")).groupes; return GROUPES; }
const groupeOptions = () => (GROUPES || []).filter(g => !+g.archive).map(g => [g.id, g.nom + " · " + g.formation]);

const ETU_FIELDS = () => [
  { k: "nom", label: "Nom complet", req: true }, { k: "tel", label: "Téléphone (WhatsApp)", type: "tel", ph: "06 12 34 56 78" },
  { k: "email", label: "E-mail", type: "email" }, { k: "cin", label: "CIN" },
  { k: "naissance", label: "Date de naissance", type: "date" }, { k: "sexe", label: "Sexe", type: "select", empty: "—", options: [["F", "Femme"], ["H", "Homme"]] },
  { k: "nationalite", label: "Nationalité" }, { k: "ville", label: "Ville", list: "dl-villes" },
  { k: "adresse", label: "Adresse", full: true },
  { k: "niveau", label: "Niveau d’études", type: "select", empty: "—", options: NIVEAUX_ETUDES.map(n => [n, n]) },
  { k: "profil", label: "Profession / profil" },
  { k: "formation", label: "Formation", type: "select", empty: "—", options: formationOptions },
  { k: "session", label: "Session souhaitée", type: "select", empty: "—", options: sessionOptions },
  { k: "groupe_id", label: "Groupe", type: "select", empty: "Aucun groupe", options: groupeOptions },
  { k: "statut", label: "Statut", type: "select", options: Object.entries(STATUTS) },
  { k: "montant", label: "Montant total de la formation (DH)", type: "number" },
  { k: "connu", label: "Nous a connus par", type: "select", empty: "—", options: CONNU.map(x => [x, x]) },
  { k: "notes", label: "Notes internes", type: "textarea", rows: 3, full: true }
];
function formationOptions() {
  const cats = S.content.settings.categories || [];
  return cats.map(c => ({ group: c.title, items: S.content.formations.filter(f => f.cat === c.id).map(f => [f.nom, f.nom]) }));
}
function sessionLabel(s) { return fmtD(s.date) + " · " + s.ville + " · " + (s.titre || s.formation); }
function sessionOptions() { return S.content.sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => [sessionLabel(s), sessionLabel(s)]); }
function villesDatalist() { return '<datalist id="dl-villes">' + (S.content.settings.villes || []).map(v => '<option value="' + esc(v) + '">').join("") + "</datalist>"; }
const formationsList = () => S.content.formations.map(f => f.nom).sort((a, b) => a.localeCompare(b, "fr"));

VIEWS.clients = async view => {
  await loadGroupes().catch(() => {});
  topActions('<a class="btn" href="../api/admin.php?a=clients.csv">⬇ <span>Export Excel</span></a><button type="button" class="btn primary" id="c-new">+ <span>Nouvel étudiant</span></button>');
  $("#c-new").onclick = () => openClient(0, load);
  const tabs = [["pre", "Préinscriptions"], ["inscrits", "Inscrits"], ["refuses", "Refusés / abandons"], ["", "Tous"]];
  let tab = S.params.get("tab") ?? S.etuTab ?? "pre", q = "", formation = "", groupe = S.params.get("groupe") || "", paiement = "";
  view.innerHTML = '<div class="toolbar"><div class="chips" id="c-tabs">' + tabs.map(([k, l]) => '<button type="button" class="chip" data-t="' + k + '" aria-pressed="' + (k === tab) + '">' + l + '<b data-n="' + k + '"></b></button>').join("") + "</div></div>" +
    '<div class="toolbar"><input type="search" class="search" id="c-q" placeholder="Rechercher : nom, téléphone, CIN, ville…">' +
    '<select id="c-f" class="fsel"><option value="">Toutes les formations</option>' + formationsList().map(n => '<option>' + esc(n) + "</option>").join("") + "</select>" +
    '<select id="c-g" class="fsel"><option value="">Tous les groupes</option><option value="aucun">Sans groupe</option>' + (GROUPES || []).map(g => '<option value="' + g.id + '"' + (String(g.id) === groupe ? " selected" : "") + ">" + esc(g.nom) + "</option>").join("") + "</select>" +
    '<select id="c-p" class="fsel"><option value="">Tous les paiements</option><option value="non">Non payé</option><option value="partiel">Partiellement payé</option><option value="paye">Payé</option></select></div>' +
    '<div class="table-wrap"><table><thead><tr><th>Étudiant</th><th>Formation · groupe</th><th>Statut</th><th>Paiement</th><th>Présence</th><th></th></tr></thead><tbody id="c-body"><tr><td colspan="6" class="empty">Chargement…</td></tr></tbody></table></div>';
  async function load() {
    const r = await api("clients", { query: { q, statut: tab, formation, groupe, paiement } });
    $$("[data-n]", view).forEach(b => { const n = r.counts[b.dataset.n]; b.textContent = n === undefined ? "" : n; });
    const body = $("#c-body"); if (!body) return;
    body.innerHTML = r.clients.length ? r.clients.map(c =>
      '<tr data-id="' + c.id + '"><td><div class="who-cell">' + avatar(c) + "<div><b>" + esc(c.nom || "Sans nom") + '</b><span class="sub">' + esc([c.tel, c.ville].filter(Boolean).join(" · ")) + "</span></div></div></td>" +
      "<td>" + esc(c.formation || "—") + '<span class="sub">' + (c.gnom ? esc(c.gnom) : isPre(c.statut) ? "Demandé " + ago(c.created) : "Sans groupe") + "</span></td>" +
      "<td>" + stPill(c.statut) + "</td>" +
      "<td>" + payPill(c) + (c.reste ? '<span class="sub">reste ' + money(c.reste) + "</span>" : "") + "</td>" +
      "<td>" + ratePill(c.np, c.na) + "</td>" +
      '<td class="acts">' + (isPre(c.statut) ? '<button type="button" class="btn sm primary" data-ok="' + c.id + '">Confirmer</button><button type="button" class="btn sm danger" data-ko="' + c.id + '">Refuser</button>'
        : c.tel ? '<a class="btn sm wa" href="' + esc(waHref(c.tel, "Bonjour " + (c.nom || "").split(" ")[0] + ", ")) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") + "</td></tr>").join("")
      : '<tr><td colspan="6" class="empty">' + (q || formation || groupe || paiement ? "Aucun étudiant ne correspond." : tab === "pre" ? "Aucune préinscription en attente." : "Aucun étudiant.") + "</td></tr>";
    S.etuList = r.clients;
  }
  let t; $("#c-q").oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim(); load(); }, 250); };
  $("#c-f").onchange = e => { formation = e.target.value; load(); };
  $("#c-g").onchange = e => { groupe = e.target.value; load(); };
  $("#c-p").onchange = e => { paiement = e.target.value; load(); };
  $("#c-tabs").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; tab = S.etuTab = b.dataset.t;
    $$("#c-tabs .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); load(); };
  $("#c-body").onclick = async e => {
    const ok = e.target.closest("[data-ok]"), ko = e.target.closest("[data-ko]");
    if (ok) return confirmInscription(S.etuList.find(c => c.id === +ok.dataset.ok), load);
    if (ko) return refuseInscription(S.etuList.find(c => c.id === +ko.dataset.ko), load);
    if (e.target.closest(".acts")) return;
    const tr = e.target.closest("tr[data-id]"); if (tr) openClient(+tr.dataset.id, load);
  };
  load().catch(e => toast(e.message, true));
};

// Confirmer une inscription : choix du groupe et du montant
async function confirmInscription(c, reload) {
  await loadGroupes().catch(() => {});
  const same = (GROUPES || []).filter(g => !+g.archive && g.formation === c.formation);
  const others = (GROUPES || []).filter(g => !+g.archive && g.formation !== c.formation);
  const opt = g => '<option value="' + g.id + '" data-prix="' + (+g.prix || 0) + '">' + esc(g.nom) + " · " + esc(g.formation) + (g.debut ? " · dès le " + fmtD(g.debut) : "") + "</option>";
  openModal("Confirmer l’inscription de " + (c.nom || "ce candidat"),
    '<p class="muted" style="margin:0">Formation demandée : <b>' + esc(c.formation || "—") + "</b>" + (c.session ? " · " + esc(c.session) : "") + "</p>" +
    '<div class="fields"><label><span>Groupe</span><select name="groupe_id"><option value="">Plus tard</option>' +
      (same.length ? '<optgroup label="' + esc(c.formation) + '">' + same.map(opt).join("") + "</optgroup>" : "") +
      (others.length ? '<optgroup label="Autres groupes">' + others.map(opt).join("") + "</optgroup>" : "") + "</select></label>" +
    '<label><span>Montant total (DH)</span><input type="number" min="0" name="montant" value="' + (c.montant || "") + '"></label></div>' +
    (!(GROUPES || []).length ? '<p class="muted small" style="margin:0">Aucun groupe créé pour l’instant : vous pourrez l’ajouter depuis la page Groupes.</p>' : ""),
    '<button type="button" class="btn" data-close>Annuler</button><button type="button" class="btn primary" id="ci-ok">Confirmer l’inscription</button>');
  const f = $("#modal-form");
  if (same.length === 1) { f.elements.groupe_id.value = same[0].id; if (!c.montant && +same[0].prix) f.elements.montant.value = same[0].prix; }
  f.elements.groupe_id.onchange = e => { const o = e.target.selectedOptions[0]; if (o && +o.dataset.prix && !+f.elements.montant.value) f.elements.montant.value = o.dataset.prix; };
  $("#ci-ok").onclick = async () => {
    try {
      await run(api("client.statut", { body: { id: c.id, statut: "inscrit", groupe_id: +f.elements.groupe_id.value || 0, montant: +f.elements.montant.value || 0 } }), "Inscription confirmée.");
      modal.close(); reload ? reload() : route();
    } catch { /* */ }
  };
}
async function refuseInscription(c, reload) {
  if (!await confirmBox("Refuser la demande d’inscription de " + (c.nom || "ce candidat") + " ? Sa fiche reste consultable dans « Refusés ».", "Refuser")) return;
  await run(api("client.statut", { body: { id: c.id, statut: "refuse" } }), "Inscription refusée.");
  reload ? reload() : route();
}

async function openClient(id, reload) {
  await loadGroupes().catch(() => {});
  let data = { client: { statut: "nouveau" }, demandes: [], paiements: [], certificats: [], presences: [] };
  if (id) data = await run(api("client", { query: { id } }));
  const c = data.client;
  const fields = ETU_FIELDS();
  ["formation", "session"].forEach(k => {   // garder une formation ou une session qui n'existe plus
    const f = fields.find(x => x.k === k), base = f.options;
    f.options = () => { const o = base(); return c[k] && !JSON.stringify(o).includes(JSON.stringify(c[k])) ? [[c[k], c[k] + " (ancienne)"], ...o] : o; };
  });
  const tabsHTML = id ? '<div class="chips mtabs" id="m-tabs">' + [["info", "Informations"], ["pay", "Paiements"], ["pres", "Présences"], ["cert", "Certificats"], ["hist", "Historique"]]
    .map(([k, l], i) => '<button type="button" class="chip" data-tab="' + k + '" aria-pressed="' + (i === 0) + '">' + l + "</button>").join("") + "</div>" : "";
  const head = id ? '<div class="etu-head">' + avatar(c, "big") + '<div class="etu-id"><h3>' + esc(c.nom || "Sans nom") + "</h3><p>" + stPill(c.statut) + " " + payPill(c) +
      ' <span class="muted small">' + (c.gnom ? "Groupe " + esc(c.gnom) : "Sans groupe") + "</span></p>" +
      '<label class="linkbtn small photo-btn">' + (c.photo ? "Changer la photo" : "Ajouter une photo") + '<input type="file" accept="image/jpeg,image/png,image/webp" id="m-photo" hidden></label></div>' +
      (isPre(c.statut) ? '<div class="etu-acts"><button type="button" class="btn sm primary" id="m-ok">Confirmer</button><button type="button" class="btn sm danger" id="m-ko">Refuser</button></div>' : "") + "</div>" : "";
  const form = openModal(id ? "Fiche étudiant" : "Nouvel étudiant",
    head + tabsHTML + villesDatalist() +
    '<div data-pane="info">' + formFields(fields, Object.assign({}, c, { groupe_id: c.groupe_id || "" })) + "</div>" +
    (id ? '<div data-pane="pay" hidden></div><div data-pane="pres" hidden></div><div data-pane="cert" hidden></div><div data-pane="hist" hidden></div>' : ""),
    (id ? '<button type="button" class="btn danger left" id="c-del">Supprimer</button>' : "") +
    (c.tel ? '<a class="btn wa" href="' + esc(waHref(c.tel, "Bonjour " + (c.nom || "").split(" ")[0] + ", ")) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") +
    '<button type="button" class="btn primary" id="c-save">Enregistrer</button>');
  const refresh = async () => { data = await api("client", { query: { id } }); panes(); };
  function panes() {
    const cl = data.client;
    // Paiements
    $('[data-pane="pay"]', form).innerHTML =
      '<div class="money-cards"><div><span>Montant total</span><b>' + money(cl.montant) + "</b></div><div><span>Déjà payé</span><b>" + money(cl.paye) + "</b></div>" +
      '<div class="' + (cl.reste ? "due" : "") + '"><span>Reste à payer</span><b>' + money(cl.reste) + "</b></div><div><span>Statut</span><b>" + payPill(cl) + "</b></div></div>" +
      (!cl.montant ? '<p class="muted small" style="margin:0">Indiquez le montant total dans l’onglet Informations pour calculer le reste.</p>' : "") +
      '<div class="addrow"><input type="date" id="p-date" value="' + todayStr() + '" aria-label="Date"><input type="number" id="p-mt" min="1" placeholder="Montant (DH)" value="' + (cl.reste || "") + '" aria-label="Montant">' +
      '<select id="p-mode" aria-label="Mode">' + MODES.map(m => "<option>" + m + "</option>").join("") + '</select><input id="p-note" placeholder="Note (facultatif)" aria-label="Note">' +
      '<button type="button" class="btn primary" id="p-add">+ Ajouter le paiement</button></div>' +
      (data.paiements.length ? '<table class="mini"><thead><tr><th>Date</th><th class="num">Montant</th><th>Mode</th><th>Note</th><th></th></tr></thead><tbody>' +
        data.paiements.map(p => "<tr><td>" + fmtD(p.date) + '</td><td class="num"><b>' + money(p.montant) + "</b></td><td>" + esc(p.mode) + "</td><td>" + esc(p.note) + '</td><td class="acts"><button type="button" class="ico" data-pdel="' + p.id + '" aria-label="Supprimer ce paiement" title="Supprimer">✕</button></td></tr>').join("") + "</tbody></table>"
        : '<p class="empty">Aucun paiement enregistré.</p>');
    $("#p-add").onclick = async () => {
      try { await run(api("paiement.add", { body: { client_id: id, date: $("#p-date").value, montant: +$("#p-mt").value, mode: $("#p-mode").value, note: $("#p-note").value } }), "Paiement enregistré."); await refresh(); } catch { /* */ }
    };
    $$("[data-pdel]", form).forEach(b => b.onclick = async () => {
      if (!await confirmBox("Supprimer ce paiement ?")) return;
      await run(api("paiement.delete", { body: { id: +b.dataset.pdel } }), "Paiement supprimé."); await refresh();
    });
    // Présences
    const marked = data.presences.filter(p => p.statut);
    const np = marked.filter(p => p.statut === "present" || p.statut === "retard").length, na = marked.filter(p => p.statut === "absent").length;
    $('[data-pane="pres"]', form).innerHTML =
      '<div class="money-cards"><div><span>Présences</span><b>' + np + "</b></div><div><span>Absences</span><b>" + na + "</b></div><div><span>Excusées</span><b>" + marked.filter(p => p.statut === "excuse").length +
      "</b></div><div><span>Taux de présence</span><b>" + ratePill(np, na) + "</b></div></div>" +
      (data.presences.length ? '<table class="mini"><thead><tr><th>Séance</th><th>Groupe</th><th>Présence</th></tr></thead><tbody>' +
        data.presences.map(p => "<tr><td>" + fmtD(p.date) + (p.debut ? ' <span class="muted">' + esc(p.debut) + "</span>" : "") + (p.sujet ? '<span class="sub">' + esc(p.sujet) + "</span>" : "") + "</td><td>" + esc(p.gnom) + "</td><td>" +
          (p.statut ? '<span class="pres ' + PRES[p.statut][1] + '">' + PRES[p.statut][0] + "</span>" : p.date > todayStr() ? '<span class="muted small">À venir</span>' : '<span class="muted small">Non noté</span>') + "</td></tr>").join("") + "</tbody></table>"
        : '<p class="empty">' + (cl.groupe_id ? "Aucune séance planifiée pour son groupe." : "Ajoutez l’étudiant à un groupe pour suivre ses présences.") + "</p>");
    // Certificats
    $('[data-pane="cert"]', form).innerHTML =
      (data.certificats.length ? '<table class="mini"><thead><tr><th>Type</th><th>Statut</th><th>Délivré le</th><th>Remis le</th><th></th></tr></thead><tbody>' +
        data.certificats.map(x => '<tr data-cert="' + x.id + '"><td><b>' + esc(x.type) + "</b>" + (x.note ? '<span class="sub">' + esc(x.note) + "</span>" : "") + "</td><td>" +
          (x.statut === "delivre" ? '<span class="pill st-inscrit">Délivré</span>' : '<span class="pill st-nouveau">En attente</span>') + "</td><td>" + (fmtD(x.date_delivrance) || "—") + "</td><td>" + (fmtD(x.date_remise) || "—") +
          '</td><td class="acts"><button type="button" class="btn sm" data-cedit="' + x.id + '">Modifier</button></td></tr>').join("") + "</tbody></table>"
        : '<p class="empty">Aucun certificat enregistré.</p>') +
      '<p style="margin:0"><button type="button" class="btn" id="cert-add">+ Ajouter un certificat</button></p>';
    $("#cert-add").onclick = () => editCertificat({ client_id: id, type: CERT_TYPES[1], statut: "attente" }, refreshInModal);
    $$("[data-cedit]", form).forEach(b => b.onclick = () => editCertificat(data.certificats.find(x => x.id === +b.dataset.cedit), refreshInModal));
    // Historique
    $('[data-pane="hist"]', form).innerHTML = '<p class="muted small" style="margin:0">Fiche créée le ' + fmtTs(cl.created).split(" · ")[0] + " · origine : " +
      esc({ inscription: "inscription en ligne", formulaire: "formulaire du site", membre: "espace membre", clic: "clic WhatsApp", admin: "ajout manuel", import: "fichier importé (liste d’appels)" }[cl.source] || cl.source) + "</p>" +
      (data.demandes.length ? '<ul class="timeline">' + data.demandes.map(d => "<li><b>" + fmtTs(+d.ts) + "</b> · " + esc(d.type === "clic" ? d.label || "Clic WhatsApp" : TYPES_D[d.type] || d.type) +
        (d.formation ? " · " + esc(d.formation) : "") + (d.session ? ' <span class="muted">(' + esc(d.session) + ")</span>" : "") +
        (d.message && d.type !== "clic" ? '<div class="muted">' + esc(d.message) + "</div>" : "") + "</li>").join("") + "</ul>" : '<p class="muted small">Aucune demande enregistrée.</p>') +
      (data.appels && data.appels.length ? '<h4 style="margin:14px 0 6px">Appels</h4><ul class="timeline">' + data.appels.map(h => "<li><b>" + fmtTs(+h.ts) + "</b> · " + resPill(h.resultat) +
        (h.resultat.startsWith("rappeler ") ? " " + esc(fmtRappel(h.resultat.slice(9))) : "") + (h.campagne ? ' <span class="muted">· ' + esc(h.campagne) + "</span>" : "") + (h.note ? '<div class="muted">' + esc(h.note) + "</div>" : "") + "</li>").join("") + "</ul>" : "");
  }
  // Le certificat s'édite dans une 2e fenêtre : on rafraîchit la fiche ensuite
  async function refreshInModal() { await refresh(); showTab("cert"); }
  function showTab(k) {
    $$("[data-pane]", form).forEach(p => p.hidden = p.dataset.pane !== k);
    $$("#m-tabs .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === k));
    $("#c-save").hidden = k !== "info";
  }
  if (id) {
    panes();
    $("#m-tabs").onclick = e => { const b = e.target.closest("[data-tab]"); if (b) showTab(b.dataset.tab); };
    if (S.openTab) { showTab(S.openTab); S.openTab = null; }
    if ($("#m-ok")) { $("#m-ok").onclick = () => { modal.close(); confirmInscription(c, reload); }; $("#m-ko").onclick = () => { modal.close(); refuseInscription(c, reload); }; }
    $("#m-photo").onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const fd = new FormData(); fd.append("file", await shrinkImage(file)); fd.append("id", id);
      try {
        const r = await fetch("../api/admin.php?a=photo.upload", { method: "POST", body: fd, headers: { "X-CSRF": CSRF }, credentials: "same-origin" }).then(r => r.json());
        if (!r.ok) throw new Error(r.error);
        toast("Photo enregistrée."); modal.close(); openClient(id, reload);
      } catch (x) { toast(x.message, true); }
    };
  }
  $("#c-save").onclick = async () => {
    if (missing(form, fields)) return;
    const o = readFields(form, fields, { id: c.id });
    o.montant = +o.montant || 0; o.groupe_id = +o.groupe_id || 0;
    try { await run(api("client.save", { body: { client: o } }), "Fiche enregistrée."); modal.close(); reload ? reload() : route(); } catch { /* message affiché */ }
  };
  if (id) $("#c-del").onclick = async () => {
    if (!await confirmBox("Supprimer définitivement la fiche de " + (c.nom || "cet étudiant") + " (paiements, présences et certificats compris) ?")) return;
    await run(api("client.delete", { body: { id } }), "Fiche supprimée."); modal.close(); reload ? reload() : route();
  };
}
// Réduit une photo avant envoi (côté navigateur) : 900 px max, JPEG
function shrinkImage(file) {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => res(b ? new File([b], "photo.jpg", { type: "image/jpeg" }) : file), "image/jpeg", .85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(file); };
    img.src = url;
  });
}

// Fenêtre secondaire (par-dessus une fiche) : formulaire simple
function subModal(title, bodyHTML, okLabel, onOk, extraFoot) {
  const d = document.createElement("dialog");
  d.className = "modal"; d.style.width = "min(560px, calc(100% - 24px))";
  d.innerHTML = '<form class="modal-card" novalidate><header><h2>' + esc(title) + '</h2><button type="button" class="x" data-no aria-label="Fermer">×</button></header><div class="modal-body">' + bodyHTML +
    '</div><footer>' + (extraFoot || "") + '<button type="button" class="btn" data-no>Annuler</button><button type="submit" class="btn primary">' + esc(okLabel) + "</button></footer></form>";
  document.body.appendChild(d);
  const f = $("form", d);
  d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-no]")) d.close(); });
  d.addEventListener("close", () => d.remove());
  f.addEventListener("submit", async e => { e.preventDefault(); try { if (await onOk(f) !== false) d.close(); } catch (x) { toast(x.message, true); } });
  d.showModal();
  return { d, f };
}
function editCertificat(x, after) {
  const F = [
    { k: "type", label: "Type de certificat", req: true, list: "dl-cert" },
    { k: "statut", label: "Statut", type: "select", options: [["attente", "En attente"], ["delivre", "Délivré"]] },
    { k: "date_delivrance", label: "Date de délivrance", type: "date" }, { k: "date_remise", label: "Remis à l’étudiant le", type: "date" },
    { k: "note", label: "Note", full: true }
  ];
  const { d } = subModal(x.id ? "Modifier le certificat" : "Nouveau certificat",
    '<datalist id="dl-cert">' + CERT_TYPES.map(t => '<option value="' + esc(t) + '">').join("") + "</datalist>" + formFields(F, x), "Enregistrer", async f => {
      if (missing(f, F)) return false;
      await run(api("certificat.save", { body: { certificat: Object.assign({ id: x.id || 0, client_id: x.client_id }, readFields(f, F, {})) } }), "Certificat enregistré.");
      after && after();
    }, x.id ? '<button type="button" class="btn danger left" data-cdel>Supprimer</button>' : "");
  const del = $("[data-cdel]", d);
  if (del) del.onclick = async () => { if (!await confirmBox("Supprimer ce certificat ?")) return; await run(api("certificat.delete", { body: { id: x.id } }), "Certificat supprimé."); d.close(); after && after(); };
}

/* ---------- Groupes, planning et présences ---------- */
const JOURS_SEM = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"], [7, "Dim"]];
const GROUPE_FIELDS = () => [
  { k: "formation", label: "Formation", type: "select", req: true, empty: "Choisir…", options: formationOptions, full: true },
  { k: "nom", label: "Nom du groupe / promotion", req: true, ph: "ex. Promo janvier 2027 – Casablanca" },
  { k: "formateur", label: "Formateur / encadrant" },
  { k: "debut", label: "Date de début", type: "date" }, { k: "fin", label: "Date de fin", type: "date" },
  { k: "lieu", label: "Lieu", ph: "ex. Casablanca – salle 2" }, { k: "capacite", label: "Nombre de places", type: "number" },
  { k: "prix", label: "Prix de la formation (DH)", hint: " : proposé comme montant à payer", type: "number" },
  { k: "notes", label: "Notes", type: "textarea", rows: 2 },
  { k: "archive", label: "Groupe terminé (archivé)", type: "check", full: true }
];
function editGroupe(g, after) {
  const fields = GROUPE_FIELDS();
  const sess = S.content.sessions.filter(s => (s.fin || s.date) >= todayStr()).sort((a, b) => a.date.localeCompare(b.date));
  const form = openModal(g.id ? "Modifier le groupe" : "Nouveau groupe",
    (!g.id && sess.length ? '<label><span>Préremplir depuis une session du calendrier <span class="hint">(facultatif)</span></span><select id="g-from"><option value="">—</option>' +
      sess.map((s, i) => '<option value="' + i + '">' + esc(sessionLabel(s)) + "</option>").join("") + "</select></label>" : "") + formFields(fields, g),
    (g.id ? '<button type="button" class="btn danger left" id="g-del">Supprimer</button>' : "") + '<button type="button" class="btn" data-close>Annuler</button><button type="button" class="btn primary" id="g-save">Enregistrer</button>');
  if ($("#g-from")) $("#g-from").onchange = e => {
    const s = sess[+e.target.value]; if (!s) return;
    const el = form.elements;
    el.formation.value = s.formation; el.debut.value = s.date; el.fin.value = s.fin || s.date; el.lieu.value = s.ville; el.prix.value = s.prix || "";
    if (!el.nom.value) el.nom.value = (s.titre || s.formation) + " – " + s.ville + " – " + fmtD(s.date);
    if (!el.capacite.value && +s.places) el.capacite.value = s.places;
  };
  $("#g-save").onclick = async () => {
    if (missing(form, fields)) return;
    const o = readFields(form, fields, { id: g.id || 0 });
    o.capacite = +o.capacite || 0; o.prix = +o.prix || 0; o.archive = !!o.archive;
    try { const r = await run(api("groupe.save", { body: { groupe: o } }), "Groupe enregistré."); await loadGroupes(true); modal.close(); after ? after(r.id) : route(); } catch { /* */ }
  };
  if (g.id) $("#g-del").onclick = async () => {
    if (!await confirmBox("Supprimer le groupe « " + g.nom + " » ? Ses séances et présences seront supprimées ; les étudiants restent, sans groupe.")) return;
    await run(api("groupe.delete", { body: { id: g.id } }), "Groupe supprimé."); await loadGroupes(true); modal.close(); location.hash = "#groupes";
  };
}

VIEWS.groupes = async view => {
  const gid = +S.params.get("id");
  if (gid) return groupeView(view, gid);
  topActions('<button type="button" class="btn primary" id="g-new">+ <span>Nouveau groupe</span></button>');
  $("#g-new").onclick = () => editGroupe({}, id => location.hash = "#groupes?id=" + id);
  let arch = false;
  view.innerHTML = '<div class="toolbar"><div class="chips" id="g-chips"><button type="button" class="chip" data-a="0" aria-pressed="true">En cours</button><button type="button" class="chip" data-a="1" aria-pressed="false">Archivés</button></div></div><div class="cards" id="g-list"><p class="muted">Chargement…</p></div>';
  const draw = () => {
    const list = (GROUPES || []).filter(g => !!+g.archive === arch);
    $("#g-list").innerHTML = list.length ? list.map(g => {
      const r = +g.pt ? Math.round(g.pp / g.pt * 100) : null;
      return '<a class="gcard" href="#groupes?id=' + g.id + '"><h3>' + esc(g.nom) + '</h3><p class="muted">' + esc(g.formation) + "</p>" +
        '<dl><div><dt>Période</dt><dd>' + (g.debut ? fmtD(g.debut) + (g.fin ? " → " + fmtD(g.fin) : "") : "—") + "</dd></div>" +
        "<div><dt>Formateur</dt><dd>" + esc(g.formateur || "—") + "</dd></div>" +
        "<div><dt>Étudiants</dt><dd>" + g.ne + (+g.capacite ? " / " + g.capacite : "") + "</dd></div>" +
        "<div><dt>Séances</dt><dd>" + g.nsp + " / " + g.ns + (g.prochaine ? '<span class="sub">prochaine : ' + fmtD(g.prochaine) + "</span>" : "") + "</dd></div>" +
        "<div><dt>Présence</dt><dd>" + (r === null ? "—" : r + " %") + "</dd></div></dl></a>";
    }).join("") : '<p class="empty">' + (arch ? "Aucun groupe archivé." : "Aucun groupe. Créez votre première promotion avec « Nouveau groupe ».") + "</p>";
  };
  $("#g-chips").onclick = e => { const b = e.target.closest("[data-a]"); if (!b) return; arch = b.dataset.a === "1"; $$("#g-chips .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); draw(); };
  await loadGroupes(true); draw();
};

async function groupeView(view, gid) {
  view.innerHTML = '<p class="muted">Chargement…</p>';
  let D;
  try { D = await api("groupe", { query: { id: gid } }); } catch (e) { view.innerHTML = '<p class="empty">' + esc(e.message) + "</p>"; return; }
  const g = D.groupe;
  $("#page-title").textContent = g.nom;
  topActions('<a class="btn" href="#groupes">← <span>Groupes</span></a><button type="button" class="btn" id="g-edit">Modifier</button>');
  $("#g-edit").onclick = () => editGroupe(g, () => route());
  const reload = () => groupeView(view, gid);
  const pres = new Map(D.presences.map(p => [p.seance_id + ":" + p.client_id, p.statut]));
  const today = todayStr();
  const stats = c => { let np = 0, na = 0; D.seances.forEach(s => { const v = pres.get(s.id + ":" + c.id); if (v === "present" || v === "retard") np++; else if (v === "absent") na++; }); return [np, na]; };
  const marked = s => D.etudiants.filter(c => pres.has(s.id + ":" + c.id)).length;
  view.innerHTML =
    '<div class="card ginfo"><dl>' +
      "<div><dt>Formation</dt><dd>" + esc(g.formation) + "</dd></div><div><dt>Période</dt><dd>" + (g.debut ? fmtD(g.debut) + (g.fin ? " → " + fmtD(g.fin) : "") : "—") + "</dd></div>" +
      "<div><dt>Formateur</dt><dd>" + esc(g.formateur || "—") + "</dd></div><div><dt>Lieu</dt><dd>" + esc(g.lieu || "—") + "</dd></div>" +
      "<div><dt>Étudiants</dt><dd>" + D.etudiants.length + (+g.capacite ? " / " + g.capacite : "") + "</dd></div><div><dt>Prix</dt><dd>" + (+g.prix ? money(g.prix) : "—") + "</dd></div>" +
    "</dl>" + (g.notes ? '<p class="muted small" style="margin:10px 0 0">' + esc(g.notes) + "</p>" : "") + "</div>" +
    '<div class="card"><div class="card-head"><h2>Étudiants (' + D.etudiants.length + ')</h2><button type="button" class="btn sm primary" id="g-add">+ Ajouter des étudiants</button></div>' +
      (D.etudiants.length ? '<div class="table-wrap flat"><table><thead><tr><th>Étudiant</th><th>Paiement</th><th class="num">Présences</th><th class="num">Absences</th><th>Taux</th><th></th></tr></thead><tbody>' +
        D.etudiants.map(c => { const [np, na] = stats(c); return '<tr data-id="' + c.id + '"><td><div class="who-cell">' + avatar(c) + "<div><b>" + esc(c.nom) + '</b><span class="sub">' + esc(c.tel) + "</span></div></div></td><td>" + payPill(c) +
          (c.reste ? '<span class="sub">reste ' + money(c.reste) + "</span>" : "") + '</td><td class="num">' + np + '</td><td class="num">' + na + "</td><td>" + ratePill(np, na) +
          '</td><td class="acts"><button type="button" class="ico" data-out="' + c.id + '" title="Retirer du groupe" aria-label="Retirer du groupe">✕</button></td></tr>'; }).join("") + "</tbody></table></div>"
        : '<p class="empty">Aucun étudiant dans ce groupe.</p>') + "</div>" +
    '<div class="card"><div class="card-head"><h2>Planning et présences (' + D.seances.length + ' séances)</h2><div class="top-actions"><button type="button" class="btn sm" id="s-gen">Générer des séances</button><button type="button" class="btn sm primary" id="s-add">+ Séance</button></div></div>' +
      (D.seances.length ? '<div class="table-wrap flat grid-pres"><table><thead><tr><th>Séance</th><th>Horaire</th><th>Sujet</th><th>Appel</th><th></th></tr></thead><tbody>' +
        D.seances.map(s => { const m = marked(s), n = D.etudiants.length;
          return '<tr class="' + (s.date < today ? "" : "future") + (s.date === today ? " today" : "") + '"><td><b>' + fmtD(s.date) + "</b>" + (s.date === today ? ' <span class="pill st-inscrit">Aujourd’hui</span>' : "") + "</td><td>" + esc(s.debut || "") + (s.fin ? "–" + esc(s.fin) : "") +
            "</td><td>" + esc(s.sujet || "") + "</td><td>" + (n ? (m === n ? '<span class="pill st-inscrit">Fait</span>' : m ? '<span class="pill st-nouveau">' + m + "/" + n + "</span>" : s.date <= today ? '<span class="pill st-perdu">À faire</span>' : '<span class="muted small">À venir</span>') : "") +
            '</td><td class="acts"><button type="button" class="btn sm primary" data-appel="' + s.id + '"' + (n ? "" : " disabled") + '>Faire l’appel</button><button type="button" class="ico" data-sedit="' + s.id + '" title="Modifier" aria-label="Modifier la séance">✎</button><button type="button" class="ico" data-sdel="' + s.id + '" title="Supprimer" aria-label="Supprimer la séance">✕</button></td></tr>'; }).join("") + "</tbody></table></div>"
        : '<p class="empty">Aucune séance. Ajoutez-les une par une ou générez-les (ex. tous les lundis et mercredis).</p>') + "</div>" +
    (D.seances.length && D.etudiants.length ? '<div class="card"><h2>Tableau des présences</h2><div class="table-wrap flat"><table class="pres-grid"><thead><tr><th>Étudiant</th>' +
      D.seances.map(s => '<th title="' + esc(s.sujet || "") + '">' + esc(fmtD(s.date).replace(/ \d{4}$/, "")) + "</th>").join("") + '<th class="num">Taux</th></tr></thead><tbody>' +
      D.etudiants.map(c => { const [np, na] = stats(c); return "<tr><td><b>" + esc(c.nom) + "</b></td>" + D.seances.map(s => { const v = pres.get(s.id + ":" + c.id);
        return "<td>" + (v ? '<span class="pres ' + PRES[v][1] + '" title="' + PRES[v][0] + '">' + PRES[v][2] + "</span>" : '<span class="muted">·</span>') + "</td>"; }).join("") + '<td class="num">' + ratePill(np, na) + "</td></tr>"; }).join("") +
      "</tbody></table></div></div>" : "");
  // Étudiants
  $("#g-add").onclick = () => addEtudiants(g, D.etudiants, reload);
  $$("[data-out]", view).forEach(b => b.onclick = async e => {
    e.stopPropagation();
    if (!await confirmBox("Retirer cet étudiant du groupe ? Ses présences déjà notées sont conservées.", "Retirer")) return;
    await run(api("groupe.etudiants", { body: { groupe_id: gid, ids: [+b.dataset.out], retirer: true } }), "Étudiant retiré."); reload();
  });
  $$("tr[data-id]", view).forEach(tr => tr.onclick = e => { if (!e.target.closest(".acts")) openClient(+tr.dataset.id, reload); });
  // Séances
  const editSeance = s => {
    const F = [{ k: "date", label: "Date", type: "date", req: true }, { k: "sujet", label: "Sujet / contenu" }, { k: "debut", label: "Début", type: "time" }, { k: "fin", label: "Fin", type: "time" }];
    subModal(s.id ? "Modifier la séance" : "Nouvelle séance", formFields(F, s), "Enregistrer", async f => {
      if (missing(f, F)) return false;
      await run(api("seance.save", { body: { seance: Object.assign({ id: s.id || 0, groupe_id: gid }, readFields(f, F, {})) } }), "Séance enregistrée."); reload();
    });
  };
  $("#s-add").onclick = () => editSeance({ date: today });
  $("#s-gen").onclick = () => {
    subModal("Générer des séances",
      '<p class="muted small" style="margin:0">Crée une séance pour chaque jour coché entre les deux dates (les dates déjà planifiées sont ignorées).</p>' +
      '<div class="fields"><label><span>Du</span><input type="date" name="du" value="' + esc(g.debut || today) + '" required></label><label><span>Au</span><input type="date" name="au" value="' + esc(g.fin || "") + '" required></label>' +
      '<div class="full"><span class="lbl">Jours</span><div class="days">' + JOURS_SEM.map(([n, l]) => '<label class="check"><input type="checkbox" name="j" value="' + n + '"> ' + l + "</label>").join("") + "</div></div>" +
      '<label><span>Début</span><input type="time" name="debut"></label><label><span>Fin</span><input type="time" name="fin"></label><label class="full"><span>Sujet (facultatif)</span><input name="sujet"></label></div>',
      "Générer", async f => {
        const jours = $$('input[name="j"]:checked', f).map(x => +x.value);
        const r = await run(api("seances.generer", { body: { groupe_id: gid, du: f.elements.du.value, au: f.elements.au.value, jours, debut: f.elements.debut.value, fin: f.elements.fin.value, sujet: f.elements.sujet.value } }));
        toast(r.n + " séance" + (r.n > 1 ? "s" : "") + " ajoutée" + (r.n > 1 ? "s" : "") + "."); reload();
      });
  };
  $$("[data-sedit]", view).forEach(b => b.onclick = () => editSeance(D.seances.find(s => s.id === +b.dataset.sedit)));
  $$("[data-sdel]", view).forEach(b => b.onclick = async () => {
    if (!await confirmBox("Supprimer cette séance et les présences notées ?")) return;
    await run(api("seance.delete", { body: { id: +b.dataset.sdel } }), "Séance supprimée."); reload();
  });
  const appel = sid => {
    const s = D.seances.find(x => x.id === sid); if (!s) return;
    const marks = {};
    D.etudiants.forEach(c => marks[c.id] = pres.get(sid + ":" + c.id) || "");
    const row = c => '<li data-c="' + c.id + '"><span class="who-cell">' + avatar(c) + "<b>" + esc(c.nom) + '</b></span><span class="seg">' +
      Object.entries(PRES).map(([k, [l, cls]]) => '<button type="button" class="' + cls + '" data-v="' + k + '" aria-pressed="' + (marks[c.id] === k) + '">' + l + "</button>").join("") + "</span></li>";
    const { d } = subModal("Appel du " + fmtD(s.date) + (s.debut ? " · " + s.debut : ""),
      '<p style="margin:0"><button type="button" class="btn sm" data-all>Tout le monde présent</button></p><ul class="appel">' + D.etudiants.map(row).join("") + "</ul>",
      "Enregistrer l’appel", async () => { await run(api("presences.save", { body: { seance_id: sid, marks } }), "Appel enregistré."); reload(); });
    d.style.width = "min(640px, calc(100% - 24px))";
    $(".appel", d).onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; const li = b.closest("[data-c]"); const id = +li.dataset.c;
      marks[id] = marks[id] === b.dataset.v ? "" : b.dataset.v; $$("[data-v]", li).forEach(x => x.setAttribute("aria-pressed", marks[id] === x.dataset.v)); };
    $("[data-all]", d).onclick = () => { D.etudiants.forEach(c => { marks[c.id] = "present"; }); $$(".appel [data-v]", d).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === "present")); };
  };
  $$("[data-appel]", view).forEach(b => b.onclick = () => appel(+b.dataset.appel));
  if (+S.params.get("appel")) { const sid = +S.params.get("appel"); history.replaceState(null, "", "#groupes?id=" + gid); appel(sid); }
}
async function addEtudiants(g, current, after) {
  const r = await run(api("clients", { query: { statut: "" } }));
  const inG = new Set(current.map(c => c.id));
  const cands = r.clients.filter(c => !inG.has(c.id) && !["refuse", "perdu"].includes(c.statut))
    .sort((a, b) => (b.formation === g.formation) - (a.formation === g.formation) || (a.groupe_id ? 1 : 0) - (b.groupe_id ? 1 : 0) || a.nom.localeCompare(b.nom, "fr"));
  const { d } = subModal("Ajouter des étudiants à « " + g.nom + " »",
    '<input type="search" class="search" id="ae-q" placeholder="Rechercher…" style="max-width:none">' +
    '<p class="muted small" style="margin:0">Les candidats de la formation « ' + esc(g.formation) + ' » sont en tête. Une préinscription ajoutée au groupe devient « Inscrit ».</p>' +
    '<ul class="pick" id="ae-list">' + (cands.length ? cands.map(c => '<li data-s="' + esc(norm(c.nom + " " + c.tel + " " + c.formation)) + '"><label class="check"><input type="checkbox" value="' + c.id + '"> <span><b>' + esc(c.nom || c.tel) + "</b> " +
      stPill(c.statut) + '<span class="sub">' + esc(c.formation || "—") + (c.gnom ? " · actuellement dans " + esc(c.gnom) : "") + "</span></span></label></li>").join("") : '<li class="empty">Aucun candidat disponible.</li>') + "</ul>",
    "Ajouter au groupe", async f => {
      const ids = $$("#ae-list input:checked", f).map(x => +x.value);
      if (!ids.length) { toast("Cochez au moins un étudiant.", true); return false; }
      await run(api("groupe.etudiants", { body: { groupe_id: g.id, ids } }), ids.length + " étudiant" + (ids.length > 1 ? "s ajoutés." : " ajouté.")); after();
    });
  $("#ae-q", d).oninput = e => { const v = norm(e.target.value); $$("#ae-list li[data-s]", d).forEach(li => li.hidden = v && !li.dataset.s.includes(v)); };
}

/* ---------- Paiements ---------- */
VIEWS.paiements = async view => {
  let tab = S.params.get("tab") || "encaissements", mois = "";
  topActions('<button type="button" class="btn primary" id="pay-new">+ <span>Enregistrer un paiement</span></button>');
  view.innerHTML = '<div class="toolbar"><div class="chips" id="pay-tabs"><button type="button" class="chip" data-t="encaissements">Encaissements</button><button type="button" class="chip" data-t="soldes">Soldes à encaisser</button></div>' +
    '<select class="fsel" id="pay-m"><option value="">Tous les mois</option></select></div><div id="pay-kpi" class="kpis"></div><div id="pay-body"><p class="muted">Chargement…</p></div>';
  let R;
  async function load() {
    R = await api("paiements", { query: { mois } });
    const sel = $("#pay-m");
    if (sel.options.length === 1) R.parMois.forEach(m => sel.insertAdjacentHTML("beforeend", '<option value="' + m.m + '">' + esc(new Date(m.m + "-01T12:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })) + " · " + money(m.total) + "</option>"));
    draw();
  }
  function draw() {
    $$("#pay-tabs .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.t === tab));
    $("#pay-m").hidden = tab !== "encaissements";
    const tot = R.paiements.reduce((n, p) => n + +p.montant, 0), du = R.soldes.reduce((n, c) => n + (c.montant - c.paye), 0);
    $("#pay-kpi").innerHTML = '<div class="kpi"><b>' + money(tot) + "</b><span>" + (mois ? "encaissé sur le mois" : "encaissé au total") + "</span></div>" +
      '<div class="kpi"><b>' + R.paiements.length + "</b><span>paiements</span></div>" +
      '<div class="kpi"><b>' + money(du) + "</b><span>reste à encaisser (" + R.soldes.length + " étudiant" + (R.soldes.length > 1 ? "s" : "") + ")</span></div>";
    $("#pay-body").innerHTML = tab === "encaissements"
      ? (R.paiements.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Étudiant</th><th>Formation</th><th class="num">Montant</th><th>Mode</th><th>Note</th></tr></thead><tbody>' +
        R.paiements.map(p => '<tr data-id="' + p.client_id + '"><td>' + fmtD(p.date) + "</td><td><b>" + esc(p.nom) + '</b><span class="sub">' + esc(p.tel) + "</span></td><td>" + esc(p.formation) + '</td><td class="num"><b>' + money(p.montant) + "</b></td><td>" + esc(p.mode) + "</td><td>" + esc(p.note) + "</td></tr>").join("") + "</tbody></table></div>"
        : '<p class="empty">Aucun paiement' + (mois ? " ce mois-ci" : "") + ".</p>")
      : (R.soldes.length ? '<div class="table-wrap"><table><thead><tr><th>Étudiant</th><th>Formation · groupe</th><th class="num">Total</th><th class="num">Payé</th><th class="num">Reste</th><th></th></tr></thead><tbody>' +
        R.soldes.map(c => '<tr data-id="' + c.id + '"><td><b>' + esc(c.nom) + '</b><span class="sub">' + esc(c.tel) + "</span></td><td>" + esc(c.formation) + '<span class="sub">' + esc(c.gnom || "") + '</span></td><td class="num">' + money(c.montant) +
          '</td><td class="num">' + money(c.paye) + '</td><td class="num"><b>' + money(c.montant - c.paye) + '</b></td><td class="acts">' + (c.tel ? '<a class="btn sm wa" target="_blank" rel="noopener" href="' +
          esc(waHref(c.tel, "Bonjour " + c.nom.split(" ")[0] + ", petit rappel concernant le solde de votre formation " + c.formation + " : il reste " + (c.montant - c.paye) + " DH à régler. Merci !")) + '">Relancer</a>' : "") + "</td></tr>").join("") + "</tbody></table></div>"
        : '<p class="empty">Aucun solde en attente. 🎉</p>');
  }
  $("#pay-tabs").onclick = e => { const b = e.target.closest("[data-t]"); if (b) { tab = b.dataset.t; draw(); } };
  $("#pay-m").onchange = e => { mois = e.target.value; load(); };
  $("#pay-body").onclick = e => { if (e.target.closest(".acts")) return; const tr = e.target.closest("tr[data-id]"); if (tr) { S.openTab = "pay"; openClient(+tr.dataset.id, load); } };
  $("#pay-new").onclick = async () => {
    const r = await run(api("clients", { query: { statut: "inscrits" } }));
    if (!r.clients.length) return toast("Aucun étudiant inscrit pour l’instant.", true);
    subModal("Enregistrer un paiement",
      '<div class="fields"><label class="full"><span>Étudiant</span><select name="c" required>' + r.clients.sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map(c => '<option value="' + c.id + '" data-r="' + c.reste + '">' + esc(c.nom) + " · " + esc(c.formation || "") + (c.reste ? " · reste " + money(c.reste) : "") + "</option>").join("") + "</select></label>" +
      '<label><span>Date</span><input type="date" name="date" value="' + todayStr() + '"></label><label><span>Montant (DH)</span><input type="number" min="1" name="mt" required></label>' +
      '<label><span>Mode</span><select name="mode">' + MODES.map(m => "<option>" + m + "</option>").join("") + '</select></label><label><span>Note</span><input name="note"></label></div>',
      "Enregistrer", async f => {
        await run(api("paiement.add", { body: { client_id: +f.elements.c.value, date: f.elements.date.value, montant: +f.elements.mt.value, mode: f.elements.mode.value, note: f.elements.note.value } }), "Paiement enregistré.");
        load();
      });
    const f = $("dialog:last-of-type form");
    const fill = () => { const o = f.elements.c.selectedOptions[0]; if (o && +o.dataset.r) f.elements.mt.value = o.dataset.r; };
    f.elements.c.onchange = fill; fill();
  };
  load().catch(e => toast(e.message, true));
};

/* ---------- Attestations et certificats ---------- */
VIEWS.certificats = async view => {
  let st = "attente";
  view.innerHTML = '<div class="toolbar"><div class="chips" id="ce-tabs"><button type="button" class="chip" data-s="attente" aria-pressed="true">En attente</button><button type="button" class="chip" data-s="delivre" aria-pressed="false">Délivrés</button><button type="button" class="chip" data-s="" aria-pressed="false">Tous</button></div></div>' +
    '<div id="ce-sans"></div><div class="table-wrap"><table><thead><tr><th>Étudiant</th><th>Type</th><th>Statut</th><th>Délivré le</th><th>Remis le</th><th></th></tr></thead><tbody id="ce-body"><tr><td colspan="6" class="empty">Chargement…</td></tr></tbody></table></div>';
  let R;
  async function load() {
    R = await api("certificats", { query: { statut: st } });
    $("#ce-sans").innerHTML = R.sans.length ? '<div class="card"><div class="card-head"><h2>Formation terminée, certificat à établir (' + R.sans.length + ")</h2></div><ul class=\"bars\">" +
      R.sans.map(c => "<li><span><b>" + esc(c.nom) + '</b> <span class="muted">· ' + esc(c.formation) + (c.gnom ? " · " + esc(c.gnom) : "") + '</span></span><button type="button" class="btn sm primary" data-mk="' + c.id + '">Créer le certificat</button></li>').join("") + "</ul></div>" : "";
    $("#ce-body").innerHTML = R.certificats.length ? R.certificats.map(x => '<tr data-x="' + x.id + '"><td><b>' + esc(x.nom) + '</b><span class="sub">' + esc(x.formation) + (x.gnom ? " · " + esc(x.gnom) : "") + "</span></td><td>" + esc(x.type) +
      "</td><td>" + (x.statut === "delivre" ? '<span class="pill st-inscrit">Délivré</span>' : '<span class="pill st-nouveau">En attente</span>') + "</td><td>" + (fmtD(x.date_delivrance) || "—") + "</td><td>" + (fmtD(x.date_remise) || "—") + '</td><td class="acts">' +
      (x.statut !== "delivre" ? '<button type="button" class="btn sm primary" data-deliv="' + x.id + '">Marquer délivré</button>' : !x.date_remise ? '<button type="button" class="btn sm" data-remis="' + x.id + '">Marquer remis</button>' : "") + "</td></tr>").join("")
      : '<tr><td colspan="6" class="empty">Aucun certificat' + (st === "attente" ? " en attente." : ".") + "</td></tr>";
  }
  $("#ce-tabs").onclick = e => { const b = e.target.closest("[data-s]"); if (!b) return; st = b.dataset.s; $$("#ce-tabs .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); load(); };
  view.onclick = async e => {
    const mk = e.target.closest("[data-mk]"), dl = e.target.closest("[data-deliv]"), rm = e.target.closest("[data-remis]");
    if (mk) return editCertificat({ client_id: +mk.dataset.mk, type: CERT_TYPES[1], statut: "attente" }, load);
    const x = R && R.certificats.find(c => c.id === +((dl || rm || {}).dataset || {})[dl ? "deliv" : "remis"]);
    if (x && (dl || rm)) {
      const o = Object.assign({}, x, dl ? { statut: "delivre", date_delivrance: x.date_delivrance || todayStr() } : { date_remise: todayStr() });
      await run(api("certificat.save", { body: { certificat: o } }), dl ? "Certificat délivré." : "Remise enregistrée."); return load();
    }
    const tr = e.target.closest("tr[data-x]");
    if (tr && !e.target.closest(".acts")) editCertificat(R.certificats.find(c => c.id === +tr.dataset.x), load);
  };
  load().catch(e => toast(e.message, true));
};

/* ---------- Boutique : produits, stock et ventes ---------- */
const ETATS_P = { ok: ["En stock", "st-inscrit"], bas: ["Stock bas", "st-nouveau"], rupture: ["Rupture", "st-refuse"], archive: ["Archivé", "st-perdu"] };
const TYPES_MVT = { entree: "Entrée", sortie: "Sortie", ajustement: "Inventaire", vente: "Vente" };
const MOTIFS_SORTIE = ["Casse / abîmé", "Produit périmé", "Usage interne (cours, démonstration)", "Échantillon offert", "Retour fournisseur", "Autre"];
const etatPill = p => '<span class="pill ' + ETATS_P[p.etat][1] + '">' + ETATS_P[p.etat][0] + "</span>";
const venteNo = id => "V-" + String(id).padStart(5, "0");
const moisLabel = m => new Date(m + "-01T12:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
let LISTES_P = { categories: [], marques: [], fournisseurs: [] };
const dl = (id, arr) => '<datalist id="' + id + '">' + arr.map(v => '<option value="' + esc(v) + '">').join("") + "</datalist>";

const PRODUIT_FIELDS = isNew => [
  { k: "nom", label: "Nom du produit", req: true, full: true },
  { k: "reference", label: "Référence / code-barres", ph: "facultatif" }, { k: "categorie", label: "Catégorie", list: "dl-pcat", ph: "ex. Soins visage" },
  { k: "marque", label: "Marque", list: "dl-pmarque" }, { k: "fournisseur", label: "Fournisseur", list: "dl-pfour" },
  { k: "prix_achat", label: "Prix d’achat (DH)", type: "number" }, { k: "prix_vente", label: "Prix de vente (DH)", type: "number", req: true },
  ...(isNew ? [{ k: "stock_initial", label: "Quantité en stock aujourd’hui", type: "number" }] : []),
  { k: "seuil", label: "Alerte quand le stock descend à", type: "number", hint: " (unités)" },
  { k: "peremption", label: "Date de péremption", type: "date", hint: " (facultatif)" },
  { k: "notes", label: "Notes", type: "textarea", rows: 2 }
];
function editProduit(p, after) {
  const F = PRODUIT_FIELDS(!p.id);
  const { d } = subModal(p.id ? "Modifier le produit" : "Nouveau produit",
    dl("dl-pcat", LISTES_P.categories) + dl("dl-pmarque", LISTES_P.marques) + dl("dl-pfour", LISTES_P.fournisseurs) + formFields(F, p), "Enregistrer", async f => {
      if (missing(f, F)) return false;
      const r = await run(api("produit.save", { body: { produit: Object.assign({ id: p.id || 0, archive: p.archive || 0 }, readFields(f, F, {})) } }), "Produit enregistré.");
      after && after(r.id);
    });
  d.style.width = "min(640px, calc(100% - 24px))";
}
function mouvementProduit(p, type, after) {
  const titres = { entree: "Entrée de stock : " + p.nom, sortie: "Sortie de stock : " + p.nom, ajustement: "Inventaire : " + p.nom };
  const body = '<p class="muted" style="margin:0 0 12px">Stock actuel : <b>' + p.stock + "</b> unité(s)</p><div class=\"fields\">" +
    '<label><span>Date</span><input type="date" name="date" value="' + todayStr() + '"></label>' +
    (type === "ajustement" ? '<label><span>Quantité comptée en rayon</span><input type="number" min="0" name="n" value="' + Math.max(0, p.stock) + '" required></label>'
      : '<label><span>Quantité ' + (type === "entree" ? "reçue" : "sortie") + '</span><input type="number" min="1" name="n" required></label>') +
    (type === "entree" ? '<label><span>Prix d’achat unitaire (DH)</span><input type="number" min="0" name="prix" value="' + (p.prix_achat || "") + '"></label><label><span>Fournisseur / n° de facture</span><input name="note" value="' + esc(p.fournisseur || "") + '"></label>'
      : type === "sortie" ? '<label class="full"><span>Motif</span><select name="note">' + MOTIFS_SORTIE.map(m => "<option>" + m + "</option>").join("") + "</select></label>"
      : '<label class="full"><span>Note</span><input name="note" placeholder="ex. inventaire de fin de mois"></label>') + "</div>";
  subModal(titres[type], body, "Enregistrer", async f => {
    const n = f.elements.n.value;
    if (n === "") { toast("Indiquez la quantité.", true); return false; }
    await run(api("stock.mouvement", { body: { produit_id: p.id, type, quantite: +n, date: f.elements.date.value, prix: f.elements.prix ? +f.elements.prix.value : 0, note: f.elements.note.value } }),
      type === "entree" ? "Entrée enregistrée." : type === "sortie" ? "Sortie enregistrée." : "Inventaire enregistré.");
    after && after();
  });
}
async function openProduit(id, reload) {
  let R = await run(api("produit", { query: { id } }));
  const form = openModal("Fiche produit", '<div id="pr-box"></div>',
    '<button type="button" class="btn danger left" id="pr-del">Supprimer</button><button type="button" class="btn" id="pr-edit">Modifier</button><button type="button" class="btn primary" id="pr-sell">Vendre</button>');
  const refresh = async () => { R = await api("produit", { query: { id } }); draw(); reload && reload(); };
  function draw() {
    const p = R.produit, v = R.ventes;
    $("#pr-box").innerHTML =
      '<div class="etu-head"><span class="avatar big">' + svg("box", 30) + '</span><div class="etu-id"><h3>' + esc(p.nom) + "</h3><p>" + etatPill(p) +
        ' <span class="muted small">' + esc([p.reference, p.categorie, p.marque].filter(Boolean).join(" · ")) + "</span></p></div></div>" +
      '<div class="money-cards"><div class="' + (p.etat === "ok" ? "" : "due") + '"><span>En stock</span><b>' + p.stock + "</b></div><div><span>Prix de vente</span><b>" + money(p.prix_vente) + "</b></div>" +
        "<div><span>Prix d’achat</span><b>" + money(p.prix_achat) + "</b></div><div><span>Marge unitaire</span><b>" + money(p.prix_vente - p.prix_achat) + "</b></div>" +
        "<div><span>Vendus (total)</span><b>" + v.q + "</b></div><div><span>Chiffre d’affaires</span><b>" + money(v.ca) + "</b></div></div>" +
      (p.peremption ? '<p class="small ' + (p.peremption <= todayStr() ? "err" : "muted") + '" style="margin:0">Péremption : ' + fmtD(p.peremption) + "</p>" : "") +
      (p.archive ? '<p class="small muted" style="margin:0">Produit archivé : il n’apparaît plus dans les ventes. <button type="button" class="linkbtn" id="pr-unarch">Réactiver</button></p>' : "") +
      '<div class="addrow"><button type="button" class="btn primary" data-mv="entree">+ Entrée de stock</button><button type="button" class="btn" data-mv="sortie">− Sortie (casse, usage…)</button><button type="button" class="btn" data-mv="ajustement">Inventaire</button>' +
        '<span class="muted small">Seuil d’alerte : ' + p.seuil + "</span></div>" +
      (R.mouvements.length ? '<table class="mini"><thead><tr><th>Date</th><th>Mouvement</th><th class="num">Quantité</th><th>Détail</th><th></th></tr></thead><tbody>' +
        R.mouvements.map(m => "<tr><td>" + fmtD(m.date) + "</td><td>" + TYPES_MVT[m.type] + '</td><td class="num"><b class="' + (+m.quantite > 0 ? "plus" : "moins") + '">' + (+m.quantite > 0 ? "+" : "") + m.quantite + "</b></td><td>" +
          esc(m.type === "vente" ? venteNo(m.vente_id) + (m.client_nom ? " · " + m.client_nom : "") + " · " + money(m.prix) + " l’unité" : [m.note, +m.prix ? money(m.prix) + " l’unité" : ""].filter(Boolean).join(" · ")) +
          '</td><td class="acts">' + (m.type !== "vente" ? '<button type="button" class="ico" data-mdel="' + m.id + '" title="Annuler ce mouvement" aria-label="Annuler ce mouvement">✕</button>' : "") + "</td></tr>").join("") + "</tbody></table>"
        : '<p class="empty">Aucun mouvement de stock.</p>');
    $$("[data-mv]", form).forEach(b => b.onclick = () => mouvementProduit(p, b.dataset.mv, refresh));
    $$("[data-mdel]", form).forEach(b => b.onclick = async () => {
      if (!await confirmBox("Annuler ce mouvement de stock ?", "Annuler le mouvement")) return;
      try { await run(api("mouvement.delete", { body: { id: +b.dataset.mdel } }), "Mouvement annulé."); await refresh(); } catch { /* */ }
    });
    const un = $("#pr-unarch"); if (un) un.onclick = async () => { await run(api("produit.save", { body: { produit: Object.assign({}, p, { archive: 0 }) } }), "Produit réactivé."); refresh(); };
    $("#pr-sell").disabled = !!p.archive || p.stock <= 0;
  }
  draw();
  $("#pr-edit").onclick = () => editProduit(R.produit, refresh);
  $("#pr-sell").onclick = () => { modal.close(); nouvelleVente(reload, R.produit.id); };
  $("#pr-del").onclick = async () => {
    if (!await confirmBox("Supprimer « " + R.produit.nom + " » ? S’il a déjà été vendu, il sera archivé pour garder l’historique des ventes.")) return;
    const r = await run(api("produit.delete", { body: { id } }), "");
    toast(r.archive ? "Produit archivé (il a déjà des ventes)." : "Produit supprimé.");
    modal.close(); reload && reload();
  };
}

VIEWS.stock = async view => {
  topActions('<a class="btn" href="../api/admin.php?a=stock.csv">⬇ <span>Export Excel</span></a><button type="button" class="btn primary" id="pr-new">+ <span>Nouveau produit</span></button>');
  let filtre = S.params.get("filtre") || "", q = "", cat = "";
  view.innerHTML = '<div id="pr-kpi" class="kpis"></div><div class="toolbar"><div class="chips" id="pr-tabs">' +
    [["", "Tous"], ["bas", "Stock bas"], ["rupture", "Rupture"], ["archive", "Archivés"]].map(([k, l]) => '<button type="button" class="chip" data-f="' + k + '" aria-pressed="' + (k === filtre) + '">' + l + '<b data-n="' + k + '"></b></button>').join("") +
    '</div><input type="search" class="search" id="pr-q" placeholder="Rechercher : nom, référence, marque…"><select class="fsel" id="pr-cat"><option value="">Toutes les catégories</option></select></div>' +
    '<div class="table-wrap"><table><thead><tr><th>Produit</th><th>Catégorie</th><th class="num">Prix de vente</th><th class="num">Stock</th><th class="num">Vendus 30 j</th><th>État</th><th></th></tr></thead><tbody id="pr-body"><tr><td colspan="7" class="empty">Chargement…</td></tr></tbody></table></div>';
  let R;
  async function load() {
    R = await api("produits", { query: { filtre, q, categorie: cat } });
    LISTES_P = { categories: R.categories, marques: R.marques, fournisseurs: R.fournisseurs };
    const s = R.stats;
    $("#pr-kpi").innerHTML = '<div class="kpi"><b>' + s.n + "</b><span>produits actifs</span></div>" +
      '<div class="kpi"><b>' + money(s.va) + "</b><span>valeur du stock (prix d’achat)</span></div>" +
      '<div class="kpi"><b>' + money(s.vv) + "</b><span>valeur du stock (prix de vente)</span></div>" +
      '<div class="kpi' + (s.bas ? " alert" : "") + '"><b>' + s.bas + "</b><span>produit" + (s.bas > 1 ? "s" : "") + " à commander" + (s.rupture ? " dont " + s.rupture + " en rupture" : "") + "</span></div>";
    $$("[data-n]", view).forEach(b => b.textContent = b.dataset.n === "bas" ? s.bas || "" : b.dataset.n === "rupture" ? s.rupture || "" : "");
    const sel = $("#pr-cat");
    if (sel.options.length - 1 !== R.categories.length) sel.innerHTML = '<option value="">Toutes les catégories</option>' + R.categories.map(c => "<option" + (c === cat ? " selected" : "") + ">" + esc(c) + "</option>").join("");
    sel.hidden = !R.categories.length;
    $("#pr-body").innerHTML = R.produits.length ? R.produits.map(p => '<tr data-id="' + p.id + '"><td><b>' + esc(p.nom) + '</b><span class="sub">' + esc([p.reference, p.marque].filter(Boolean).join(" · ") || "—") + "</span></td><td>" + esc(p.categorie || "—") +
      '</td><td class="num">' + money(p.prix_vente) + '</td><td class="num"><b>' + p.stock + '</b><span class="sub">alerte ≤ ' + p.seuil + '</span></td><td class="num">' + p.vendus + "</td><td>" + etatPill(p) +
      '</td><td class="acts">' + (p.archive ? "" : '<button type="button" class="btn sm" data-in="' + p.id + '">+ Entrée</button>' + (p.stock > 0 ? '<button type="button" class="btn sm primary" data-sell="' + p.id + '">Vendre</button>' : "")) + "</td></tr>").join("")
      : '<tr><td colspan="7" class="empty">' + (q || cat || filtre ? "Aucun produit ne correspond." : "Aucun produit. Commencez par « + Nouveau produit ».") + "</td></tr>";
  }
  $("#pr-new").onclick = () => editProduit({ seuil: 3 }, () => load());
  $("#pr-tabs").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; filtre = b.dataset.f; $$("#pr-tabs .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); load(); };
  let t; $("#pr-q").oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim(); load(); }, 250); };
  $("#pr-cat").onchange = e => { cat = e.target.value; load(); };
  $("#pr-body").onclick = e => {
    const inb = e.target.closest("[data-in]"), sell = e.target.closest("[data-sell]");
    if (inb) return mouvementProduit(R.produits.find(p => p.id === +inb.dataset.in), "entree", load);
    if (sell) return nouvelleVente(load, +sell.dataset.sell);
    const tr = e.target.closest("tr[data-id]"); if (tr && !e.target.closest(".acts")) openProduit(+tr.dataset.id, load);
  };
  load().catch(e => toast(e.message, true));
};

async function nouvelleVente(after, pid) {
  const r = await run(api("produits", { query: {} }));
  const dispo = r.produits.filter(p => p.stock > 0);
  if (!dispo.length) return toast("Aucun produit en stock à vendre.", true);
  const opt = sel => '<option value="">Choisir un produit…</option>' + dispo.map(p => '<option value="' + p.id + '"' + (p.id === sel ? " selected" : "") + ">" + esc(p.nom) + " · " + money(p.prix_vente) + " · stock " + p.stock + "</option>").join("");
  const ligne = sel => '<div class="vl"><select name="p" aria-label="Produit">' + opt(sel) + '</select><input type="number" name="q" min="1" value="1" aria-label="Quantité"><input type="number" name="u" min="0" aria-label="Prix unitaire (DH)"><b class="vl-t"></b><button type="button" class="ico" data-rm aria-label="Retirer la ligne">✕</button></div>';
  const { d, f } = subModal("Nouvelle vente",
    '<div class="vl vl-h"><span>Produit</span><span>Qté</span><span>Prix unit. (DH)</span><span class="num">Total</span><span></span></div><div id="vl-list">' + ligne(pid || null) + '</div>' +
    '<p style="margin:6px 0 16px"><button type="button" class="btn sm" id="vl-add">+ Ajouter un produit</button></p>' +
    '<div class="fields"><label><span>Client (facultatif)</span><input name="cn" placeholder="Nom"></label><label><span>Téléphone</span><input name="ct" type="tel"></label>' +
    '<label><span>Date</span><input type="date" name="date" value="' + todayStr() + '"></label><label><span>Mode de paiement</span><select name="mode">' + MODES.map(m => "<option>" + m + "</option>").join("") + "</select></label>" +
    '<label><span>Remise (DH)</span><input type="number" min="0" name="remise" value="0"></label><label><span>Note</span><input name="note"></label></div>' +
    '<p class="vente-total">Total à encaisser : <b id="vl-total">0 DH</b></p>', "Enregistrer la vente", async form => {
      const lignes = $$(".vl:not(.vl-h)", form).map(l => ({ produit_id: +l.querySelector("[name=p]").value, quantite: +l.querySelector("[name=q]").value, prix: +l.querySelector("[name=u]").value })).filter(l => l.produit_id && l.quantite > 0);
      if (!lignes.length) { toast("Choisissez au moins un produit.", true); return false; }
      const e = form.elements;
      const res = await run(api("vente.save", { body: { lignes, client_nom: e.cn.value, client_tel: e.ct.value, date: e.date.value, mode: e.mode.value, remise: +e.remise.value || 0, note: e.note.value } }), "Vente enregistrée.");
      after && after();
      setTimeout(() => openVente(res.id, after), 50);
    });
  d.style.width = "min(760px, calc(100% - 24px))";
  const list = $("#vl-list", d);
  const total = () => {
    let s = 0;
    $$(".vl:not(.vl-h)", d).forEach(l => { const t = (+l.querySelector("[name=q]").value || 0) * (+l.querySelector("[name=u]").value || 0); s += t; l.querySelector(".vl-t").textContent = money(t); });
    $("#vl-total", d).textContent = money(Math.max(0, s - (+f.elements.remise.value || 0)));
  };
  const setPrix = l => { const p = dispo.find(x => x.id === +l.querySelector("[name=p]").value); l.querySelector("[name=u]").value = p ? p.prix_vente : ""; l.querySelector("[name=q]").max = p ? p.stock : ""; };
  $$(".vl:not(.vl-h)", d).forEach(setPrix);
  $("#vl-add", d).onclick = () => { list.insertAdjacentHTML("beforeend", ligne(null)); total(); };
  d.addEventListener("change", e => { const l = e.target.closest(".vl"); if (l && e.target.name === "p") setPrix(l); total(); });
  d.addEventListener("input", total);
  list.onclick = e => { const b = e.target.closest("[data-rm]"); if (b && $$(".vl", list).length > 1) { b.closest(".vl").remove(); total(); } };
  total();
}
async function openVente(id, after) {
  const r = await run(api("vente", { query: { id } }));
  const v = r.vente, sous = r.lignes.reduce((n, l) => n + l.quantite * l.prix, 0);
  const recu = '<div class="recu"><p><b>' + venteNo(v.id) + "</b> · " + fmtD(v.date) + (v.client_nom ? " · " + esc(v.client_nom) : "") + (v.client_tel ? " · " + esc(v.client_tel) : "") + "</p>" +
    '<table class="mini"><thead><tr><th>Produit</th><th class="num">Qté</th><th class="num">Prix unit.</th><th class="num">Total</th></tr></thead><tbody>' +
    r.lignes.map(l => "<tr><td>" + esc(l.nom) + '</td><td class="num">' + l.quantite + '</td><td class="num">' + money(l.prix) + '</td><td class="num">' + money(l.quantite * l.prix) + "</td></tr>").join("") + "</tbody></table>" +
    (+v.remise ? '<p class="num">Sous-total : ' + money(sous) + "<br>Remise : −" + money(v.remise) + "</p>" : "") +
    '<p class="vente-total">Total : <b>' + money(v.total) + "</b>" + (v.mode ? ' <span class="muted small">· ' + esc(v.mode) + "</span>" : "") + "</p>" + (v.note ? '<p class="muted small">' + esc(v.note) + "</p>" : "") + "</div>";
  const { d } = subModal("Vente " + venteNo(v.id), recu, "Fermer", () => {},
    '<button type="button" class="btn danger left" data-vdel>Annuler la vente</button><button type="button" class="btn" data-print>Imprimer le reçu</button>' +
    (v.client_tel ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(waHref(v.client_tel, "Bonjour" + (v.client_nom ? " " + v.client_nom.split(" ")[0] : "") + ", merci pour votre achat chez Gysma Santé ! Récapitulatif " + venteNo(v.id) + " : " +
      r.lignes.map(l => l.quantite + " × " + l.nom).join(", ") + ". Total : " + v.total + " DH.")) + '">WhatsApp</a>' : ""));
  $("[data-no].btn", d)?.remove();
  $("[data-print]", d).onclick = () => {
    const w = window.open("", "_blank", "width=420,height=640");
    if (!w) return toast("Autorisez les fenêtres pop-up pour imprimer.", true);
    w.document.write('<!doctype html><meta charset="utf-8"><title>Reçu ' + venteNo(v.id) + '</title><style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{padding:5px 2px;border-bottom:1px solid #ddd;text-align:left}.num{text-align:right}.vente-total{font-size:16px}.muted{color:#666}</style>' +
      "<h1>Gysma Santé</h1><p class=\"muted\">Reçu de vente</p>" + recu.replace(/<span class="sub">.*?<\/span>/g, "") + '<p class="muted">Merci pour votre achat.</p><script>print()<\/script>');
    w.document.close();
  };
  $("[data-vdel]", d).onclick = async () => {
    if (!await confirmBox("Annuler la vente " + venteNo(v.id) + " ? Les produits reviennent en stock.", "Annuler la vente")) return;
    await run(api("vente.delete", { body: { id: v.id } }), "Vente annulée, stock rétabli.");
    d.close(); after && after();
  };
}

VIEWS.ventes = async view => {
  topActions('<a class="btn" href="../api/admin.php?a=stock.csv&quoi=ventes">⬇ <span>Export Excel</span></a><button type="button" class="btn primary" id="v-new">+ <span>Nouvelle vente</span></button>');
  let mois = todayStr().slice(0, 7), q = "";
  view.innerHTML = '<div class="toolbar"><select class="fsel" id="v-m"><option value="">Toutes les périodes</option></select><input type="search" class="search" id="v-q" placeholder="Rechercher : client, produit…"></div>' +
    '<div id="v-kpi" class="kpis"></div><div class="grid2 g-wide"><div class="table-wrap"><table><thead><tr><th>Vente</th><th>Client</th><th>Produits</th><th class="num">Total</th><th class="num">Marge</th></tr></thead><tbody id="v-body"><tr><td colspan="5" class="empty">Chargement…</td></tr></tbody></table></div><div id="v-top"></div></div>';
  let R;
  async function load() {
    R = await api("ventes", { query: { mois, q } });
    const sel = $("#v-m");
    if (sel.options.length === 1) {
      const ms = R.parMois.map(m => m.m); if (!ms.includes(mois)) ms.unshift(mois);
      ms.forEach(m => { const x = R.parMois.find(y => y.m === m); sel.insertAdjacentHTML("beforeend", '<option value="' + m + '"' + (m === mois ? " selected" : "") + ">" + esc(moisLabel(m)) + (x ? " · " + money(x.total) : "") + "</option>"); });
    }
    const ca = R.ventes.reduce((n, v) => n + v.total, 0), mg = R.ventes.reduce((n, v) => n + v.marge, 0);
    $("#v-kpi").innerHTML = '<div class="kpi"><b>' + money(ca) + "</b><span>chiffre d’affaires" + (mois ? " · " + esc(moisLabel(mois)) : "") + "</span></div>" +
      '<div class="kpi"><b>' + R.ventes.length + "</b><span>vente" + (R.ventes.length > 1 ? "s" : "") + "</span></div>" +
      '<div class="kpi"><b>' + money(mg) + "</b><span>marge brute" + (ca ? " (" + Math.round(mg / ca * 100) + " %)" : "") + "</span></div>" +
      '<div class="kpi"><b>' + money(R.ventes.length ? Math.round(ca / R.ventes.length) : 0) + "</b><span>panier moyen</span></div>";
    $("#v-body").innerHTML = R.ventes.length ? R.ventes.map(v => '<tr data-id="' + v.id + '"><td class="nowrap"><b>' + venteNo(v.id) + '</b><span class="sub">' + fmtD(v.date) + "</span></td><td>" + esc(v.client_nom || "—") + '<span class="sub">' + esc(v.client_tel || "") +
      "</span></td><td>" + esc(v.detail || "") + (v.remise ? '<span class="sub">remise ' + money(v.remise) + "</span>" : "") + '</td><td class="num"><b>' + money(v.total) + '</b><span class="sub">' + esc(v.mode) + '</span></td><td class="num">' + money(v.marge) + "</td></tr>").join("")
      : '<tr><td colspan="5" class="empty">Aucune vente' + (mois ? " sur cette période" : "") + ".</td></tr>";
    const maxQ = Math.max(1, ...R.top.map(t => +t.q));
    $("#v-top").innerHTML = '<div class="card"><h2>Meilleures ventes</h2>' + (R.top.length ? '<ul class="bars">' + R.top.map(t => "<li><span>" + esc(t.nom) + "</span><b>" + t.q + '</b><i style="--w:' + (t.q / maxQ * 100) + '%"></i></li>').join("") + "</ul>" : '<p class="empty">Pas encore de ventes.</p>') + "</div>";
  }
  $("#v-new").onclick = () => nouvelleVente(load);
  $("#v-m").onchange = e => { mois = e.target.value; load(); };
  let t; $("#v-q").oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim(); load(); }, 250); };
  $("#v-body").onclick = e => { const tr = e.target.closest("tr[data-id]"); if (tr) openVente(+tr.dataset.id, load); };
  load().catch(e => toast(e.message, true));
};

/* ---------- Saisie intelligente : un texte libre → fiches étudiants / produits à vérifier puis insérer ---------- */
const SAISIE_EX = "Ex. : Salma Bennani, 0661 22 33 44, de Casablanca, veut s’inscrire en aide-soignante, bac +2, elle passera payer 2000 dh lundi.\n" +
  "Reçu 12 crèmes solaires SPF50 La Roche, achat 95 dh, à vendre 180 dh.";
const SA_CLIENT_KEYS = ["nom", "tel", "email", "cin", "naissance", "sexe", "nationalite", "ville", "adresse", "niveau", "profil", "formation", "groupe_id", "statut", "montant", "notes"];
const saFields = type => type === "client" ? ETU_FIELDS().filter(f => SA_CLIENT_KEYS.includes(f.k)) : PRODUIT_FIELDS(true);

VIEWS.saisie = async view => {
  await loadGroupes().catch(() => {});
  view.innerHTML = '<div id="sa-setup"></div><div class="card sa-card"><div id="sa-warn" class="sa-warn" hidden></div>' +
    '<label class="sa-label" for="sa-texte"><b>Décrivez les étudiants ou les produits à ajouter</b><span class="muted small"> : notes, message WhatsApp, facture… Claude repère les informations et prépare les fiches. Rien n’est enregistré avant votre validation.</span></label>' +
    '<textarea id="sa-texte" rows="7" placeholder="' + esc(SAISIE_EX) + '"></textarea>' +
    '<div class="sa-bar"><span class="muted small" id="sa-n">0 / 8000</span><button type="button" class="btn" id="sa-clear">Effacer</button><button type="button" class="btn primary" id="sa-go">Analyser le texte</button></div></div>' +
    '<div id="sa-res"></div>';
  const ta = $("#sa-texte"), warn = $("#sa-warn");
  try { ta.value = sessionStorage.getItem("gs-saisie") || ""; } catch { /* */ }
  const count = () => { $("#sa-n").textContent = ta.value.length + " / 8000"; try { sessionStorage.setItem("gs-saisie", ta.value); } catch { /* */ } };
  ta.oninput = count; count();
  $("#sa-clear").onclick = () => { ta.value = ""; count(); warn.hidden = true; $("#sa-res").innerHTML = ""; ta.focus(); };
  let C = { sdk: true, cle: true };
  try { C = await api("saisie.config"); } catch { /* */ }
  if (!C.sdk || !C.cle) $("#sa-setup").innerHTML = '<div class="card sa-alert"><b>À configurer avant la première utilisation :</b><ul>' +
    (!C.sdk ? "<li>le module Claude (SDK) doit être installé sur le serveur ;</li>" : "") +
    (!C.cle ? '<li>ajoutez votre clé API Claude dans <a href="#reglages">Réglages</a>.</li>' : "") + "</ul></div>";

  let fiches = [];
  function showWarn(nonCompris) {
    const lines = [];
    const nc = fiches.filter(f => f.type === "client").length, np = fiches.length - nc;
    fiches.forEach((f, i) => {
      const nom = f.data.nom || (f.type === "client" ? "Étudiant sans nom" : "Produit sans nom");
      if (f.manque.length) lines.push('<li class="bad"><b>Fiche ' + (i + 1) + " · " + esc(nom) + "</b> : il manque " + esc(f.manque.join(", ")) + ".</li>");
      if (f.doublon) lines.push('<li><b>Fiche ' + (i + 1) + " · " + esc(nom) + "</b> : existe déjà (" + esc(f.doublon.nom) + ").</li>");
    });
    (nonCompris || []).forEach(t => lines.push('<li>Passage non compris : « ' + esc(t) + " »</li>"));
    warn.innerHTML = '<p class="sa-sum">' + (fiches.length ? "<b>" + fiches.length + " fiche" + (fiches.length > 1 ? "s" : "") + " détectée" + (fiches.length > 1 ? "s" : "") + "</b> : " +
      [nc ? nc + " étudiant" + (nc > 1 ? "s" : "") : "", np ? np + " produit" + (np > 1 ? "s" : "") : ""].filter(Boolean).join(", ") : "<b>Aucune fiche détectée</b> dans ce texte.") +
      (lines.length ? " · ⚠ " + lines.length + " point" + (lines.length > 1 ? "s" : "") + " à vérifier" : " · tout est complet ✓") + "</p>" + (lines.length ? "<ul>" + lines.join("") + "</ul>" : "");
    warn.className = "sa-warn" + (lines.length ? " has" : " ok");
    warn.hidden = false;
  }
  function card(f, i) {
    const F = saFields(f.type);
    const obj = Object.assign(f.type === "client" ? { statut: "nouveau" } : { seuil: 3 }, f.data);
    const tags = [
      f.manque.length ? '<li class="bad">Il manque : <b>' + esc(f.manque.join(", ")) + "</b></li>" : "",
      f.conseil.length ? '<li class="mid">À compléter si possible : ' + esc(f.conseil.join(", ")) + "</li>" : "",
      ...f.alertes.map(a => "<li>" + esc(a) + "</li>")
    ].join("");
    const dup = f.doublon ? '<div class="sa-dup">Déjà dans la base : <b>' + esc(f.doublon.nom) + "</b>" + (f.doublon.detail ? ' <span class="muted">(' + esc(f.doublon.detail) + ")</span>" : "") +
      (f.type === "client" ? ' <button type="button" class="btn sm" data-open>Ouvrir la fiche</button>'
        : (f.data.stock_initial ? ' <button type="button" class="btn sm primary" data-addstock>Ajouter ' + f.data.stock_initial + " au stock existant</button>" : "") + ' <button type="button" class="btn sm" data-open>Ouvrir le produit</button>') + "</div>" : "";
    return '<form class="card sa-fiche" data-i="' + i + '" novalidate><div class="card-head"><h2><span class="pill ' + (f.type === "client" ? "st-contacte" : "st-attente") + '">' + (f.type === "client" ? "Étudiant / client" : "Produit") + "</span> " +
      esc(f.data.nom || "Sans nom") + '</h2><span class="sa-state"></span></div>' +
      (f.extrait ? '<p class="sa-extrait">« ' + esc(f.extrait) + " »</p>" : "") + (tags ? '<ul class="sa-tags">' + tags + "</ul>" : "") + dup +
      formFields(F, obj) +
      '<p class="sa-acts"><button type="button" class="btn" data-skip>Ignorer</button>' + (f.doublon && f.type === "client" ? '<button type="button" class="btn primary" data-merge>Compléter la fiche existante</button>' : '<button type="button" class="btn primary" data-ins>Insérer</button>') + "</p></form>";
  }
  function draw(nonCompris) {
    showWarn(nonCompris);
    const ok = fiches.length > 1 ? '<p class="sa-all"><button type="button" class="btn primary" id="sa-all">Insérer toutes les fiches</button></p>' : "";
    $("#sa-res").innerHTML = villesDatalist() + fiches.map(card).join("") + ok;
    const fl = $("#sa-all"); if (fl) fl.onclick = async () => { for (const f of $$(".sa-fiche:not(.done):not(.skip)")) await insert(f, true); };
  }
  async function insert(form, quiet) {
    const f = fiches[+form.dataset.i], F = saFields(f.type);
    if (f.type === "produit" && missing(form, F)) return;
    if (f.type === "client" && !form.elements.nom.value.trim() && !form.elements.tel.value.trim()) return toast("Indiquez au moins un nom ou un téléphone.", true);
    const o = readFields(form, F, {});
    try {
      const r = f.type === "client"
        ? await api("client.save", { body: { client: Object.assign({ id: 0 }, o) } })
        : await api("produit.save", { body: { produit: Object.assign({ id: 0 }, o) } });
      done(form, f.type, r.id, f.type === "client" ? "Étudiant ajouté" : "Produit ajouté au stock");
      if (!quiet) toast(f.type === "client" ? "Fiche étudiant créée." : "Produit créé.");
    } catch (e) { toast((o.nom ? o.nom + " : " : "") + e.message, true); }
  }
  function done(form, type, id, label) {
    form.classList.add("done");
    $$("input,select,textarea,button", form).forEach(x => x.disabled = true);
    $(".sa-state", form).innerHTML = '<span class="pill st-inscrit">✓ ' + esc(label) + '</span> <button type="button" class="btn sm" data-see="' + type + ":" + id + '">Voir</button>';
  }
  $("#sa-res").onclick = async e => {
    const form = e.target.closest(".sa-fiche"); if (!form) return;
    const f = fiches[+form.dataset.i];
    const see = e.target.closest("[data-see]");
    if (see) { const [t, id] = see.dataset.see.split(":"); return t === "client" ? openClient(+id) : openProduit(+id); }
    if (e.target.closest("[data-ins]")) return insert(form);
    if (e.target.closest("[data-merge]")) {   // n'écrase rien : remplit seulement les champs vides de la fiche existante
      try {
        const cur = (await api("client", { query: { id: f.doublon.id } })).client, o = readFields(form, saFields("client"), {});
        const add = Object.keys(o).filter(k => k !== "statut" && (cur[k] === "" || cur[k] === null || cur[k] === 0 || cur[k] === undefined));
        if (o.notes && cur.notes && !cur.notes.includes(o.notes)) { o.notes = cur.notes + "\n" + o.notes; add.push("notes"); }
        const m = Object.assign({}, cur); add.forEach(k => m[k] = o[k]);
        await run(api("client.save", { body: { client: m } }), add.length ? "Fiche complétée : " + add.length + " information(s) ajoutée(s)." : "Rien de nouveau à ajouter.");
        done(form, "client", f.doublon.id, "Fiche existante complétée");
      } catch { /* */ }
      return;
    }
    if (e.target.closest("[data-skip]")) { form.classList.add("skip"); form.remove(); return; }
    if (e.target.closest("[data-open]")) return f.type === "client" ? openClient(f.doublon.id) : openProduit(f.doublon.id);
    if (e.target.closest("[data-addstock]")) {
      try {
        await run(api("stock.mouvement", { body: { produit_id: f.doublon.id, type: "entree", quantite: +f.data.stock_initial, prix: +(f.data.prix_achat || 0), note: f.data.fournisseur || "Saisie intelligente" } }), "Stock mis à jour.");
        done(form, "produit", f.doublon.id, "+" + f.data.stock_initial + " en stock");
      } catch { /* */ }
    }
  };
  $("#sa-go").onclick = async () => {
    const b = $("#sa-go");
    if (!ta.value.trim()) { toast("Écrivez ou collez d’abord une description.", true); return ta.focus(); }
    b.disabled = true; b.textContent = "Analyse en cours…";
    $("#sa-res").innerHTML = '<p class="muted">Claude lit le texte et prépare les fiches (10 à 30 secondes)…</p>';
    try {
      const r = await api("saisie.analyser", { body: { texte: ta.value } });
      fiches = r.fiches; draw(r.nonCompris);
    } catch (e) { $("#sa-res").innerHTML = ""; warn.className = "sa-warn has"; warn.innerHTML = '<p class="sa-sum"><b>Analyse impossible</b> : ' + esc(e.message) + "</p>"; warn.hidden = false; }
    b.disabled = false; b.textContent = "Analyser le texte";
  };
};
async function claudeCard() {
  const box = $("#ai-card"); if (!box) return;
  let C; try { C = await api("saisie.config"); } catch (e) { box.innerHTML = "<h2>Claude (saisie intelligente)</h2><p class=\"err\">" + esc(e.message) + "</p>"; return; }
  box.innerHTML = '<h2>Claude : saisie intelligente</h2><p class="muted" style="margin-top:0">La page <a href="#saisie">Saisie intelligente</a> envoie le texte que vous écrivez à Claude (Anthropic) pour préparer les fiches. ' +
    "Créez une clé sur <b>platform.claude.com</b> › API Keys, puis collez-la ici. Elle reste sur le serveur et n’est jamais affichée en entier.</p>" +
    (C.sdk ? "" : '<p class="err small">Le module Claude n’est pas encore installé sur le serveur.</p>') +
    '<div class="fields"><label class="full"><span>Clé API Claude' + (C.cle ? ' <span class="hint">(actuelle : ' + esc(C.cleMasquee) + ")</span>" : "") + '</span><input type="password" id="ai-key" autocomplete="off" placeholder="sk-ant-…"></label></div>' +
    '<p style="margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" id="ai-save">Enregistrer la clé</button>' + (C.cle ? '<button type="button" class="btn danger" id="ai-del">Retirer la clé</button>' : "") + "</p>";
  $("#ai-save").onclick = async () => { const k = $("#ai-key").value.trim(); if (!k) return toast("Collez la clé API.", true); try { await run(api("saisie.cle", { body: { cle: k } }), "Clé enregistrée."); claudeCard(); } catch { /* */ } };
  const del = $("#ai-del"); if (del) del.onclick = async () => { if (!await confirmBox("Retirer la clé API Claude ? La saisie intelligente ne fonctionnera plus.", "Retirer")) return; await run(api("saisie.cle", { body: { cle: "" } }), "Clé retirée."); claudeCard(); };
}

/* ---------- Appels : import CSV / Excel puis enchaînement des appels un par un ---------- */
const RES = {
  interesse: ["Intéressé", "st-contacte"], inscrit: ["Inscrit", "st-inscrit"], rappeler: ["À rappeler", "st-attente"],
  pas_reponse: ["Pas de réponse", "st-nouveau"], pas_interesse: ["Pas intéressé", "st-perdu"], faux_numero: ["Faux numéro", "st-refuse"], a_appeler: ["À appeler", "st-termine"]
};
const apReste = s => { const rel = s.restant - s.statuts.a_appeler; return (s.statuts.a_appeler ? " · " + s.statuts.a_appeler + " à appeler" : "") + (rel > 0 ? " · " + rel + " à relancer" : ""); };
const resPill = r => { const k = String(r || "").split(" ")[0]; const x = RES[k] || [k, ""]; return '<span class="pill ' + x[1] + '">' + esc(x[0]) + "</span>"; };
const fmtRappel = s => { if (!s) return ""; const [d, h] = s.split("T"); return (d === todayStr() ? "aujourd’hui" : fmtD(d)) + " à " + h.replace(":", "h"); };
const localDT = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "T" + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");

/* Lecture des fichiers : CSV (séparateur ; , ou tabulation) et Excel .xlsx (zip lu sans bibliothèque) */
function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const sep = [";", ",", "\t"].map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), files = {};
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("Fichier Excel illisible.");
  let p = v.getUint32(e + 16, true);
  const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    files[name] = { method, size, off };
    p += 46 + nl + xl + cl;
  }
  return async name => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
    const data = u8.subarray(start, start + f.size);
    if (f.method === 0) return dec.decode(data);
    const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(s).text();
  };
}
async function parseXLSX(buf) {
  const get = await unzip(buf), dom = s => new DOMParser().parseFromString(s, "application/xml");
  const shared = [];
  const ss = await get("xl/sharedStrings.xml");
  if (ss) dom(ss).querySelectorAll("si").forEach(si => shared.push([...si.getElementsByTagName("t")].map(t => t.textContent).join("")));
  // Première feuille du classeur (dans l'ordre des onglets)
  let path = "xl/worksheets/sheet1.xml";
  const wb = await get("xl/workbook.xml"), rels = await get("xl/_rels/workbook.xml.rels");
  if (wb && rels) {
    const sh = dom(wb).getElementsByTagName("sheet")[0];
    const rid = sh && (sh.getAttribute("r:id") || sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"));
    const rel = rid && [...dom(rels).getElementsByTagName("Relationship")].find(r => r.getAttribute("Id") === rid);
    if (rel) path = "xl/" + rel.getAttribute("Target").replace(/^\/?xl\//, "").replace(/^\//, "");
  }
  const xml = await get(path); if (!xml) throw new Error("Aucune feuille trouvée dans le fichier Excel.");
  const col = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const rows = [];
  [...dom(xml).getElementsByTagName("row")].forEach(r => {
    const out = [];
    [...r.getElementsByTagName("c")].forEach(c => {
      const t = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0];
      let val = t === "inlineStr" ? [...c.getElementsByTagName("t")].map(x => x.textContent).join("") : vEl ? vEl.textContent : "";
      if (t === "s") val = shared[+val] ?? "";
      else if (!t && /^\d+(\.\d+)?E\+\d+$/i.test(val)) val = String(Math.round(+val));   // 6.61E+08 → 661000000
      out[col(c.getAttribute("r") || "A1")] = val;
    });
    rows.push([...out].map(x => x ?? ""));
  });
  return rows.filter(r => r.some(x => String(x).trim()));
}
const COLS = [["nom", "Nom"], ["prenom", "Prénom"], ["tel", "Téléphone"], ["ville", "Ville"], ["formation", "Formation"], ["email", "E-mail"], ["profil", "Profession"], ["note", "Note"]];
const COL_HINTS = { nom: /^(nom|name|nom complet|full ?name|client|candidat|etudiant)/, prenom: /^(prenom|first)/, tel: /(tel|phone|mobile|gsm|portable|numero|whatsapp|n°)/,
  ville: /(ville|city|localite)/, formation: /(formation|cours|interet|interess|programme|specialite)/, email: /(mail|courriel)/, profil: /(profession|metier|profil|travail)/, note: /(note|remarque|comment|message)/ };
function guessCols(header) {
  const m = {}; const used = new Set();
  COLS.forEach(([k]) => { const i = header.findIndex((h, j) => !used.has(j) && COL_HINTS[k].test(norm(h).trim())); if (i >= 0) { m[k] = i; used.add(i); } });
  return m;
}
async function importAppels(after) {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  inp.hidden = true; document.body.appendChild(inp);   // dans la page : certains navigateurs mobiles l'exigent
  inp.onchange = async () => {
    const file = inp.files[0]; inp.remove(); if (!file) return;
    let rows;
    try {
      if (/\.xls$/i.test(file.name)) throw new Error("Ancien format .xls : ouvrez-le dans Excel et enregistrez-le en .xlsx ou .csv.");
      rows = /\.xlsx$/i.test(file.name) ? await parseXLSX(await file.arrayBuffer()) : parseCSV(await file.text());
    } catch (e) { return toast(e.message || "Fichier illisible.", true); }
    if (!rows.length) return toast("Le fichier est vide.", true);
    const width = Math.max(...rows.map(r => r.length));
    let header = rows[0].map(String), hasHeader = !rows[0].some(x => String(x).replace(/\D/g, "").length >= 9);
    if (!hasHeader) header = Array.from({ length: width }, (_, i) => "Colonne " + String.fromCharCode(65 + i));
    let map = guessCols(header);
    if (map.tel === undefined) { const i = [...Array(width).keys()].find(j => rows.slice(hasHeader ? 1 : 0, 20).some(r => String(r[j] || "").replace(/\D/g, "").length >= 9)); if (i !== undefined) map.tel = i; }
    const data = rows.slice(hasHeader ? 1 : 0);
    const opts = sel => '<option value="">— aucune —</option>' + header.map((h, i) => '<option value="' + i + '"' + (sel === i ? " selected" : "") + ">" + esc(h || "Colonne " + (i + 1)) + "</option>").join("");
    const body = '<p class="muted" style="margin:0 0 12px">' + data.length + " ligne" + (data.length > 1 ? "s" : "") + " dans <b>" + esc(file.name) + "</b>. Vérifiez quelle colonne correspond à quoi :</p>" +
      '<div class="fields"><label class="full"><span>Nom de la liste</span><input name="nom" value="' + esc(file.name.replace(/\.\w+$/, "")) + '"></label>' +
      COLS.map(([k, l]) => '<label><span>' + l + (k === "tel" ? " *" : "") + '</span><select name="c_' + k + '">' + opts(map[k]) + "</select></label>").join("") +
      '<label class="full"><span>Formation pour tout le monde (si la colonne est vide)</span><select name="fdef"><option value="">—</option>' + formationsList().map(n => "<option>" + esc(n) + "</option>").join("") + "</select></label></div>" +
      '<div id="imp-prev"></div>';
    const { d, f } = subModal("Importer une liste d’appels", body, "Importer et commencer", async form => {
      const ix = k => form.elements["c_" + k].value === "" ? -1 : +form.elements["c_" + k].value;
      if (ix("tel") < 0) { toast("Choisissez la colonne du téléphone.", true); return false; }
      const lignes = data.map(r => { const o = {}; COLS.forEach(([k]) => { const i = ix(k); o[k] = i >= 0 ? String(r[i] ?? "").trim() : ""; });
        o.nom = [o.prenom, o.nom].filter(Boolean).join(" "); delete o.prenom; return o; });
      const res = await run(api("campagne.import", { body: { nom: form.elements.nom.value, formation: form.elements.fdef.value, lignes } }));
      const n = res.resultat;
      toast(n.crees + " fiche(s) créée(s), " + n.existants + " déjà connue(s)" + (n.ignores ? ", " + n.ignores + " sans numéro valide" : "") + (n.doublons ? ", " + n.doublons + " doublon(s)" : "") + ".");
      after && after(res.id);
    });
    d.style.width = "min(720px, calc(100% - 24px))";
    const prev = () => {
      const ix = k => f.elements["c_" + k].value === "" ? -1 : +f.elements["c_" + k].value;
      $("#imp-prev", d).innerHTML = '<p class="small muted" style="margin:14px 0 6px">Aperçu des 5 premières lignes :</p><div class="table-wrap"><table class="mini"><thead><tr><th>Nom</th><th>Téléphone</th><th>Ville</th><th>Formation</th></tr></thead><tbody>' +
        data.slice(0, 5).map(r => { const g = k => ix(k) >= 0 ? String(r[ix(k)] ?? "") : ""; return "<tr><td>" + esc([g("prenom"), g("nom")].filter(Boolean).join(" ") || "—") + "</td><td>" + esc(g("tel") || "⚠ vide") + "</td><td>" + esc(g("ville")) + "</td><td>" + esc(g("formation")) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    };
    f.addEventListener("change", prev); prev();
  };
  inp.click();
}

VIEWS.appels = async view => {
  const cid = +S.params.get("liste") || 0;
  if (cid) return sessionAppels(view, cid);
  topActions('<button type="button" class="btn primary" id="ap-imp">⬆ <span>Importer un fichier (CSV, Excel)</span></button>');
  $("#ap-imp").onclick = () => importAppels(id => location.hash = "#appels?liste=" + id);
  view.innerHTML = '<p class="muted">Chargement…</p>';
  const R = await api("campagnes");
  const dus = R.rappels.filter(r => r.rappel_le <= R.maintenant);
  view.innerHTML =
    '<div class="card ap-help"><b>Comment ça marche :</b> importez un fichier Excel ou CSV avec une colonne de téléphones. Ouvrez ensuite l’admin <b>sur votre téléphone</b> et lancez la liste : chaque numéro s’ouvre dans le composeur, vous appuyez sur Appeler, vous notez le résultat, et le suivant s’ouvre tout seul.</div>' +
    (R.rappels.length ? '<div class="card"><div class="card-head"><h2>Rappels prévus' + (dus.length ? ' <span class="pill st-refuse">' + dus.length + " à faire maintenant</span>" : "") + '</h2></div><ul class="bars">' +
      R.rappels.map(r => "<li><span><b>" + esc(r.nom || r.tel) + '</b> <span class="muted">· ' + esc(r.campagne) + " · " + fmtRappel(r.rappel_le) + '</span></span><a class="btn sm' + (r.rappel_le <= R.maintenant ? " primary" : "") + '" href="#appels?liste=' + r.campagne_id + "&appel=" + r.id + '">Appeler</a></li>').join("") + "</ul></div>" : "") +
    (R.campagnes.length ? '<div class="cards">' + R.campagnes.map(k => {
      const s = k.stats, pct = s.total ? Math.round(s.faits / s.total * 100) : 0;
      return '<div class="card gcard"><div class="card-head"><h2>' + esc(k.nom) + '</h2><span class="muted small">' + fmtTs(+k.created).split(" · ")[0] + "</span></div>" +
        '<div class="ap-prog"><i style="width:' + pct + '%"></i></div><p class="small muted" style="margin:0">' + s.faits + " / " + s.total + " appelés" + apReste(s) + "</p>" +
        '<p class="ap-chiffres">' + ["inscrit", "interesse", "rappeler", "pas_reponse", "pas_interesse"].filter(x => s.statuts[x]).map(x => resPill(x) + " " + s.statuts[x]).join(" ") + "</p>" +
        '<p style="margin:0;display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary" href="#appels?liste=' + k.id + '">' + (s.faits ? "Continuer" : "Commencer les appels") + '</a><a class="btn" href="#appels?liste=' + k.id + '&vue=liste">Voir la liste</a></p></div>';
    }).join("") + "</div>" : '<p class="empty">Aucune liste d’appels. Importez un fichier pour commencer.</p>');
};

async function sessionAppels(view, cid) {
  if (S.params.get("vue") === "liste") return listeAppels(view, cid);
  topActions('<a class="btn" href="#appels">← <span>Listes</span></a><a class="btn" href="#appels?liste=' + cid + '&vue=liste">Voir la liste</a>');
  let auto = true; try { auto = localStorage.getItem("gs-auto-appel") !== "0"; } catch { /* */ }
  const sauf = []; let cur = null, timer = null;
  const first = +S.params.get("appel") || 0;
  async function load(id) {
    clearInterval(timer);
    view.innerHTML = '<p class="muted">Chargement…</p>';
    const r = id ? await api("appel.get", { query: { id } }) : await api("appel.suivant", { query: { campagne: cid, sauf: sauf.join(",") } });
    cur = r.appel; draw(r.stats);
  }
  function draw(st) {
    const pct = st.total ? Math.round(st.faits / st.total * 100) : 0;
    const head = '<div class="ap-top"><div class="ap-prog"><i style="width:' + pct + '%"></i></div><span class="small muted">' + st.faits + " / " + st.total + " appelés" + apReste(st) + "</span>" +
      '<label class="check small"><input type="checkbox" id="ap-auto"' + (auto ? " checked" : "") + "> Ouvrir le numéro suivant automatiquement</label></div>";
    if (!cur) {
      view.innerHTML = head + '<div class="card ap-fin"><h2>' + (st.restant ? "Plus personne à appeler pour l’instant" : "Liste terminée 🎉") + "</h2><p class=\"muted\">" +
        (st.restant ? "Les personnes sans réponse reviennent 2 heures après la dernière tentative, et les rappels à l’heure prévue." : "Tous les contacts ont été appelés.") +
        '</p><p><a class="btn" href="#appels?liste=' + cid + '&vue=liste">Voir les résultats</a> <a class="btn" href="#appels">Toutes les listes</a></p></div>';
      wireAuto(); return;
    }
    const c = cur, tel = String(c.tel || "");
    view.innerHTML = head +
      '<div class="card ap-card"><div class="ap-who"><h2>' + esc(c.nom || "Sans nom") + "</h2>" +
      '<p class="muted">' + esc([c.ville, c.formation].filter(Boolean).join(" · ") || "Aucune autre information") + "</p>" +
      (+c.tentatives ? '<p class="small">' + resPill(c.statut) + " · tentative n° " + (+c.tentatives + 1) + (c.rappel_le ? " · rappel prévu " + fmtRappel(c.rappel_le) : "") + "</p>" : "") +
      (c.notes ? '<p class="ap-notes">' + esc(c.notes) + "</p>" : "") + "</div>" +
      '<a class="ap-call" id="ap-call" href="tel:' + esc(tel.replace(/[^\d+]/g, "")) + '">📞 ' + esc(tel) + "</a>" +
      '<p class="ap-count" id="ap-count" hidden></p>' +
      '<div class="ap-res">' + ["interesse", "inscrit", "rappeler", "pas_reponse", "pas_interesse", "faux_numero"].map(k => '<button type="button" class="btn ap-' + k + '" data-res="' + k + '">' + RES[k][0] + "</button>").join("") + "</div>" +
      '<div id="ap-rappel" class="ap-rappel" hidden><span>Rappeler :</span><button type="button" class="btn sm" data-in="60">dans 1 h</button><button type="button" class="btn sm" data-in="180">dans 3 h</button><button type="button" class="btn sm" data-in="demain">demain 10h</button><input type="datetime-local" id="ap-dt"><button type="button" class="btn sm primary" id="ap-dt-ok">OK</button></div>' +
      '<div class="fields"><label class="full"><span>Note (facultatif)</span><input id="ap-note" placeholder="ex. disponible le samedi, veut le programme"></label>' +
      '<label class="full"><span>Formation qui l’intéresse</span><select id="ap-form"><option value="">' + esc(c.formation || "—") + "</option>" + formationsList().filter(n => n !== c.formation).map(n => "<option>" + esc(n) + "</option>").join("") + "</select></label></div>" +
      '<p class="ap-more"><button type="button" class="linkbtn" id="ap-skip">Passer ce contact</button> · <a class="linkbtn" target="_blank" rel="noopener" href="' + esc(waHref(tel, "Bonjour " + String(c.nom || "").split(" ")[0] + ", ")) + '">WhatsApp</a> · <button type="button" class="linkbtn" id="ap-fiche">Fiche complète</button></p>' +
      (c.historique && c.historique.length ? '<ul class="timeline small">' + c.historique.map(h => "<li><b>" + fmtTs(+h.ts) + "</b> · " + resPill(h.resultat) + (h.note ? ' <span class="muted">' + esc(h.note) + "</span>" : "") + "</li>").join("") + "</ul>" : "") + "</div>";
    wireAuto();
    const send = async (res, rappel_le) => {
      try { await run(api("appel.resultat", { body: { id: c.id, resultat: res, note: $("#ap-note").value, rappel_le: rappel_le || "", formation: $("#ap-form").value } }), RES[res][0] + " ✓"); } catch { return; }
      await load(0); if (auto && cur) countdown();
    };
    $$("[data-res]", view).forEach(b => b.onclick = () => { if (b.dataset.res === "rappeler") { $("#ap-rappel").hidden = false; $("#ap-dt").value = localDT(new Date(Date.now() + 3600e3)); } else send(b.dataset.res); });
    $$("#ap-rappel [data-in]", view).forEach(b => b.onclick = () => {
      const d = new Date();
      if (b.dataset.in === "demain") { d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); } else d.setMinutes(d.getMinutes() + +b.dataset.in);
      send("rappeler", localDT(d));
    });
    $("#ap-dt-ok").onclick = () => { const v = $("#ap-dt").value; if (!v) return toast("Choisissez une date.", true); send("rappeler", v); };
    $("#ap-skip").onclick = () => { sauf.push(c.id); load(0); };
    $("#ap-fiche").onclick = () => openClient(+c.client_id);
    $("#ap-call").onclick = () => clearInterval(timer);
  }
  function wireAuto() { const a = $("#ap-auto"); if (a) a.onchange = () => { auto = a.checked; try { localStorage.setItem("gs-auto-appel", auto ? "1" : "0"); } catch { /* */ } if (!auto) stopCount(); }; }
  function stopCount() { clearInterval(timer); const p = $("#ap-count"); if (p) p.hidden = true; }
  function countdown() {   // 3 secondes pour lire la fiche, puis le composeur s'ouvre
    let n = 3; const p = $("#ap-count"); if (!p) return;
    p.hidden = false; p.innerHTML = "Appel dans <b>" + n + '</b> s… <button type="button" class="linkbtn" id="ap-stop">Pause</button>';
    $("#ap-stop").onclick = stopCount;
    timer = setInterval(() => {
      n--; const b = $("b", p); if (b) b.textContent = n;
      if (n <= 0) { stopCount(); const a = $("#ap-call"); if (a) location.href = a.getAttribute("href"); }
    }, 1000);
  }
  await load(first).catch(e => toast(e.message, true));
}

async function listeAppels(view, cid) {
  const R = await api("campagne", { query: { id: cid } });
  const k = R.campagne;
  topActions('<a class="btn" href="#appels">← <span>Listes</span></a><a class="btn primary" href="#appels?liste=' + cid + '">📞 <span>Appeler</span></a>');
  let filtre = "";
  view.innerHTML = '<div class="toolbar"><div class="chips" id="al-f"><button type="button" class="chip" data-f="" aria-pressed="true">Tous <b>' + R.stats.total + "</b></button>" +
    Object.keys(RES).filter(x => R.stats.statuts[x]).map(x => '<button type="button" class="chip" data-f="' + x + '" aria-pressed="false">' + RES[x][0] + " <b>" + R.stats.statuts[x] + "</b></button>").join("") + "</div></div>" +
    '<div class="table-wrap"><table><thead><tr><th>Contact</th><th>Formation</th><th>Résultat</th><th>Note</th><th></th></tr></thead><tbody id="al-body"></tbody></table></div>' +
    '<p style="display:flex;gap:8px;justify-content:flex-end;margin:14px 0 0"><button type="button" class="btn" id="al-ren">Renommer</button><button type="button" class="btn" id="al-arch">Archiver la liste</button><button type="button" class="btn danger" id="al-del">Supprimer la liste</button></p>';
  const draw = () => {
    const rows = R.appels.filter(a => !filtre || a.statut === filtre);
    $("#al-body").innerHTML = rows.length ? rows.map(a => '<tr data-c="' + a.client_id + '"><td><b>' + esc(a.nom || "Sans nom") + '</b><span class="sub">' + esc([a.tel, a.ville].filter(Boolean).join(" · ")) + "</span></td><td>" + esc(a.formation || "—") +
      "</td><td>" + resPill(a.statut) + (a.rappel_le ? '<span class="sub">' + fmtRappel(a.rappel_le) + "</span>" : "") + (+a.tentatives > 1 ? '<span class="sub">' + a.tentatives + " tentatives</span>" : "") + "</td><td>" + esc(a.note) +
      '</td><td class="acts"><a class="btn sm" href="#appels?liste=' + cid + "&appel=" + a.id + '">Appeler</a>' + (a.statut !== "a_appeler" ? '<button type="button" class="btn sm" data-reset="' + a.id + '">Remettre à appeler</button>' : "") + "</td></tr>").join("")
      : '<tr><td colspan="5" class="empty">Aucun contact.</td></tr>';
  };
  draw();
  $("#al-f").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; filtre = b.dataset.f; $$("#al-f .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); draw(); };
  $("#al-body").onclick = async e => {
    const rs = e.target.closest("[data-reset]");
    if (rs) { await run(api("appel.remettre", { body: { id: +rs.dataset.reset } }), "Remis dans la liste."); return route(); }
    const tr = e.target.closest("tr[data-c]"); if (tr && !e.target.closest(".acts")) openClient(+tr.dataset.c, () => route());
  };
  $("#al-ren").onclick = () => subModal("Renommer la liste", '<div class="fields"><label class="full"><span>Nom</span><input name="n" value="' + esc(k.nom) + '"></label></div>', "Enregistrer", async f => {
    await run(api("campagne.save", { body: { id: cid, nom: f.elements.n.value, archive: 0 } }), "Liste renommée."); route(); });
  $("#al-arch").onclick = async () => { await run(api("campagne.save", { body: { id: cid, nom: k.nom, archive: 1 } }), "Liste archivée."); location.hash = "#appels"; };
  $("#al-del").onclick = async () => {
    if (!await confirmBox("Supprimer la liste « " + k.nom + " » ? Les fiches étudiants créées sont conservées.")) return;
    await run(api("campagne.delete", { body: { id: cid } }), "Liste supprimée."); location.hash = "#appels";
  };
}

/* ---------- Éditeur de liste générique (formations, sessions, vidéos, avis, articles) ---------- */
function listEditor(view, cfg) {
  const key = cfg.key;
  let q = "", filter = cfg.filters ? cfg.filters[0][0] : "";
  topActions('<button type="button" class="btn primary" id="le-new">+ <span>' + esc(cfg.newLabel) + "</span></button>");
  view.innerHTML = (cfg.intro ? '<p class="muted" style="margin:0">' + cfg.intro + "</p>" : "") +
    '<div class="toolbar"' + (cfg.search || cfg.filters ? "" : " hidden") + ">" + (cfg.search ? '<input type="search" class="search" id="le-q" placeholder="Rechercher…">' : "") +
    (cfg.filters ? '<div class="chips" id="le-chips">' + cfg.filters.map(([k, l]) => '<button type="button" class="chip" data-f="' + esc(k) + '" aria-pressed="' + (k === filter) + '">' + esc(l) + '<b data-n="' + esc(k) + '"></b></button>').join("") + "</div>" : "") + "</div>" +
    '<div class="table-wrap"><table><thead><tr>' + cfg.cols.map(c => '<th class="' + (c.cls || "") + '">' + esc(c.label) + "</th>").join("") + "<th></th></tr></thead><tbody id=\"le-body\"></tbody></table></div>";
  const list = () => S.content[key];
  function draw() {
    const all = list().map((it, i) => ({ it, i }));
    if (cfg.filters) $$("[data-n]", view).forEach(b => b.textContent = all.filter(x => cfg.match(x.it, b.dataset.n)).length);
    let rows = all.filter(x => (!cfg.filters || cfg.match(x.it, filter)) && (!q || norm(cfg.text(x.it)).includes(norm(q))));
    if (cfg.sort) rows = rows.sort((a, b) => cfg.sort(a.it, b.it, filter));
    $("#le-body").innerHTML = rows.length ? rows.map(({ it, i }) => '<tr data-i="' + i + '" class="' + (cfg.rowCls ? cfg.rowCls(it) : "") + '">' +
      cfg.cols.map(c => '<td class="' + (c.cls || "") + '">' + c.html(it) + "</td>").join("") +
      '<td class="acts">' + (cfg.order && !q ? '<span class="order"><button type="button" data-up title="Monter"' + (i === 0 ? " disabled" : "") + '>▲</button><button type="button" data-down title="Descendre"' + (i === list().length - 1 ? " disabled" : "") + ">▼</button></span>" : "") +
      (cfg.dup ? '<button type="button" class="ico" data-dup title="Dupliquer" aria-label="Dupliquer"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg></button>' : "") +
      '<button type="button" class="ico" data-del title="Supprimer" aria-label="Supprimer"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></td></tr>').join("")
      : '<tr><td colspan="' + (cfg.cols.length + 1) + '" class="empty">Rien à afficher.</td></tr>';
  }
  async function edit(i, copy) {
    const isNew = i < 0 || copy;
    const base = i >= 0 ? JSON.parse(JSON.stringify(list()[i])) : (cfg.blank ? cfg.blank() : {});
    const fields = cfg.fields(base);
    const form = openModal(isNew ? cfg.newLabel : cfg.title(base), (cfg.before ? cfg.before() : "") + formFields(fields, base),
      (!isNew ? '<button type="button" class="btn danger left" id="le-del">Supprimer</button>' : "") +
      (cfg.view && !isNew && cfg.view(base) ? '<a class="btn" href="' + esc(cfg.view(base)) + '" target="_blank" rel="noopener">Voir sur le site ↗</a>' : "") +
      '<button type="button" class="btn" data-close>Annuler</button><button type="button" class="btn primary" id="le-save">Enregistrer et publier</button>');
    if (cfg.wire) cfg.wire(form, base);
    wireFiles(form, cfg.onMeta ? (m, kind) => cfg.onMeta(form, m, kind) : null);
    $("#le-save").onclick = async () => {
      if (missing(form, fields)) return;
      let o = readFields(form, fields, base);
      if (cfg.clean) { const r = cfg.clean(o, base, isNew, isNew ? -1 : i); if (r === false) return; o = r || o; }
      const prev = JSON.stringify(S.content[key]);
      const extra = cfg.beforeSave ? cfg.beforeSave(o, isNew ? null : list()[i]) : null;
      if (isNew) cfg.prepend ? list().unshift(o) : list().push(o); else list()[i] = o;
      try {
        await saveContent(key);
        if (extra) await saveContent(extra);
        modal.close(); draw();
      } catch { S.content[key] = JSON.parse(prev); }
    };
    if (!isNew) $("#le-del").onclick = () => { modal.close(); del(i); };
  }
  async function del(i) {
    const it = list()[i];
    const block = cfg.canDelete && cfg.canDelete(it);
    if (block) return toast(block, true);
    if (!await confirmBox("Supprimer « " + cfg.title(it) + " » du site ?")) return;
    const prev = JSON.stringify(S.content[key]);
    list().splice(i, 1);
    try { await saveContent(key, "Supprimé."); draw(); if (cfg.onDelete) cfg.onDelete(it); } catch { S.content[key] = JSON.parse(prev); draw(); }
  }
  $("#le-new").onclick = () => edit(-1);
  if (cfg.search) $("#le-q").oninput = e => { q = e.target.value.trim(); draw(); };
  if (cfg.filters) $("#le-chips").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; $$("#le-chips .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); draw(); };
  $("#le-body").onclick = async e => {
    const tr = e.target.closest("tr[data-i]"); if (!tr) return;
    const i = +tr.dataset.i;
    if (e.target.closest("[data-del]")) return del(i);
    if (e.target.closest("[data-dup]")) return edit(i, true);
    const up = e.target.closest("[data-up]"), down = e.target.closest("[data-down]");
    if (up || down) {
      const j = up ? i - 1 : i + 1; const l = list(); if (j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]]; draw(); await saveContent(key, "Ordre enregistré."); return;
    }
    if (e.target.closest(".acts, audio, video, a, input, select")) return;
    edit(i);
  };
  draw();
}

/* ---------- Formations ---------- */
VIEWS.formations = view => {
  const cats = S.content.settings.categories || [];
  const catTitle = id => (cats.find(c => c.id === id) || {}).title || id;
  const today = todayStr();
  const nSess = f => S.content.sessions.filter(s => s.formation === f.nom && (s.fin || s.date) >= today).length;
  listEditor(view, {
    key: "formations", newLabel: "Nouvelle formation", search: true,
    intro: "Les champs de la fiche (description, programme…) sont facultatifs : laissés vides, le site affiche le texte type de la catégorie.",
    filters: [["", "Toutes"], ...cats.map(c => [c.id, c.title])],
    match: (f, k) => !k || f.cat === k, text: f => f.nom,
    title: f => f.nom || "Formation",
    view: f => f.nom && !f.masque ? "../formation.html?f=" + slugify(f.nom) : null,
    rowCls: f => f.masque ? "past" : "",
    cols: [
      { label: "Formation", html: f => "<b>" + esc(f.nom) + "</b>" + (f.masque ? ' <span class="pill">Masquée</span>' : "") + '<span class="sub">' + esc(catTitle(f.cat)) + "</span>" },
      { label: "Niveau", html: f => esc(NIVEAUX[f.niveau] || "Débutant") },
      { label: "Établissement", html: f => esc(ETABS[f.etab] || ETABS.gysma) },
      { label: "Fiche", html: f => f.description || f.programme ? '<span class="pill st-inscrit">Personnalisée</span>' : '<span class="muted small">Texte type</span>' },
      { label: "Sessions à venir", cls: "num", html: f => String(nSess(f)) }
    ],
    blank: () => ({ cat: cats[0]?.id, niveau: "debutant", etab: "gysma" }),
    fields: () => [
      { k: "nom", label: "Nom de la formation", req: true, full: true },
      { k: "cat", label: "Catégorie", type: "select", options: cats.map(c => [c.id, c.title]) },
      { k: "niveau", label: "Niveau", type: "select", options: Object.entries(NIVEAUX) },
      { k: "etab", label: "Établissement", type: "select", options: Object.entries(ETABS) },
      { k: "duree", label: "Durée", ph: "ex. 2 jours" },
      { k: "description", label: "Description", type: "textarea", rows: 3 },
      { k: "programme", label: "Programme", hint: " : un point par ligne", type: "lines", rows: 6 },
      { k: "prerequis", label: "Prérequis", type: "textarea", rows: 2 },
      { k: "certificat", label: "Certificat délivré", type: "textarea", rows: 2 },
      { k: "faq", label: "Questions fréquentes", hint: " : une par ligne, sous la forme « Question ? | Réponse »", type: "faq", rows: 3 },
      { k: "masque", label: "Masquer cette formation du site (sans la supprimer)", type: "check", full: true }
    ],
    clean: (o, base, isNew, idx) => {
      if (S.content.formations.some((f, j) => j !== idx && f.nom.toLowerCase() === o.nom.toLowerCase())) { toast("Une formation porte déjà ce nom.", true); return false; }
      if (!o.niveau) o.niveau = "debutant"; if (!o.etab) o.etab = "gysma";
      return o;
    },
    // Renommer une formation met à jour ses sessions
    beforeSave: (o, old) => {
      if (!old || old.nom === o.nom) return null;
      let n = 0; S.content.sessions.forEach(s => { if (s.formation === old.nom) { s.formation = o.nom; n++; } });
      return n ? "sessions" : null;
    },
    canDelete: f => { const n = S.content.sessions.filter(s => s.formation === f.nom).length;
      return n ? "Impossible : " + n + " session(s) utilisent cette formation. Supprimez-les d’abord, ou cochez « Masquer »." : null; }
  });
};

/* ---------- Sessions ---------- */
VIEWS.sessions = view => {
  const today = todayStr();
  const byName = n => S.content.formations.find(f => f.nom === n);
  listEditor(view, {
    key: "sessions", newLabel: "Nouvelle session", search: true, dup: true,
    intro: "Une session = une date de formation. « Dupliquer » crée une copie à modifier : pratique pour programmer la même formation à une autre date.",
    filters: [["avenir", "À venir"], ["passees", "Passées"], ["", "Toutes"]],
    match: (s, k) => !k || (k === "avenir" ? (s.fin || s.date) >= today : (s.fin || s.date) < today),
    sort: (a, b, k) => k === "passees" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    text: s => [s.formation, s.titre, s.ville, s.type].join(" "),
    title: s => (s.titre || s.formation) + " · " + fmtD(s.date),
    rowCls: s => (s.fin || s.date) < today ? "past" : "",
    cols: [
      { label: "Date", html: s => "<b>" + fmtD(s.date) + "</b>" + (s.fin && s.fin !== s.date ? '<span class="sub">au ' + fmtD(s.fin) + "</span>" : "") },
      { label: "Formation", html: s => esc(s.titre || s.formation) + (s.titre ? '<span class="sub">' + esc(s.formation) + "</span>" : "") + (!byName(s.formation) ? ' <span class="pill st-nouveau">Formation inconnue</span>' : "") },
      { label: "Ville", html: s => esc(s.ville) + '<span class="sub">' + esc(ETABS[s.etab] || "") + "</span>" },
      { label: "Type", html: s => esc(SESSION_TYPES[s.type] || s.type) },
      { label: "Prix", cls: "num", html: s => money(s.prix) + (s.prixNote ? '<span class="sub">' + esc(s.prixNote) + "</span>" : "") },
      { label: "Places", cls: "num", html: s => +s.places <= 0 ? '<span class="pill st-perdu">Complet</span>' : String(s.places) }
    ],
    blank: () => ({ type: "atelier", ville: (S.content.settings.villes || [])[0] || "", places: 10, date: today }),
    before: villesDatalist,
    fields: () => [
      { k: "formation", label: "Formation", type: "select", req: true, empty: "Choisir…", options: formationOptions, full: true },
      { k: "titre", label: "Titre affiché", hint: " (facultatif, à la place du nom)", full: true },
      { k: "date", label: "Premier jour", type: "date", req: true }, { k: "fin", label: "Dernier jour", hint: " (si plusieurs jours)", type: "date" },
      { k: "type", label: "Type", type: "select", options: Object.entries(SESSION_TYPES) },
      { k: "ville", label: "Ville", req: true, list: "dl-villes" },
      { k: "etab", label: "Établissement", type: "select", options: Object.entries(ETABS) },
      { k: "places", label: "Places restantes", hint: " (0 = complet)", type: "number" },
      { k: "prix", label: "Prix (DH)", type: "number", req: true }, { k: "prixNote", label: "Précision du prix", ph: "ex. / mois" },
      { k: "limite", label: "Date limite d’inscription", hint: " (sinon 5 jours avant)", type: "date" }
    ],
    wire: form => { form.elements.formation.onchange = e => { const f = byName(e.target.value); if (f) form.elements.etab.value = f.etab || "gysma"; }; },
    clean: o => {
      o.prix = +o.prix || 0; o.places = +o.places || 0;
      if (o.fin && o.fin < o.date) { toast("Le dernier jour est avant le premier jour.", true); return false; }
      if (o.fin === o.date) delete o.fin;
      if (!o.etab) o.etab = (byName(o.formation) || {}).etab || "gysma";
      return o;
    }
  });
};

/* ---------- Vidéos ---------- */
const uploadPoster = async (form, blob) => {
  if (!blob || form.elements.poster.value) return;
  const r = await upload(new File([blob], "apercu.jpg", { type: "image/jpeg" }), "image");
  form.elements.poster.value = r.path;
  const box = form.elements.poster.closest(".file");
  $(".file-prev", box).innerHTML = previewHTML("image", r.path); $(".file-cur", box).textContent = r.path;
};
VIEWS.videos = view => listEditor(view, {
  key: "videos", newLabel: "Nouvelle vidéo", order: true,
  intro: "Envoyez un fichier MP4 (95 Mo maximum) ou collez un lien Facebook. L’ordre ici est l’ordre sur le site ; l’accueil montre les 4 premières.",
  title: v => v.titre || "Vidéo",
  cols: [
    { label: "", html: v => v.poster ? '<img class="thumb" src="' + esc("../" + v.poster) + '" alt="">' : '<span class="thumb"></span>' },
    { label: "Titre", html: v => "<b>" + esc(v.titre) + '</b><span class="sub">' + esc(ETABS[v.etab] || "") + "</span>" },
    { label: "Source", html: v => v.src ? "Fichier" + (v.duree ? " · " + esc(v.duree) : "") : v.url ? "Facebook" : '<span class="pill st-nouveau">Aucune</span>' }
  ],
  blank: () => ({ etab: "larmen" }),
  fields: () => [
    { k: "titre", label: "Titre", req: true, full: true },
    { k: "etab", label: "Établissement", type: "select", options: Object.entries(ETABS) },
    { k: "duree", label: "Durée", hint: " (remplie seule)", ph: "1:05" },
    { k: "src", label: "Fichier vidéo", type: "file", kind: "video", hint: " : MP4 de préférence (format vertical)" },
    { k: "poster", label: "Image d’aperçu", type: "file", kind: "image", hint: " : créée automatiquement, modifiable" },
    { k: "url", label: "Ou lien Facebook", full: true, ph: "https://www.facebook.com/reel/…" }
  ],
  onMeta: async (form, m) => { if (m.duree) form.elements.duree.value = m.duree; try { await uploadPoster(form, m.poster); } catch (e) { toast(e.message, true); } },
  clean: o => { if (!o.src && !o.url) { toast("Ajoutez un fichier vidéo ou un lien Facebook.", true); return false; } if (o.src) delete o.url; return o; },
  onDelete: v => [v.src, v.poster].forEach(p => p && p.startsWith("uploads/") && api("file.delete", { body: { path: p } }).catch(() => {}))
});

/* ---------- Avis vocaux ---------- */
VIEWS.avis = view => listEditor(view, {
  key: "avis", newLabel: "Nouvel avis", order: true,
  intro: "Messages vocaux de stagiaires. Envoyez le fichier tel que reçu sur WhatsApp (.ogg, .m4a, .mp3). L’accueil montre les 6 premiers. Demandez toujours l’accord du stagiaire avant de publier sa voix.",
  title: a => a.nom ? "Avis de " + a.nom : "Avis vocal",
  rowCls: a => a.masque ? "past" : "",
  cols: [
    { label: "Écouter", html: a => '<audio src="' + esc("../" + a.src) + '" controls preload="none" style="height:34px;max-width:240px"></audio>' },
    { label: "Stagiaire", html: a => "<b>" + esc(a.nom || "Stagiaire") + "</b>" + (a.masque ? ' <span class="pill">Masqué</span>' : "") + (a.formation ? '<span class="sub">' + esc(a.formation) + "</span>" : "") },
    { label: "Durée", cls: "num", html: a => esc(a.duree || "") }
  ],
  fields: () => [
    { k: "src", label: "Message vocal", type: "file", kind: "avis", req: true },
    { k: "nom", label: "Prénom du stagiaire", hint: " (facultatif)" },
    { k: "formation", label: "Formation suivie", type: "select", empty: "— (facultatif)", options: formationOptions },
    { k: "duree", label: "Durée", hint: " (remplie seule)" },
    { k: "masque", label: "Masquer cet avis du site", type: "check", full: true }
  ],
  onMeta: (form, m) => { if (m.duree) form.elements.duree.value = m.duree; },
  clean: o => { if (!o.src) { toast("Envoyez d’abord le message vocal.", true); return false; } return o; },
  onDelete: a => a.src && a.src.startsWith("uploads/") && api("file.delete", { body: { path: a.src } }).catch(() => {})
});

/* ---------- Actualités ---------- */
VIEWS.articles = view => listEditor(view, {
  key: "articles", newLabel: "Nouvel article", search: true, prepend: true,
  intro: "Les articles s’affichent du plus récent au plus ancien sur la page Actualités.",
  text: a => a.titre + " " + a.chapo, title: a => a.titre || "Article",
  view: a => a.id && !a.brouillon ? "../actualites.html#" + a.id : null,
  sort: (a, b) => String(b.date).localeCompare(String(a.date)),
  rowCls: a => a.brouillon ? "past" : "",
  cols: [
    { label: "Date", html: a => fmtD(a.date) },
    { label: "Titre", html: a => "<b>" + esc(a.titre) + "</b>" + (a.brouillon ? ' <span class="pill">Brouillon</span>' : "") + '<span class="sub">' + esc(a.chapo || "") + "</span>" },
    { label: "Rubrique", html: a => '<span class="pill">' + esc(TAGS[a.tag] || a.tag) + "</span>" }
  ],
  blank: () => ({ date: todayStr(), tag: "conseils" }),
  fields: () => [
    { k: "titre", label: "Titre", req: true, full: true },
    { k: "date", label: "Date", type: "date", req: true },
    { k: "tag", label: "Rubrique", type: "select", options: Object.entries(TAGS) },
    { k: "chapo", label: "Résumé", hint: " : une ou deux phrases", type: "textarea", rows: 2 },
    { k: "corps", label: "Texte de l’article", hint: " : laissez une ligne vide entre les paragraphes", type: "textarea", rows: 10 },
    { k: "note", label: "Note en bas d’article", hint: " (facultatif)", type: "textarea", rows: 2 },
    { k: "lien", label: "Lien en fin d’article", ph: "ex. formation.html?f=botox-et-filler ou calendrier.html" },
    { k: "lienTexte", label: "Texte du lien", ph: "ex. Voir la formation" },
    { k: "brouillon", label: "Brouillon : ne pas publier encore", type: "check", full: true }
  ],
  clean: (o, base, isNew, idx) => {
    o.id = (!isNew && base.id) || slugify(o.titre).slice(0, 60);
    if (S.content.articles.some((a, j) => j !== idx && a.id === o.id)) o.id += "-" + Date.now().toString(36).slice(-4);
    return o;
  }
});

/* ---------- Réglages ---------- */
VIEWS.reglages = view => {
  const s = S.content.settings;
  const flat = Object.assign({}, s, { centreNom: s.centre?.nom, centreMaps: s.centre?.maps, centreEmbed: s.centre?.embed });
  (s.categories || []).forEach(c => { flat["cat_" + c.id] = c.title; flat["catn_" + c.id] = c.note; });
  const F = [
    { k: "whatsapp", label: "Numéro WhatsApp qui reçoit les demandes", hint: " (format 2126…, sans + ni espaces)", req: true },
    { k: "email", label: "E-mail de contact", type: "email" },
    { k: "phones", label: "Téléphones affichés", hint: " : un par ligne", type: "lines", rows: 3 },
    { k: "villes", label: "Villes proposées", hint: " : une par ligne", type: "lines", rows: 3 },
    { k: "founderDeadline", label: "Fin de l’offre membre fondateur", type: "datetime" },
    { k: "founderSeats", label: "Places membre fondateur", type: "number" },
    { k: "stagiaires", label: "Chiffre « stagiaires formés »", type: "number" },
    { k: "tiktokPixel", label: "TikTok Pixel ID", hint: " (Gestionnaire d’événements TikTok, ex. CXXXXXXXXXXXXXXX)", ph: "laisser vide si pas de pub TikTok" },
    { k: "centreNom", label: "Nom du centre (carte)" },
    { k: "centreMaps", label: "Lien Google Maps (bouton Itinéraire)", full: true },
    { k: "centreEmbed", label: "Adresse de la carte intégrée", hint: " (laissez vide : calculée depuis le nom)", full: true },
    ...(s.categories || []).flatMap(c => [{ k: "cat_" + c.id, label: "Catégorie : titre" }, { k: "catn_" + c.id, label: "Catégorie : sous-titre" }])
  ];
  view.innerHTML = '<form class="card" id="set-form" novalidate><h2>Informations du site</h2>' + formFields(F, flat) +
    '<p style="margin:16px 0 0"><button type="submit" class="btn primary">Enregistrer et publier</button></p></form>' +
    '<form class="card" id="pw-form" novalidate><h2>Mot de passe de l’admin</h2><div class="fields">' +
    '<label>Mot de passe actuel<input type="password" name="old" autocomplete="current-password" required></label>' +
    '<label>Nouveau mot de passe <span class="hint">(10 caractères minimum)</span><input type="password" name="new" autocomplete="new-password" minlength="10" required></label></div>' +
    '<p style="margin:16px 0 0"><button type="submit" class="btn">Changer le mot de passe</button></p></form>' +
    '<div class="card" id="gs-card"><h2>Google Sheets</h2><p class="muted">Chargement…</p></div>' +
    '<div class="card" id="ai-card"><h2>Claude : saisie intelligente</h2><p class="muted">Chargement…</p></div>';
  sheetsCard(); claudeCard();
  $("#set-form").onsubmit = async e => {
    e.preventDefault();
    const f = e.target; if (missing(f, F)) return;
    const o = readFields(f, F, {});
    if (!/^\d{11,15}$/.test(o.whatsapp || "")) return toast("Numéro WhatsApp : chiffres uniquement, avec l’indicatif (ex. 212635418538).", true);
    const next = Object.assign({}, s, {
      whatsapp: o.whatsapp, email: o.email || "", phones: o.phones || [], villes: o.villes || [],
      tiktokPixel: (o.tiktokPixel || "").replace(/[^A-Za-z0-9]/g, ""),
      founderDeadline: o.founderDeadline || s.founderDeadline, founderSeats: +o.founderSeats || 0, stagiaires: +o.stagiaires || 0,
      centre: { nom: o.centreNom || "", maps: o.centreMaps || "", embed: o.centreEmbed || (o.centreNom ? "https://www.google.com/maps?q=" + encodeURIComponent(o.centreNom) + "&output=embed" : "") },
      categories: (s.categories || []).map(c => ({ id: c.id, title: o["cat_" + c.id] || c.title, note: o["catn_" + c.id] || "" }))
    });
    const prev = S.content.settings; S.content.settings = next;
    try { await saveContent("settings"); } catch { S.content.settings = prev; }
  };
  $("#pw-form").onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    try { await run(api("password", { body: { old: f.elements.old.value, new: f.elements.new.value } }), "Mot de passe changé."); f.reset(); } catch { /* */ }
  };
};

/* Google Sheets : un Apps Script reçoit les tableaux (étudiants, paiements, présences, certificats, groupes) */
const appsScript = token => `// Gysma Santé → Google Sheets. Collez ce code dans Extensions > Apps Script, puis Déployer > Nouveau déploiement > Application Web.
const TOKEN = "${token}";
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.token !== TOKEN) return reply({ ok: false, error: "Jeton invalide" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    Object.keys(data.sheets).forEach(function (name) {
      const rows = data.sheets[name];
      const sh = ss.getSheetByName(name) || ss.insertSheet(name);
      sh.clearContents();
      if (!rows.length) return;
      const w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      const values = rows.map(function (r) {
        const x = r.map(function (v) { return typeof v === "string" && /^[=+\\-@]/.test(v) ? "'" + v : v; });
        while (x.length < w) x.push("");
        return x;
      });
      sh.getRange(1, 1, values.length, w).setValues(values);
      sh.getRange(1, 1, 1, w).setFontWeight("bold").setBackground("#E2ECE4");
      sh.setFrozenRows(1);
    });
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;
async function sheetsCard() {
  const box = $("#gs-card"); if (!box) return;
  let I; try { I = await api("integrations"); } catch (e) { box.innerHTML = "<h2>Google Sheets</h2><p class=\"err\">" + esc(e.message) + "</p>"; return; }
  const last = I.sheetsLast;
  box.innerHTML = '<h2>Google Sheets</h2><p class="muted" style="margin-top:0">Les onglets <b>Étudiants, Paiements, Présences, Certificats, Groupes, Produits et Ventes</b> d’un Google Sheets sont mis à jour automatiquement après chaque inscription, paiement, appel, certificat, vente ou mouvement de stock.</p>' +
    '<ol class="steps-list"><li>Créez un Google Sheets vide, puis menu <b>Extensions › Apps Script</b>.</li>' +
    '<li>Effacez le code présent et collez le script : <button type="button" class="btn sm" id="gs-copy"' + (I.sheetsToken ? "" : " disabled") + '>Copier le script</button>' + (I.sheetsToken ? "" : ' <span class="muted small">(enregistrez d’abord une fois cette section pour créer le jeton secret)</span>') + "</li>" +
    '<li><b>Déployer › Nouveau déploiement</b>, type <b>Application Web</b>, « Exécuter en tant que : moi », « Qui a accès : Tout le monde ». Autorisez l’accès.</li>' +
    "<li>Copiez l’URL de l’application Web (elle finit par <code>/exec</code>) et collez-la ci-dessous.</li></ol>" +
    '<form id="gs-form" class="fields" novalidate><label class="full"><span>URL de l’application Web Apps Script</span><input name="url" value="' + esc(I.sheetsUrl) + '" placeholder="https://script.google.com/macros/s/…/exec"></label></form>' +
    '<p style="margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" id="gs-save">Enregistrer</button><button type="button" class="btn" id="gs-sync"' + (I.sheetsUrl ? "" : " disabled") + ">Synchroniser maintenant</button></p>" +
    (last ? '<p class="small ' + (last.ok ? "muted" : "err") + '" style="margin:10px 0 0">Dernière synchronisation : ' + fmtTs(last.ts) + " · " + (last.ok ? "réussie ✓" : "échec : " + esc(last.error)) + "</p>" : "");
  $("#gs-save").onclick = async () => { try { await run(api("integrations.save", { body: { sheetsUrl: $("#gs-form").elements.url.value.trim() } }), "Enregistré."); sheetsCard(); } catch { /* */ } };
  $("#gs-sync").onclick = async () => { const b = $("#gs-sync"); b.disabled = true; b.textContent = "Synchronisation…"; try { await run(api("sheets.sync", { body: {} }), "Google Sheets à jour."); } catch { /* */ } sheetsCard(); };
  if (I.sheetsToken) $("#gs-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(appsScript(I.sheetsToken)); toast("Script copié : collez-le dans Apps Script."); }
    catch { subModal("Script Apps Script", '<textarea rows="16" readonly style="font:12px/1.4 ui-monospace,monospace">' + esc(appsScript(I.sheetsToken)) + "</textarea>", "Fermer", () => {}); }
  };
}

/* ---------- Démarrage ---------- */
api("me").then(r => { if (r.admin) { CSRF = r.csrf; start(); } else showLogin(); }).catch(() => {
  showLogin(); const e = $("#login-err"); e.textContent = "Serveur injoignable."; e.hidden = false;
});
})();
