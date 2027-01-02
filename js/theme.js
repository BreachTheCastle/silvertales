/* Silvertales look layer: page contents list, readable colours, sheet order.
   It never changes words or saved content, and does nothing inside editors. */
(() => {
const H = document.documentElement, $ = (s, r) => [...(r || document).querySelectorAll(s)];
const page = () => { const p = ((window.__vwin && window.__vwin.location.pathname) || location.pathname).split("/").filter(Boolean).pop() || "Home"; return /^[A-Z]\w*$/.test(p) ? p : "Home"; };
const set = (e, k, v) => { if (e && e.getAttribute(k) !== v) e.setAttribute(k, v); };
/* An entry open in a panel (js/lists.js) gets the same look as its own page: what runs on "main" there runs on the panel here. */
let panel = null;
const within = s => { const r = panel || document.querySelector("main"); return r ? $(s, r) : []; };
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
/* how many option cards share a row, so that the last row is full or nearly */
const abreast = n => n < 4 ? n : n % 3 !== 1 ? 3 : n > 4 && n % 4 % 3 === 0 ? 4 : 2;
function classPage() {
  const pill = $("main .rounded-full.inline-block").find(e => /^Level \d+/.test(e.textContent)), c = pill && rgb(getComputedStyle(pill).backgroundColor);
  const acc = c ? readable(c, [255, 255, 255], 4.5) || c.slice(0, 3) : null;
  H.style.setProperty("--st-accent", acc ? `rgb(${acc})` : "#6d28d9");
  $("main .rounded-full.inline-block").forEach(e => /^Level \d+/.test(e.textContent) && set(e, "data-stlevel", ""));
  for (const h of $("main h3")) {
    const g = h.parentElement.querySelector(":scope > .grid"), t = h.textContent.trim();
    if (t === "Core Traits" || t === "Proficiencies") { set(g, "data-st", "facts"); set(h.parentElement, "data-sttop", ""); set(h.parentElement.parentElement, "data-stcol", ""); } if (t === "Equipment") set(g, "data-st", "kits");
  }
  for (const l of $("main [data-stlevel]")) { const n = /\d+/.exec(l.textContent)[0], c = [...l.parentElement.querySelectorAll("h4")].filter(h => h.closest(".border-l-4") && !h.closest(".prose")); c.forEach(h => set(h, "data-stlv", "Level " + n + ": ")); l.toggleAttribute("data-sthide", c.length > 0); }
  for (const p of $("main p.uppercase")) {
    if (!/^choose/i.test(p.textContent.trim())) continue; const box = p.parentElement, os = [...box.children].filter(k => k !== p && k.classList.contains("rounded-xl") && k.firstElementChild && k.firstElementChild.tagName === "P");
    if (os.length < 2) continue; set(box, "data-st", "options"); box.style.setProperty("--stn", abreast(os.length)); os.forEach(o => set(o, "data-stopt", ""));
    if (os.length > 4) { set(box, "data-stfold", ""); os.forEach(o => { const t = o.firstElementChild; if (!t.hasAttribute("aria-expanded")) { set(t, "aria-expanded", "false"); } if (phone.matches) { set(t, "role", "button"); set(t, "tabindex", "0"); } }); }
  }
}
const phone = matchMedia("(max-width:640px)");
const flip = t => { const o = t.parentElement, on = o.toggleAttribute("data-stopen"); t.setAttribute("aria-expanded", String(on)); };
const foldHit = e => phone.matches && e.target.closest && e.target.closest("[data-stfold]>[data-stopt]>p:first-child");
document.addEventListener("click", e => { const t = foldHit(e); if (t) flip(t); });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && foldHit(e) === e.target && e.target.matches("p")) { e.preventDefault(); flip(e.target); } if (e.key === "Escape") H.removeAttribute("data-tocopen"); });

