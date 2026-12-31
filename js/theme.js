/* Silvertales look layer: page contents list, readable colours, sheet order.
   It never changes words or saved content, and does nothing inside editors. */
(() => {
const H = document.documentElement, $ = (s, r) => [...(r || document).querySelectorAll(s)];
const page = () => { const p = ((window.__vwin && window.__vwin.location.pathname) || location.pathname).split("/").filter(Boolean).pop() || "Home"; return /^[A-Z]\w*$/.test(p) ? p : "Home"; };
const set = (e, k, v) => { if (e && e.getAttribute(k) !== v) e.setAttribute(k, v); };
const editing = e => e.closest('[contenteditable="true"],.ql-editor');

/* ---------- readable colours ---------- */
const rgb = s => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/.exec(s || ""); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
function readable(fg, bg, min) {
  if (ratio(fg, bg) >= min) return null;
  const to = lum(bg) > .3 ? [24, 20, 36] : [255, 255, 255];
  for (let t = .1; t <= 1; t += .1) { const c = mix(fg, to, t); if (ratio(c, bg) >= min) return c; }
  return to;
}
function behind(e) {
  for (let n = e; n && n !== H; n = n.parentElement) {
    const s = getComputedStyle(n), c = rgb(s.backgroundColor); if (c && c[3] > .6) return c;
    const g = s.backgroundImage; if (g && g !== "none" && !g.startsWith("linear-gradient(rgba(0, 0, 0, 0)")) { if (g.includes("url(")) return [22, 20, 30]; const a = (g.match(/rgba?\([^)]+\)/g) || []).map(rgb).filter(x => x[3] > .5); if (a.length) return [0, 1, 2].map(i => a.reduce((t, x) => t + x[i], 0) / a.length); }
    if (n !== e && [...n.children].some(k => k.classList.contains("absolute") && k.classList.contains("inset-0") && !k.contains(e))) return [22, 20, 30];
  }
  return [255, 255, 255];
}
function colours() {
  for (const h of $("main :is(.prose,.rule-content) :is(h1,h2,h3,h4):not([data-stlead])")) if (h.textContent.length > 140 && !editing(h)) h.setAttribute("data-stlead", "");
  for (const e of $('main [style*="color"]:not([data-stcx]),main [style*="background"]:not([data-stcx]),html:not([data-page=CharacterSheet]) main :is(.text-gray-400,.text-gray-500):not([data-stcx],button,.transition-colors)')) {
    if (editing(e)) continue; e.setAttribute("data-stcx", "");
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const s = getComputedStyle(e), fg = rgb(s.color); if (!fg || fg[3] < .5) continue;
    if (s.webkitBackgroundClip === "text" || s.webkitTextFillColor !== s.color) continue;
    const c = readable(fg, behind(e), parseFloat(s.fontSize) >= 24 ? 3 : 4.5);
    if (c) { e.style.setProperty("--stc", `rgb(${c})`); e.setAttribute("data-stc", ""); }
  }
}

/* ---------- class pages ---------- */
function classPage() {
  const pill = $("main .rounded-full.inline-block").find(e => /^Level \d+/.test(e.textContent)), c = pill && rgb(getComputedStyle(pill).backgroundColor);
  const acc = c ? readable(c, [255, 255, 255], 4.5) || c.slice(0, 3) : null;
  H.style.setProperty("--st-accent", acc ? `rgb(${acc})` : "#6d28d9");
  $("main .rounded-full.inline-block").forEach(e => /^Level \d+/.test(e.textContent) && set(e, "data-stlevel", ""));
  for (const h of $("main h3")) {
    const g = h.parentElement.querySelector(":scope > .grid"), t = h.textContent.trim();
    if (t === "Proficiencies") set(g, "data-st", "facts"); if (t === "Equipment") set(g, "data-st", "kits");
  }
  for (const p of $("main p.uppercase")) {
    if (!/^choose/i.test(p.textContent.trim())) continue; const box = p.parentElement, os = [...box.children].filter(k => k !== p && k.classList.contains("rounded-xl") && k.firstElementChild && k.firstElementChild.tagName === "P");
    if (os.length < 2) continue; set(box, "data-st", "options"); os.forEach(o => set(o, "data-stopt", ""));
    if (os.length > 4) { set(box, "data-stfold", ""); os.forEach(o => { const t = o.firstElementChild; if (!t.hasAttribute("aria-expanded")) { set(t, "aria-expanded", "false"); } if (phone.matches) { set(t, "role", "button"); set(t, "tabindex", "0"); } }); }
  }
}
const phone = matchMedia("(max-width:640px)");
const flip = t => { const o = t.parentElement, on = o.toggleAttribute("data-stopen"); t.setAttribute("aria-expanded", String(on)); };
const foldHit = e => phone.matches && e.target.closest && e.target.closest("[data-stfold]>[data-stopt]>p:first-child");
document.addEventListener("click", e => { const t = foldHit(e); if (t) flip(t); });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && foldHit(e) === e.target && e.target.matches("p")) { e.preventDefault(); flip(e.target); } if (e.key === "Escape") H.removeAttribute("data-tocopen"); });

