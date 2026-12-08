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

const STATUTS = { nouveau: "Nouveau", contacte: "Contacté", attente: "En attente", inscrit: "Inscrit", termine: "Terminé", perdu: "Perdu" };
const ST_COLORS = { nouveau: "#E08A2E", contacte: "#2B4C9B", attente: "#6B3FA0", inscrit: "#1F7A57", termine: "#6C8C7C", perdu: "#B5B5B5" };
const TYPES_D = { formulaire: "Formulaire", membre: "Espace membre", clic: "Clic WhatsApp" };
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
const S = { content: null, view: "" };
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
const TITLES = { tableau: "Tableau de bord", demandes: "Demandes", clients: "Clients", formations: "Formations", sessions: "Sessions",
  videos: "Vidéos", avis: "Avis vocaux", articles: "Actualités", reglages: "Réglages" };
function route() {
  const v = (location.hash.slice(1) || "tableau").split("?")[0];
  const name = VIEWS[v] ? v : "tableau";
  S.view = name;
  $$("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + name));
  $("#page-title").textContent = TITLES[name];
  document.title = TITLES[name] + " · Admin Gysma Santé";
  $("#top-actions").innerHTML = "";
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
    const t = { number: "number", date: "date", datetime: "datetime-local", email: "email", tel: "tel" }[f.type] || "text";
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

/* ---------- Tableau de bord ---------- */
VIEWS.tableau = async view => {
  view.innerHTML = '<p class="muted">Chargement…</p>';
  const d = await refreshBadge(); if (!d || S.view !== "tableau") return;
  const st = d.statuts, total = Object.values(st).reduce((a, b) => a + b, 0);
  const today = todayStr();
  const soon = (S.content.sessions || []).filter(s => (s.fin || s.date) >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  // 30 derniers jours
  const days = []; const map = new Map(d.jours.map(j => [j.j, +j.n]));
  for (let i = 29; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const k = x.toISOString().slice(0, 10); days.push([k, map.get(k) || 0]); }
  const maxDay = Math.max(1, ...days.map(x => x[1]));
  const maxTop = Math.max(1, ...d.top.map(t => +t.n));
  view.innerHTML =
    '<div class="kpis">' +
      '<a class="kpi' + (d.aTraiter ? " alert" : "") + '" href="#demandes"><b>' + d.aTraiter + "</b><span>demandes à traiter</span></a>" +
      '<a class="kpi" href="#clients"><b>' + d.nouveaux7 + "</b><span>nouveaux clients (7 jours)</span></a>" +
      '<a class="kpi" href="#demandes"><b>' + d.clics7 + "</b><span>clics WhatsApp (7 jours)</span></a>" +
      '<a class="kpi" href="#clients"><b>' + d.clients + "</b><span>clients au total</span></a>" +
      '<div class="kpi"><b>' + money(d.paye) + "</b><span>encaissé</span></div>" +
      '<div class="kpi"><b>' + money(d.reste) + "</b><span>reste à encaisser</span></div>" +
    "</div>" +
    '<div class="grid2">' +
      '<div class="card"><h2>Suivi des clients</h2>' +
        (total ? '<div class="pipeline">' + Object.keys(STATUTS).filter(k => st[k]).map(k => '<span style="width:' + (st[k] / total * 100) + "%;background:" + ST_COLORS[k] + '" title="' + STATUTS[k] + " : " + st[k] + '"></span>').join("") + "</div>" +
          '<ul class="legend">' + Object.keys(STATUTS).map(k => '<li><i style="background:' + ST_COLORS[k] + '"></i>' + STATUTS[k] + " <b>" + (st[k] || 0) + "</b></li>").join("") + "</ul>"
          : '<p class="empty">Aucun client pour l’instant. Les demandes du site arriveront ici.</p>') + "</div>" +
      '<div class="card"><h2>Demandes des 30 derniers jours</h2><div class="spark">' +
        days.map(([k, n]) => '<span style="height:' + (n / maxDay * 100) + '%" title="' + fmtD(k) + " : " + n + '"></span>').join("") + "</div></div>" +
      '<div class="card"><h2>Formations les plus demandées <span class="muted small">(30 jours)</span></h2>' +
        (d.top.length ? '<ul class="bars">' + d.top.map(t => "<li><span>" + esc(t.formation) + "</span><b>" + t.n + '</b><i style="--w:' + (t.n / maxTop * 100) + '%"></i></li>').join("") + "</ul>"
          : '<p class="empty">Pas encore de données.</p>') + "</div>" +
      '<div class="card"><div class="card-head"><h2>Prochaines sessions</h2><a href="#sessions" class="small">Tout voir</a></div>' +
        (soon.length ? '<ul class="bars">' + soon.map(s => "<li><span><b>" + fmtD(s.date) + "</b> · " + esc(s.titre || s.formation) + ' <span class="muted">· ' + esc(s.ville) + "</span></span>" +
          (+s.places <= 0 ? '<span class="pill st-perdu">Complet</span>' : +s.places <= 3 ? '<span class="pill st-nouveau">' + s.places + " pl.</span>" : '<span class="muted small">' + s.places + " pl.</span>") + "</li>").join("") + "</ul>"
          : '<p class="empty">Aucune session à venir.</p>') + "</div>" +
    "</div>" +
    '<div class="card"><div class="card-head"><h2>Dernières demandes</h2><a href="#demandes" class="small">Tout voir</a></div>' +
      (d.recentes.length ? '<ul class="feed">' + d.recentes.map(feedItem).join("") + "</ul>" : '<p class="empty">Aucune demande pour l’instant.</p>') + "</div>";
  wireFeed(view);
};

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
  const filters = [["atraiter", "À traiter"], ["formulaire", "Formulaires"], ["membre", "Espace membre"], ["clic", "Clics WhatsApp"], ["", "Toutes"]];
  let cur = S.demFilter ?? "atraiter";
  view.innerHTML = '<div class="toolbar"><div class="chips" id="d-chips">' +
    filters.map(([k, l]) => '<button type="button" class="chip" data-f="' + k + '" aria-pressed="' + (k === cur) + '">' + l + "</button>").join("") + "</div></div>" +
    '<p class="muted small" style="margin:0">Les <b>formulaires</b> et les inscriptions à l’<b>espace membre</b> créent une fiche client. Les <b>clics WhatsApp</b> montrent ce qui intéresse les visiteurs ; ils sont rattachés à un client quand le visiteur a un espace membre.</p>' +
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

/* ---------- Clients ---------- */
const CLIENT_FIELDS = () => [
  { k: "nom", label: "Nom complet", req: true }, { k: "tel", label: "Téléphone (WhatsApp)", type: "tel", ph: "06 12 34 56 78" },
  { k: "ville", label: "Ville", list: "dl-villes" }, { k: "profil", label: "Profil", ph: "ex. Infirmière, étudiant…" },
  { k: "email", label: "E-mail", type: "email" },
  { k: "statut", label: "Statut", type: "select", options: Object.entries(STATUTS) },
  { k: "formation", label: "Formation", type: "select", empty: "—", options: formationOptions },
  { k: "session", label: "Session", hint: " (date, ville)", type: "select", empty: "—", options: sessionOptions },
  { k: "montant", label: "Montant total (DH)", type: "number" }, { k: "paye", label: "Déjà payé (DH)", type: "number" },
  { k: "notes", label: "Notes", type: "textarea", rows: 4, full: true }
];
function formationOptions() {
  const cats = S.content.settings.categories || [];
  return cats.map(c => ({ group: c.title, items: S.content.formations.filter(f => f.cat === c.id).map(f => [f.nom, f.nom]) }));
}
function sessionLabel(s) { return fmtD(s.date) + " · " + s.ville + " · " + (s.titre || s.formation); }
function sessionOptions() { return S.content.sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => [sessionLabel(s), sessionLabel(s)]); }
function villesDatalist() { return '<datalist id="dl-villes">' + (S.content.settings.villes || []).map(v => '<option value="' + esc(v) + '">').join("") + "</datalist>"; }

VIEWS.clients = async view => {
  topActions('<a class="btn" href="../api/admin.php?a=clients.csv">⬇ <span>Export Excel</span></a><button type="button" class="btn primary" id="c-new">+ <span>Nouveau client</span></button>');
  $("#c-new").onclick = () => openClient(0, load);
  let st = S.cliStatut || "", q = "";
  view.innerHTML = '<div class="toolbar"><input type="search" class="search" id="c-q" placeholder="Rechercher : nom, téléphone, ville, formation…">' +
    '<div class="chips" id="c-chips"><button type="button" class="chip" data-s="" aria-pressed="' + (!st) + '">Tous</button>' +
    Object.entries(STATUTS).map(([k, l]) => '<button type="button" class="chip" data-s="' + k + '" aria-pressed="' + (k === st) + '">' + l + "</button>").join("") + "</div></div>" +
    '<div class="table-wrap"><table><thead><tr><th>Client</th><th>Formation</th><th>Statut</th><th class="num">Payé / total</th><th>Activité</th><th></th></tr></thead><tbody id="c-body"><tr><td colspan="6" class="empty">Chargement…</td></tr></tbody></table></div>';
  async function load() {
    const r = await api("clients", { query: { q, statut: st } });
    const body = $("#c-body"); if (!body) return;
    body.innerHTML = r.clients.length ? r.clients.map(c =>
      '<tr data-id="' + c.id + '"><td><b>' + esc(c.nom || "Sans nom") + '</b><span class="sub">' + esc([c.tel, c.ville].filter(Boolean).join(" · ")) + "</span></td>" +
      "<td>" + esc(c.formation || "—") + (c.session ? '<span class="sub">' + esc(c.session) + "</span>" : "") + "</td>" +
      '<td class="acts" style="text-align:left"><select class="pill-select st-' + c.statut + '" data-st="' + c.id + '" aria-label="Statut">' +
        Object.entries(STATUTS).map(([k, l]) => '<option value="' + k + '"' + (k === c.statut ? " selected" : "") + ">" + l + "</option>").join("") + "</select></td>" +
      '<td class="num">' + (c.montant ? money(c.paye) + '<span class="sub">sur ' + money(c.montant) + "</span>" : '<span class="muted">—</span>') + "</td>" +
      "<td>" + ago(c.updated) + '<span class="sub">' + c.nd + " demande" + (c.nd > 1 ? "s" : "") + "</span></td>" +
      '<td class="acts">' + (c.tel ? '<a class="btn sm wa" href="' + esc(waHref(c.tel, "Bonjour " + c.nom.split(" ")[0] + ", ")) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") + "</td></tr>").join("")
      : '<tr><td colspan="6" class="empty">' + (q || st ? "Aucun client ne correspond." : "Aucun client pour l’instant. Ajoutez-en un ou attendez les demandes du site.") + "</td></tr>";
  }
  let t; $("#c-q").oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim(); load(); }, 250); };
  $("#c-chips").onclick = e => { const b = e.target.closest("[data-s]"); if (!b) return; st = S.cliStatut = b.dataset.s;
    $$("#c-chips .chip").forEach(c => c.setAttribute("aria-pressed", c === b)); load(); };
  $("#c-body").onclick = e => { if (e.target.closest(".acts")) return; const tr = e.target.closest("tr[data-id]"); if (tr) openClient(+tr.dataset.id, load); };
  $("#c-body").onchange = async e => {
    const s = e.target.closest("[data-st]"); if (!s) return;
    const r = await api("client", { query: { id: s.dataset.st } });
    await run(api("client.save", { body: { client: Object.assign(r.client, { statut: s.value }) } }), "Statut mis à jour.");
    s.className = "pill-select st-" + s.value;
  };
  load().catch(e => toast(e.message, true));
};

async function openClient(id, reload) {
  let c = { statut: "nouveau" }, dem = [];
  if (id) { const r = await run(api("client", { query: { id } })); c = r.client; dem = r.demandes; }
  const fields = CLIENT_FIELDS();
  // Garder une formation ou une session qui n'existe plus dans les listes
  ["formation", "session"].forEach(k => {
    const f = fields.find(x => x.k === k), base = f.options;
    f.options = () => { const o = base(); return c[k] && !JSON.stringify(o).includes(JSON.stringify(c[k])) ? [[c[k], c[k] + " (ancienne)"], ...o] : o; };
  });
  const reste = (+c.montant || 0) - (+c.paye || 0);
  const form = openModal(id ? c.nom || "Client" : "Nouveau client",
    villesDatalist() + formFields(fields, c) +
    (id ? '<div class="money"><span>Reste à payer : <b>' + money(Math.max(0, reste)) + "</b></span><span class=\"muted\">Client depuis le " + fmtTs(c.created).split(" · ")[0] + " · origine : " + esc({ formulaire: "formulaire du site", membre: "espace membre", clic: "clic WhatsApp", admin: "ajout manuel" }[c.source] || c.source) + "</span></div>" +
      "<div><h3 style=\"font-size:1rem;margin-bottom:8px\">Historique (" + dem.length + ")</h3>" +
      (dem.length ? '<ul class="timeline">' + dem.map(d => "<li><b>" + fmtTs(+d.ts) + "</b> · " + esc(d.type === "clic" ? d.label || "Clic WhatsApp" : TYPES_D[d.type] || d.type) +
        (d.formation ? " · " + esc(d.formation) : "") + (d.session ? ' <span class="muted">(' + esc(d.session) + ")</span>" : "") +
        (d.message && d.type !== "clic" ? '<div class="muted">' + esc(d.message) + "</div>" : "") + "</li>").join("") + "</ul>" : '<p class="muted small">Aucune demande enregistrée.</p>') + "</div>" : ""),
    (id ? '<button type="button" class="btn danger left" id="c-del">Supprimer</button>' : "") +
    (c.tel ? '<a class="btn wa" href="' + esc(waHref(c.tel, "Bonjour " + (c.nom || "").split(" ")[0] + ", ")) + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn" href="tel:' + esc(c.tel.replace(/\s/g, "")) + '">Appeler</a>' : "") +
    '<button type="button" class="btn primary" id="c-save">Enregistrer</button>');
  $("#c-save").onclick = async () => {
    if (missing(form, fields)) return;
    const o = readFields(form, fields, { id: c.id });
    ["montant", "paye"].forEach(k => o[k] = +o[k] || 0);
    try { await run(api("client.save", { body: { client: o } }), "Client enregistré."); modal.close(); reload ? reload() : route(); } catch { /* message affiché */ }
  };
  if (id) $("#c-del").onclick = async () => {
    if (!await confirmBox("Supprimer la fiche de " + (c.nom || "ce client") + " ? Ses demandes restent dans l’historique, sans lien.")) return;
    await run(api("client.delete", { body: { id } }), "Client supprimé."); reload ? reload() : route();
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
    '<p style="margin:16px 0 0"><button type="submit" class="btn">Changer le mot de passe</button></p></form>';
  $("#set-form").onsubmit = async e => {
    e.preventDefault();
    const f = e.target; if (missing(f, F)) return;
    const o = readFields(f, F, {});
    if (!/^\d{11,15}$/.test(o.whatsapp || "")) return toast("Numéro WhatsApp : chiffres uniquement, avec l’indicatif (ex. 212635418538).", true);
    const next = Object.assign({}, s, {
      whatsapp: o.whatsapp, email: o.email || "", phones: o.phones || [], villes: o.villes || [],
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

/* ---------- Démarrage ---------- */
api("me").then(r => { if (r.admin) { CSRF = r.csrf; start(); } else showLogin(); }).catch(() => {
  showLogin(); const e = $("#login-err"); e.textContent = "Serveur injoignable."; e.hidden = false;
});
})();