/* ---------- kinds of section: each has its own colour, icon and divider, the same on every page ---------- */
const KIND = [["table", /^table\b|progression|\btable$/i], ["rule", /optional|variant|multiclass/i], ["best", /paragon|capstone/i], ["gift", /gifts?\b|options|choose/i], ["path", /subclass(?:es)?$|archetypes$|cultures/i], ["feat", /features?\b|traits$/i], ["gear", /equipment|gear|starting/i], ["fact", /^(?:core|size|speed|age|proficienc|hit points|languages?|skills?|ability score)/i]];
function sections(p) {
  if (!SECT.has(p)) return; let was = "";
  for (const h of within("h2,h3")) { if (editing(h) || h.closest("[data-stopt],nav,.stl-name") || h.hasAttribute("data-stlead") || h.closest(".prose") && h.tagName === "H3") continue; const t = words(h); if (!t) continue; const k = /^core traits/i.test(t) ? "fact" : (KIND.find(x => x[1].test(t)) || ["tale"])[0]; set(h, "data-sk", k); const s = h.parentElement; if (s.tagName === "SECTION") set(s, "data-skin", k); }
  for (const h of $("main [data-stlv]")) { const n = h.getAttribute("data-stlv").replace(/[^\w ]/g, "").trim(), c = h.closest(".border-l-4"); if (!c) continue; if (n !== was) set(c, "data-stnew", n); else c.removeAttribute("data-stnew"); was = n; }
}
const SECT = new Set(["ClassDetail", "SubclassDetail", "HeritageDetail", "CultureDetail", "TraditionDetail", "DestinyDetail", "BackgroundDetail"]);

