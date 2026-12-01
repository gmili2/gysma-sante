/* ===== Configuration : modifier ici ===== */
const WHATSAPP = "212635418538";          // numéro WhatsApp principal (format international, sans + ni espaces)
const PHONES = ["+212 6 35 41 85 38", "+212 6 49 86 60 50", "+212 6 63 06 32 76"];
const EMAIL = "gysmaacademy@gmail.com";

const CATALOGUE = [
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
/* ======================================== */

const waLink = (msg) => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
const DEFAULT_MSG = "Bonjour Gysma Santé, je souhaite avoir des informations sur vos formations.";
document.querySelectorAll("[data-wa]").forEach(a => a.href = waLink(a.dataset.msg || DEFAULT_MSG));
document.getElementById("yr").textContent = new Date().getFullYear();

const total = CATALOGUE.reduce((n, g) => n + g.items.length, 0);
const tabs = document.getElementById("tabs");
const groupsEl = document.getElementById("groups");
const q = document.getElementById("q");
const empty = document.getElementById("empty");
const selected = new Set();
let current = "all";

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const waIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>';

[{ id:"all", title:"Toutes", count:total }, ...CATALOGUE.map(g => ({ id:g.id, title:g.title, count:g.items.length }))]
  .forEach(t => {
    const b = document.createElement("button");
    b.className = "tab"; b.type = "button"; b.setAttribute("role", "tab");
    b.dataset.id = t.id; b.setAttribute("aria-selected", t.id === "all");
    b.innerHTML = t.title + "<small>" + t.count + "</small>";
    b.onclick = () => { current = t.id; tabs.querySelectorAll(".tab").forEach(x => x.setAttribute("aria-selected", x === b)); render(); };
    tabs.appendChild(b);
  });

let uid = 0;
CATALOGUE.forEach(g => {
  const sec = document.createElement("div");
  sec.className = "group"; sec.dataset.id = g.id;
  sec.innerHTML = '<div class="group-title"><h3>' + g.title + '</h3><p>' + g.note + '</p></div><ul class="list"></ul>';
  const ul = sec.querySelector("ul");
  g.items.forEach(name => {
    const id = "c" + (uid++);
    const li = document.createElement("li");
    li.className = "item"; li.dataset.k = norm(name);
    li.innerHTML = '<label for="' + id + '"><input type="checkbox" id="' + id + '"><span></span></label>' +
      '<a class="quick" target="_blank" rel="noopener" title="Demander cette formation sur WhatsApp"></a>';
    li.querySelector("span").textContent = name;
    const quick = li.querySelector(".quick");
    quick.href = waLink("Bonjour Gysma Santé, je souhaite m’inscrire à la formation : " + name + ". Pouvez-vous m’envoyer le programme, les dates et le tarif ?");
    quick.setAttribute("aria-label", "Demander " + name + " sur WhatsApp");
    quick.innerHTML = waIcon;
    li.querySelector("input").onchange = e => { e.target.checked ? selected.add(name) : selected.delete(name); updateSel(); };
    ul.appendChild(li);
  });
  groupsEl.appendChild(sec);

  const opt = document.createElement("optgroup"); opt.label = g.title;
  g.items.forEach(n => { const o = document.createElement("option"); o.textContent = n; opt.appendChild(o); });
  document.getElementById("f-course").appendChild(opt);
});

function render() {
  const term = norm(q.value.trim());
  let shown = 0;
  groupsEl.querySelectorAll(".group").forEach(sec => {
    let n = 0;
    sec.querySelectorAll(".item").forEach(li => { const ok = !term || li.dataset.k.includes(term); li.hidden = !ok; if (ok) n++; });
    const vis = (current === "all" || current === sec.dataset.id) && n > 0;
    sec.hidden = !vis; if (vis) shown += n;
  });
  empty.hidden = shown > 0;
}
q.addEventListener("input", render);

const selbar = document.getElementById("selbar"), fab = document.getElementById("fab");
function updateSel() {
  const list = [...selected];
  selbar.classList.toggle("show", list.length > 0);
  fab.classList.toggle("lift", list.length > 0);
  document.getElementById("sel-count").textContent = list.length + (list.length > 1 ? " formations sélectionnées" : " formation sélectionnée");
  document.getElementById("sel-list").textContent = list.join(", ");
  document.getElementById("sel-send").href = waLink(
    "Bonjour Gysma Santé, je souhaite m’inscrire aux formations suivantes :\n" +
    list.map(n => "• " + n).join("\n") + "\n\nPouvez-vous m’envoyer les programmes, les dates et les tarifs ?");
}
document.getElementById("sel-clear").onclick = () => {
  selected.clear(); groupsEl.querySelectorAll("input:checked").forEach(i => i.checked = false); updateSel();
};

const lines = document.getElementById("lines");
const ico = {
  wa: waIcon,
  tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
};
const addLine = (href, icon, text, blank) => {
  const li = document.createElement("li");
  li.innerHTML = '<a href="' + href + '"' + (blank ? ' target="_blank" rel="noopener"' : "") + ">" + icon + "<span></span></a>";
  li.querySelector("span").textContent = text; lines.appendChild(li);
};
addLine(waLink(DEFAULT_MSG), ico.wa, "WhatsApp : " + PHONES[0], true);
PHONES.forEach(p => addLine("tel:" + p.replace(/\s/g, ""), ico.tel, p));
addLine("mailto:" + EMAIL, ico.mail, EMAIL);

document.getElementById("enrol").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("f-name").value.trim();
  const city = document.getElementById("f-city").value.trim();
  const course = document.getElementById("f-course").value;
  const msg = document.getElementById("f-msg").value.trim();
  const err = document.getElementById("f-err");
  if (!name || !course) { err.hidden = false; return; }
  err.hidden = true;
  const text = "Bonjour Gysma Santé,\nJe m’appelle " + name + (city ? " (" + city + ")" : "") +
    ".\nJe souhaite m’inscrire à la formation : " + course + "." + (msg ? "\n\n" + msg : "");
  window.open(waLink(text), "_blank", "noopener");
});