/* ---------- contents list ---------- */
const TOC = new Set(["ClassDetail", "SubclassDetail", "RuleDetail", "HeritageDetail", "CultureDetail", "TraditionDetail", "MonsterDetail", "DestinyDetail", "BackgroundDetail"]);
let bar, btn, marks = [], sig = "";
const words = e => e.textContent.replace(/\s+/g, " ").trim();
function gather() {
  const out = []; let level = "";
  for (const e of $("main :is(h2,h3,h4,[data-stlevel])")) {
    if (e.closest("nav,#st-toc,[role=dialog],[data-stopt]") || editing(e) || !e.offsetParent) continue; const t = words(e); if (!t || t.length > 90 || e.hasAttribute("data-stlead")) continue;
    if (e.hasAttribute("data-stlevel")) { level = t.replace("Level ", ""); continue; }
    const top = e.tagName === "H4" ? 0 : e.closest(".prose") && e.tagName === "H3" && out.length && out[out.length - 1].prose !== false && e.closest(".prose").querySelector("h2") ? 0 : 1;
    if (top || !out.length) out.push({ e, t, kids: [], prose: !!e.closest(".prose") }); else out[out.length - 1].kids.push({ e, t, lv: /feature/i.test(out[out.length - 1].t) ? level : "" });
  }
  return out;
}
function toc() {
  const list = TOC.has(page()) ? gather() : [], n = list.reduce((a, s) => a + 1 + s.kids.length, 0), show = n >= 4;
  const now = show ? page() + "|" + list.map(s => s.t + ">" + s.kids.map(k => k.t)).join("|") : "";
  if (now === sig && (!show || marks.every(m => m.e.isConnected))) return; sig = now; marks = [];
  if (bar) { bar.remove(); btn.remove(); bar = null; } H.toggleAttribute("data-toc", show); H.removeAttribute("data-tocopen"); if (!show) return;
  bar = document.createElement("nav"); bar.id = "st-toc"; bar.setAttribute("aria-label", "On this page");
  const x = document.createElement("button"); x.className = "x"; x.type = "button"; x.textContent = "Close"; x.onclick = () => H.removeAttribute("data-tocopen");
  const h = document.createElement("div"); h.className = "t"; const h1 = document.querySelector("main h1"); h.textContent = h1 ? words(h1) : "On this page";
  const ol = document.createElement("ol"); bar.append(x, h, ol);
  const item = (o, li) => { const b = document.createElement("button"); b.type = "button"; b.className = "i"; if (o.lv) { const l = document.createElement("span"); l.className = "lv"; l.textContent = o.lv; l.title = "Level " + o.lv; b.append(l); } const s = document.createElement("span"); s.textContent = o.t; b.append(s); b.onclick = () => { H.removeAttribute("data-tocopen"); scrollTo({ top: o.e.getBoundingClientRect().top + scrollY - 88, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }; li.append(b); marks.push({ e: o.e, b, li }); };
  for (const s of list) { const li = document.createElement("li"); item(s, li); if (s.kids.length) { if (/^class features|^features|^subclass features/i.test(s.t)) li.className = "open keep"; const o2 = document.createElement("ol"); for (const k of s.kids) { const l2 = document.createElement("li"); item(k, l2); o2.append(l2); } li.append(o2); } ol.append(li); }
  btn = document.createElement("button"); btn.id = "st-tocb"; btn.type = "button"; btn.textContent = "Contents"; btn.onclick = () => { H.setAttribute("data-tocopen", ""); x.focus(); };
  document.body.append(bar, btn); spy();
}
function spy() {
  if (!bar) return; let on = null; for (const m of marks) if (m.e.getBoundingClientRect().top < 130) on = m;
  for (const m of marks) { m.b.classList.toggle("on", m === on); if (m.li.parentElement.parentElement === bar) m.li.classList.toggle("open", m.li.classList.contains("keep") || (!!on && m.li.contains(on.b))); }
  if (on && innerWidth >= 1280) { const r = on.b.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (r.top < b.top + 40 || r.bottom > b.bottom - 40) bar.scrollTop += r.top - b.top - b.height / 3; }
}
let st = 0; addEventListener("scroll", () => { if (!st) st = requestAnimationFrame(() => { st = 0; spy(); }); }, { passive: true });
document.addEventListener("click", e => { if (H.hasAttribute("data-tocopen") && !e.target.closest("#st-toc,#st-tocb")) H.removeAttribute("data-tocopen"); });

/* ---------- character sheet ---------- */
const PART = [["Core Stats", "who"], ["Hit Points", "vitals"], ["Ability Scores", "abilities"], ["Attacks", "attacks"], ["Skills & Tools", "skills"], ["Passive Skills", "passive"], ["Custom Resources", "resources"], ["Speed & Movement", "speed"]];
function sheet() {
  const a = $(".sheet-container h3").find(h => words(h).startsWith("Ability Scores")); const box = a && a.closest(".sheet-card") && a.closest(".sheet-card").parentElement;
  if (!box) return; set(box, "data-st", "overview");
  for (const k of box.children) { const t = words(k), p = PART.find(([n]) => $("h3,span", k).some(h => words(h).startsWith(n))); if (p) set(k, "data-so", p[1]); }
}

function run() {
  const p = page(); set(H, "data-page", p); H.toggleAttribute("data-edit", /Edit$|^(BulkEdit|CharacterBuilder)$/.test(p));
  if (p === "ClassDetail" || p === "SubclassDetail") classPage(); else H.style.removeProperty("--st-accent");
  if (p === "CharacterSheet") sheet();
  if (!H.hasAttribute("data-edit")) { colours(); toc(); } else if (bar) toc();
}
let t = 0, last = 0;
const soon = () => { if (t) return; t = setTimeout(() => { t = 0; last = Date.now(); try { run(); } catch (e) { console.error("look", e); } }, Date.now() - last > 400 ? 30 : 250); };
new MutationObserver(ms => { if (ms.some(m => !(m.target.closest && m.target.closest("#st-toc")) && m.target !== document.body)) soon(); }).observe(document, { subtree: true, childList: true });
addEventListener("popstate", soon); soon();
})();