/* ---------- contents list ---------- */
const TOC = new Set(["ClassDetail", "SubclassDetail", "RuleDetail", "HeritageDetail", "CultureDetail", "TraditionDetail", "MonsterDetail", "DestinyDetail", "BackgroundDetail"]);
let bar, btn, marks = [], sig = "";
const words = e => e.textContent.replace(/\s+/g, " ").trim();
function gather() {
  const out = []; let level = "";
  for (const e of within("h2,h3,h4,[data-stlevel],.leading-none.tracking-tight.font-semibold")) {
    if (e.closest("nav,#st-toc,.stl-name,[role=dialog],[data-stopt]") || editing(e) || !e.offsetParent && !e.hasAttribute("data-stlevel")) continue; const t = words(e); if (!t || t.length > 90 || e.hasAttribute("data-stlead")) continue;
    if (e.hasAttribute("data-stlevel")) { level = t.replace("Level ", ""); continue; }
    const top = e.tagName === "H4" ? 0 : e.closest(".prose") && e.tagName === "H3" && out.length && out[out.length - 1].prose !== false && e.closest(".prose").querySelector("h2") ? 0 : 1;
    if (top && e.closest("[data-sttop]")) out.unshift({ e, t, kids: [], prose: false }); else if (top || !out.length) out.push({ e, t, kids: [], prose: !!e.closest(".prose") }); else out[out.length - 1].kids.push({ e, t, lv: /feature/i.test(out[out.length - 1].t) ? level : "" });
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
  const item = (o, li) => { const b = document.createElement("button"); b.type = "button"; b.className = "i"; if (o.e.dataset.sk) b.setAttribute("data-sk", o.e.dataset.sk); if (o.lv) { const l = document.createElement("span"); l.className = "lv"; l.textContent = o.lv; l.title = "Level " + o.lv; b.append(l); } const s = document.createElement("span"); s.textContent = o.t; b.append(s); b.onclick = () => { H.removeAttribute("data-tocopen"); for (let d = o.e.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; scrollTo({ top: o.e.getBoundingClientRect().top + scrollY - 88, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }; li.append(b); marks.push({ e: o.e, b, li }); };
  for (const s of list) { const li = document.createElement("li"); item(s, li); if (s.kids.length) { if (/^class features|^features|^subclass features/i.test(s.t)) li.className = "open keep"; const o2 = document.createElement("ol"); for (const k of s.kids) { const l2 = document.createElement("li"); item(k, l2); o2.append(l2); } li.append(o2); } ol.append(li); }
  btn = document.createElement("button"); btn.id = "st-tocb"; btn.type = "button"; btn.textContent = "Contents"; btn.onclick = () => { H.setAttribute("data-tocopen", ""); x.focus(); };
  document.body.append(bar, btn); spy();
}
function spy() {
  if (!bar) return; let on = null; for (const m of marks) if (m.e.getBoundingClientRect().top < 130) on = m;
  for (const m of marks) { m.b.classList.toggle("on", m === on); if (m.li.parentElement.parentElement === bar) m.li.classList.toggle("open", m.li.classList.contains("keep") || (!!on && m.li.contains(on.b))); }
  if (on && innerWidth >= 1280) { const r = on.b.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (r.top < b.top + 40 || r.bottom > b.bottom - 40) bar.scrollTop += r.top - b.top - b.height / 3; }
}
/* the same list in a panel: folded under its buttons, so the text keeps the whole width */
let fold = null, foldSig = "";
function panelToc(p) {
  const list = panel && TOC.has(p) ? gather() : [], show = list.reduce((a, s) => a + 1 + s.kids.length, 0) >= 4, pane = show && panel.parentElement;
  const now = show ? p + "|" + words(panel.querySelector(".stl-name")) + "|" + list.map(s => s.t + ">" + s.kids.map(k => k.t)).join("|") : "";
  if (now === foldSig && (!show || fold.isConnected && fold.nextElementSibling === pane && fold.items.every(e => e.isConnected))) return; foldSig = now;
  if (fold) fold.remove(); fold = null; if (!show) return;
  fold = document.createElement("details"); fold.className = "stl-toc"; fold.items = []; const top = document.createElement("summary"), nav = document.createElement("nav"); top.textContent = "Contents"; nav.setAttribute("aria-label", "In this entry"); fold.append(top, nav);
  const item = (o, ul) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; if (o.e.dataset.sk) b.setAttribute("data-sk", o.e.dataset.sk); b.append(o.t); fold.items.push(o.e);
    b.onclick = () => { top.parentElement.open = false; pane.scrollTo({ top: pane.scrollTop + (o.e.getBoundingClientRect().top - pane.getBoundingClientRect().top) / (pane.getBoundingClientRect().height / pane.offsetHeight || 1) - 12, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); top.focus({ preventScroll: true }); }; li.append(b); ul.append(li); return li; };
  const ol = document.createElement("ol"); for (const s of list) { const li = item(s, ol); if (s.kids.length) { const o2 = document.createElement("ol"); s.kids.forEach(k => item(k, o2)); li.append(o2); } } nav.append(ol); pane.before(fold);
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

/* ---------- rules words: point at (or tap) one to read what it means ---------- */
/* Every word that explains itself is marked, every time it stands there: a tooltip nobody can see is no tooltip. What is painted
   and what answers are the same words in the same places (AREA and NOTERM), so change both by changing those. */
/* d/glossary.json is built from the site's own rule entries (tools/glossary.py). Words are only
   painted, never wrapped in new tags, so nothing here can end up in saved text. */
const DETAIL = /Detail$/; let hits = new WeakMap(), words2 = null, terms = [], tip = null, tipOf = null, tipT = 0;
const paint = window.Highlight && CSS.highlights ? new Highlight() : null; if (paint) CSS.highlights.set("st-term", paint);
const NEXT = () => !!window.stRules && stRules() === "next";
const terms2 = () => fetch(NEXT() ? "d/next-glossary.json" : "d/glossary.json").then(r => r.ok ? r.json() : []).then(g => { terms = g; hits = new WeakMap(); joins = joined(g); const any = l => l.length ? l.map(x => `(?<t${x.i}>${x.m})`).join("|") : "(?!)"; const all = g.map((x, i) => ({ ...x, i })).sort((a, b) => b.m.length - a.m.length); words2 = [new RegExp(`(?<![\\w-])(?:${any(all.filter(x => !x.c))})(?![\\w])`, "gi"), new RegExp(`(?<![\\w-])(?:${any(all.filter(x => x.c))})(?![\\w])`, "g")]; soon(); }).catch(() => {});
/* "short or long rest", "half or total cover", "fatigue and strife": one phrase, several rules, so all of them are shown */
let joins = [];
function joined(g) {
  const out = [], by = {}, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), AND = ",? (?:or|and|and\\/or) (?:an? )?";
  const add = (pre, W, post) => { const w = `(?:${W.map(x => x[0]).join("|")})`; out.push({ re: new RegExp(`(?<![\\w-])${pre}${w}(?:, ${w})*${AND}${w}${post}(?![\\w])`, "gi"), W: W.map(x => [new RegExp(`(?<![\\w-])(?:${x[0]})`, "i"), x[1]]) }); };
  g.forEach((x, i) => { const p = x.n.toLowerCase().split(" "); if (p.length !== 2) return; (by["> " + p[1]] ??= []).push([esc(p[0]), i]); (by["< " + p[0]] ??= []).push([esc(p[1]) + "s?", i]); });
  for (const k in by) if (by[k].length > 1) k[0] === ">" ? add("", by[k], " " + esc(k.slice(2)) + "s?") : add(esc(k.slice(2)) + " ", by[k], "");
  const at = n => g.findIndex(x => x.n.toLowerCase() === n), some = l => l.map(([p, n]) => [p, at(n)]).filter(x => x[1] >= 0);
  const f = some([["fatigue", "fatigue"], ["strife", "strife"]]), r = some([["resistan(?:ce|t)", "resistance"], ["vulnerab(?:ility|le)", "vulnerability"], ["immun(?:ity|e)", at("immunity") < 0 ? "damage immunity" : "immunity"]]);
  if (f.length > 1) add("", f, ""); if (r.length > 1) add("", r, "(?= to)"); return out;
}
terms2(); addEventListener("st_rules", () => { symbols(); terms2(); });
function find(n) {
  const old = hits.get(n); if (old && old.d === n.data) return old.h; const h = [];
  if (n.data.length > 1) for (const re of words2) for (const m of n.data.matchAll(re)) { const k = Object.keys(m.groups).find(k => m.groups[k] !== undefined); if (k) h.push({ a: m.index, b: m.index + m[0].length, g: +k.slice(1) }); }
  if (n.data.length > 9) for (const j of joins) for (const m of n.data.matchAll(j.re)) { const a = m.index, b = a + m[0].length, gs = j.W.filter(w => w[0].test(m[0])).map(w => w[1]); if (gs.length < 2) continue; for (let i = h.length; i--;) if (h[i].a < b && h[i].b > a) h.splice(i, 1); h.push({ a, b, g: gs.join("+"), gs }); }
  h.sort((x, y) => x.a - y.a); hits.set(n, { d: n.data, h }); return h;
}
const NOTERM = "a,button,nav,summary,script,style,[role=heading],[data-stname],.stl-bar,.stl-toc,#st-toc,#st-tip,.nx-c,h1,h2,h3,h4,input,textarea,select,label,svg,.game-term-hover,[contenteditable=true],.ql-editor,[role=button],[data-stopt]>p:first-child";
const shown = (h, here) => (h.gs || [h.g]).map(i => terms[i]).filter(t => !t.r || !here.includes(t.r));
/* an entry explains its words all over its page or panel; elsewhere only the parts that ask for it do */
const AREA = p => panel ? "main .stl-pane" : DETAIL.test(p) ? "main" : /^Character(?:Sheet|Builder)$/.test(p) ? ".sheet-container .prose,[data-terms]" : "main [data-terms]";
const typing = () => H.hasAttribute("data-edit") && page() !== "CharacterBuilder";   // the builder is for reading and choosing
function glossary() {
  if (!words2 || !paint) return; paint.clear(); if (typing()) return; const here = location.hash + location.search, seen = new Set();
  for (const box of $(AREA(page()))) {
    if (editing(box)) continue; const w = document.createTreeWalker(box, 5, { acceptNode: n => n.nodeType === 3 ? 1 : n.matches(NOTERM) ? 2 : 3 });
    for (let n; (n = w.nextNode());) { if (seen.has(n)) continue; seen.add(n); for (const h of find(n)) if (shown(h, here).length) { const r = new Range(); r.setStart(n, h.a); r.setEnd(n, h.b); paint.add(r); } }
  }
}
function termAt(x, y, el) {
  if (!words2 || !el || !el.closest || typing() || !el.closest(AREA(page())) || el.closest(NOTERM)) return null;
  let n, o; if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { n = c.offsetNode; o = c.offset; } } else if (document.caretRangeFromPoint) { const c = document.caretRangeFromPoint(x, y); if (c) { n = c.startContainer; o = c.startOffset; } }
  if (!n || n.nodeType !== 3) return null; const h = find(n).find(h => o >= h.a && o <= h.b); if (!h) return null;
  const gs = shown(h, location.hash + location.search); if (!gs.length) return null;
  const r = new Range(); r.setStart(n, h.a); r.setEnd(n, h.b); const b = [...r.getClientRects()].find(b => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2);
  return b ? { g: gs[0], gs, b, key: n.data.slice(h.a - 9, h.b + 9) + h.a } : null;
}
/* a fingertip is wider than a word: a tap just beside one counts */
function nearTerm(e) { if (e.target.closest(NOTERM)) return null; for (const [x, y] of [[0, -9], [0, 9], [-10, 0], [10, 0]]) { const t = termAt(e.clientX + x, e.clientY + y, document.elementFromPoint(e.clientX + x, e.clientY + y)); if (t) return t; } return null; }
function hideTip() { clearTimeout(tipT); if (tip) tip.hidden = true; tipOf = null; }
function showTip(t) {
  if (tipOf === t.key) return; tipOf = t.key;
  if (!tip) { tip = document.createElement("div"); tip.id = "st-tip"; tip.setAttribute("role", "tooltip"); document.body.append(tip); tip.addEventListener("pointerleave", e => e.pointerType === "mouse" && hideTip()); }
  tip.textContent = ""; tip.classList.toggle("two", !!t.gs && t.gs.length > 1);
  for (const g of t.gs || [t.g]) {
    const d = document.createElement("section"), h = document.createElement("div"); h.className = "h"; const b = document.createElement("b"); b.textContent = g.n; const k = document.createElement("span"); k.textContent = g.href || g.k === "Condition" || g.k === "Skill" ? g.k : "Rule"; h.append(b, k); d.append(h);
    /* a condition is a list of separate effects; a rule reads as sentences */
    const list = g.t.length > 1 && (g.k === "Condition" || g.t.some(s => /^Level \d+:/.test(s))); let u = list ? document.createElement("ul") : d;
    if (list && /^Level/.test(g.t[1])) { const p = document.createElement("p"); p.textContent = g.t[0]; d.append(p); }
    for (const s of list && d.querySelector("p") ? g.t.slice(1) : g.t) { const l = document.createElement(list ? "li" : "p"), m = /^(Level \d+:) (.*)/.exec(s); if (m) { const q = document.createElement("b"); q.textContent = m[1] + " "; l.append(q, m[2]); } else l.textContent = s; u.append(l); }
    if (list) d.append(u);
    if (!g.r && !g.href) { tip.append(d); continue; } const a = document.createElement("a"); a.href = g.href || "#RuleDetail-" + g.r; a.textContent = g.go || (g.href ? "Open the class" : "Read the full rule"); if (!g.go) a.setAttribute("aria-label", a.textContent + ": " + g.n); a.onclick = () => { window.__stJump = g.href ? null : { h: g.n, id: g.r, at: Date.now() }; setTimeout(hideTip, 0); }; d.append(a); tip.append(d);
  } tip.hidden = false; tip.scrollTop = 0;
  /* a panel that covers the page (a dialog) hides what lies outside it, so the explanation moves into it and above it */
  const over = [...document.querySelectorAll("dialog[open]")].pop() || document.body; if (tip.parentElement !== over) over.append(tip);
  if (tip.showPopover) { if (over === document.body) tip.removeAttribute("popover"); else { tip.popover = "manual"; if (!tip.matches(":popover-open")) tip.showPopover(); } }
  const z = tip.getBoundingClientRect().width / tip.offsetWidth || 1, w = tip.offsetWidth * z, ht = tip.offsetHeight * z;   // larger text (Settings) scales the explanation and its position
  tip.style.left = Math.max(10, Math.min(t.b.left - 14, innerWidth - w - 10)) / z + "px"; tip.style.top = (t.b.bottom + ht + 14 > innerHeight && t.b.top - ht - 6 > 0 ? t.b.top - ht - 6 : Math.max(10, Math.min(t.b.bottom + 6, innerHeight - ht - 10))) / z + "px";
}
/* symbols and linked names explain themselves too */
function tipFor(el) {
  const s = el && el.closest && el.closest(".st-sym,.st-ref"); if (!s) return null; let g;
  if (s.matches(".st-ref")) g = window.stRefTip && window.stRefTip(s); else { const k = SYM[s.dataset.act], w = terms.find(t => t.n === k[1]); g = { n: k[0], k: "Rule", t: w ? w.t : [k[0]], r: w ? w.r : "" }; if (!w) g.href = "#Rules"; }
  return g && { g, b: s.getBoundingClientRect(), key: s };
}
document.addEventListener("focusin", e => { if (e.target.matches && e.target.matches(".st-sym,.st-ref") && e.target.matches(":focus-visible")) showTip(tipFor(e.target)); });
/* "Read the full rule" goes to the right part of the page, and shows where it is */
function jump(p) {
  const j = window.__stJump; if (!j) return; if (Date.now() - j.at > 8000) { window.__stJump = null; return; } if (p !== "RuleDetail" || !location.hash.includes(j.id)) return;
  const bare = s => s.toLowerCase().replace(/s\b|[^a-z ]/g, "").trim(), n = bare(j.h), H2 = $("main :is(h2,h3,h4)"), h = H2.find(x => bare(words(x)) === n) || H2.find(x => bare(words(x)).split(" ").join(" ").includes(n)); if (!$("main .rule-content,main .prose").length) return;
  window.__stJump = null; if (h) setTimeout(() => { h.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); h.classList.add("st-here"); setTimeout(() => h.classList.remove("st-here"), 2600); }, 120);
}
let mv = 0; document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || mv) return; mv = requestAnimationFrame(() => {
    mv = 0; if (tip && !tip.hidden && tip.contains(e.target)) { clearTimeout(tipT); return; } const t = e.buttons ? null : tipFor(e.target) || termAt(e.clientX, e.clientY, e.target); clearTimeout(tipT);
    if (t) { if (tipOf !== t.key) tipT = setTimeout(() => showTip(t), 140); } else if (tipOf) tipT = setTimeout(hideTip, 260);
  });
}, { passive: true });
document.addEventListener("click", e => { if (tip && tip.contains(e.target)) return; const y = e.target.closest && e.target.closest(".st-sym"); if (y) { tipOf = null; showTip(tipFor(y)); return; } const t = termAt(e.clientX, e.clientY, e.target) || e.pointerType === "touch" && nearTerm(e); if (t && !String(getSelection())) { tipOf = null; showTip(t); } else hideTip(); });
document.addEventListener("keydown", e => e.key === "Escape" && hideTip()); addEventListener("scroll", e => tipOf && !(tip && tip.contains(e.target)) && hideTip(), { passive: true, capture: true });

/* ---------- which kinds of action a feature uses ---------- */
function facts(text) {   // which kinds of action the text lets you take
  const out = new Set(), S = text.replace(/\((?:for example|e\.g\.)[^)]*\)/gi, "").replace(/\s+/g, " ").split(/(?<=[.!?:;])\s+/);
  for (const s of S) for (const m of s.matchAll(/\b(?:as|using|use|spend|take|expend) (?:an?|your|one) (bonus action|reaction|action)\b(?! (?:die|dice|surge|on its|on their))/gi)) { const b = s.slice(0, m.index); if (/\byou\b/i.test(b.slice(-90)) || /^as/i.test(m[0]) && /\byou\b/i.test(s.slice(m.index, m.index + 170))) if (!/\b(?:creature|target|ally|allies|it|they|enemy|enemies|opponent|attacker)\b[^,.;]{0,22}$/i.test(b)) out.add(m[1]); }
  return [...out];
}
/* long text in short pieces, see js/easy.js */
function easy(p) { if (window.easyRead && (DETAIL.test(p) || p === "CharacterSheet")) for (const e of $(p === "CharacterSheet" ? ".sheet-container .prose" : (panel ? ".stl-pane" : "main") + " :is(.prose,.rule-content)")) if (!editing(e)) easyRead(e); }
/* The action symbols. To change the action system, change this list: name shown, rules word it explains, picture. */
const SYM = { act: ["Action", "Action", '<path d="M8 1.2 14.8 8 8 14.8 1.2 8z"/>'], bonus: ["Bonus action", "Bonus action", '<path d="M8 2 15 14H1z"/>'], react: ["Reaction", "Reaction", '<path d="M6.6 1.6v3.1h2.6a5 5 0 0 1 0 10H4.4v-2.6h4.8a2.4 2.4 0 0 0 0-4.8H6.6v3.1L1.6 6z"/>'], free: ["Free object interaction", "Free object interaction", '<path fill-rule="evenodd" d="M8 1.2 14.8 8 8 14.8 1.2 8zM8 4.4 4.4 8 8 11.6 11.6 8z"/>'] };
/* with the new rules on (js/next.js), an action is two points and a bonus action is one */
const NOWSYM = { act: SYM.act, bonus: SYM.bonus, free: SYM.free };
function symbols() { Object.assign(SYM, NEXT() ? { act: ["2 Action Points", "Action", '<path d="M4.6 2.6 8.4 8 4.6 13.4.8 8zM11.4 2.6 15.2 8l-3.8 5.4L7.6 8z"/>'], bonus: ["1 Action Point", "Bonus action", NOWSYM.act[2]], free: ["No Action Points", "Free object interaction", NOWSYM.free[2]] } : NOWSYM); }
symbols();
const symOf = t => { t = String(t || "").trim().toLowerCase(); if (NEXT()) { if (/^1 ap\b/.test(t)) return "bonus"; if (/^2 ap\b/.test(t)) return "act"; if (/^free$/.test(t)) return "free"; } return /^(?:1 |an? )?bonus action/.test(t) ? "bonus" : /^(?:1 |an? )?reaction/.test(t) ? "react" : /^(?:1 |an? )?action\b/.test(t) ? "act" : /object interaction/.test(t) ? "free" : ""; };
const symHTML = k => `<button type="button" class="st-sym" data-act="${k}" aria-label="${SYM[k][0]}">${k === "free" && NEXT() ? "No AP" : `<svg viewBox="0 0 16 16" aria-hidden="true">${SYM[k][2]}</svg>`}</button>`;
window.stSym = t => { const k = symOf(t); return k && symHTML(k); };
const read = new WeakMap(), FACTPAGE = /^(Class|Subclass|Feat|MagicItem|Heritage|Culture|Background|Destiny|Power|MartialKnack)Detail$/;
function put(h, ks) { const now = [...h.querySelectorAll(":scope>.st-syms .st-sym")].map(x => x.dataset.act).join(); if (now === ks.join()) return; const old = h.querySelector(":scope>.st-syms"); if (old) old.remove(); if (!ks.length) return; const s = document.createElement("span"); s.className = "st-syms"; s.innerHTML = ks.map(symHTML).join(""); h.append(s); }
function chips(p) {
  if (p === "MonsterDetail" || p === "SummonDetail") for (const h of H.hasAttribute("data-nxp") ? [] : $("main .tracking-tight,main h3")) { const m = /^(Actions|Bonus Actions|Reactions)$/.exec(words(h)); if (m) put(h, [symOf(m[1].replace(/s$/, ""))]); }
  if (!FACTPAGE.test(p)) return;
  let lead = /^(Feat|MagicItem|Power|MartialKnack)/.test(p);
  for (const e of within(".prose")) {
    if (e.closest("[data-stopt]") || editing(e) || e.parentElement.closest(".prose")) continue;
    const pr = e.previousElementSibling, first = lead; lead = false; let h = pr && /^H[3-5]$/.test(pr.tagName) ? pr : first ? panel ? panel.querySelector(".stl-name") : document.querySelector("main h1") : null;
    if (h && /[◆↺○]|\(no AP\)/.test(words(h))) continue; if (!h || read.get(e) === e.textContent.length && h.querySelector(".st-syms")) continue; read.set(e, e.textContent.length); if (e.textContent.length > 3000) continue;
    const t = e.innerHTML.replace(/<\/?(?:p|li|ul|div|br|h\d|tr|td)[^>]*>/g, ". ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
    const ks = facts(t).map(symOf).filter(Boolean); if (/free object interaction/i.test(t)) ks.push("free"); put(h, ["act", "bonus", "react", "free"].filter(k => ks.includes(k)));
  }
}

/* ---------- monsters: save beside each score, initiative worked out ---------- */
function monster() {
  const lab = $("main p").find(e => e.textContent === "STR"); if (!lab) return; const grid = lab.parentElement.parentElement, info = grid.nextElementSibling, line = info && [...info.children].find(d => /^Saving Throws:/.test(words(d)));
  const card = grid.parentElement; set(card, "data-ststats", ""); for (const k of card.children) set(k, "data-stat", k === grid ? "2" : k === info ? "3" : /^(Armor Class|Hit Points|Speed)/.test(words(k)) ? "1" : k.matches(".shrink-0") ? "hr" : "4");
  const sv = {}; let left = line ? words(line).replace("Saving Throws:", "") : ""; left = left.replace(/\b(Str|Dex|Con|Int|Wis|Cha)[a-z]*\.? ([+\-−–] ?\d+)( ?\([^)]*\))?,?/gi, (_, a, n, x) => { sv[a.toUpperCase()] = n.replace(/[−–] ?/, "-") + (x || ""); return ""; });
  for (const c of grid.children) { const k = words(c.children[0]), m = c.children[2]; if (!m) continue; const mod = words(m); set(c, "data-stsave", "Save " + (sv[k] || mod)); c.toggleAttribute("data-stprof", !!sv[k]); if (k === "DEX" && info && /^[+\-−]\d+$/.test(mod)) { set(info, "data-stinit", ""); const v = +mod.replace("−", "-"); let i = info.querySelector(".st-init"); const t = `${mod} (or ${10 + v} if you don't roll)`; if (!i) { i = document.createElement("div"); i.className = "st-init"; const a = document.createElement("span"), b = document.createElement("span"); a.className = "font-semibold text-gray-700"; a.textContent = "Initiative:"; b.className = "ml-2"; i.append(a, b); info.append(i); } if (i.lastChild.textContent !== t) i.lastChild.textContent = t; } }
  if (line) line.toggleAttribute("data-sthide", !left.trim());
}

function run() {
  const p = page(); set(H, "data-page", p); H.toggleAttribute("data-edit", /Edit$|^(BulkEdit|CharacterBuilder)$/.test(p));
  if (p === "ClassDetail" || p === "SubclassDetail") classPage(); else H.style.removeProperty("--st-accent");
  document.querySelectorAll("header a[href], header button").forEach(e => {   // icon-only on phones, so they need a spoken name
    if (e.getAttribute("aria-label") || e.title) return; const w = e.innerText.trim(), u = e.getAttribute("href") || "";
    if (!w && e.getAttribute("aria-haspopup") === "dialog") set(e, "aria-label", "Menu"); else if (!w && /\/Home$/.test(u)) set(e, "aria-label", "Silver Tales home"); else if (!w && /CharacterBuilder/.test(u)) set(e, "aria-label", "Create character"); });
  if (p === "MonsterDetail" || p === "SummonDetail") { const b = document.querySelector("main .justify-between>button:first-child"); if (b && b.querySelector(".lucide-arrow-left")) set(b, "aria-label", p === "MonsterDetail" ? "All monsters" : "All summons"); }
  document.querySelectorAll("main .overflow-x-auto").forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && !e.querySelector("a,button,input")) { set(e, "tabindex", "0"); set(e, "role", "region"); set(e, "aria-label", "Table, scrolls sideways"); } });
  if (p === "RuleDetail") { const n = document.querySelector("main .bg-card.shadow-xl .tracking-tight.font-semibold"); if (n) { set(n, "data-stname", ""); set(n, "role", "heading"); set(n, "aria-level", "1"); } }
  if (p === "CharacterSheet") sheet(); if (p === "MonsterDetail" || p === "SummonDetail") monster();
  if (!H.hasAttribute("data-edit")) { panel = DETAIL.test(p) ? null : document.querySelector("main .stl-pane>.stl-entry[data-entry]"); const q = panel ? panel.dataset.entry : p; easy(q); chips(q); colours(); sections(q); toc(); panelToc(q); window.stLinks && stLinks(); glossary(); jump(p); } else { if (bar) toc(); glossary(); }
}
let t = 0, last = 0;
const soon = () => { if (t) return; t = setTimeout(() => { t = 0; last = Date.now(); try { run(); } catch (e) { console.error("look", e); } }, Date.now() - last > 400 ? 30 : 250); };
new MutationObserver(ms => { if (ms.some(m => !(m.target.closest && m.target.closest("#st-toc,#st-tip,.stl-toc")) && m.target !== document.body)) soon(); }).observe(document, { subtree: true, childList: true });
addEventListener("popstate", soon); soon();
})();
