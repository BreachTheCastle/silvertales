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
    if (t === "Core Traits" || t === "Proficiencies") { set(g, "data-st", "facts"); set(h.parentElement, "data-sttop", ""); set(h.parentElement.parentElement, "data-stcol", ""); } if (t === "Equipment") set(g, "data-st", "kits");
  }
  for (const l of $("main [data-stlevel]")) { const n = /\d+/.exec(l.textContent)[0], c = [...l.parentElement.querySelectorAll("h4")].filter(h => h.closest(".border-l-4") && !h.closest(".prose")); c.forEach(h => set(h, "data-stlv", "Level " + n + ": ")); l.toggleAttribute("data-sthide", c.length > 0); }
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
  for (const e of $("main :is(h2,h3,h4,[data-stlevel],.leading-none.tracking-tight.font-semibold)")) {
    if (e.closest("nav,#st-toc,[role=dialog],[data-stopt]") || editing(e) || !e.offsetParent && !e.hasAttribute("data-stlevel")) continue; const t = words(e); if (!t || t.length > 90 || e.hasAttribute("data-stlead")) continue;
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

/* ---------- rules words: point at (or tap) one to read what it means ---------- */
/* d/glossary.json is built from the site's own rule entries (tools/glossary.py). Words are only
   painted, never wrapped in new tags, so nothing here can end up in saved text. */
const DETAIL = /Detail$/, hits = new WeakMap(); let words2 = null, terms = [], tip = null, tipOf = null, tipT = 0;
const paint = window.Highlight && CSS.highlights ? new Highlight() : null; if (paint) CSS.highlights.set("st-term", paint);
fetch("d/glossary.json").then(r => r.ok ? r.json() : []).then(g => { terms = g; const any = l => l.length ? l.map(x => `(?<t${x.i}>${x.m})`).join("|") : "(?!)"; const all = g.map((x, i) => ({ ...x, i })).sort((a, b) => b.m.length - a.m.length); words2 = [new RegExp(`(?<![\\w-])(?:${any(all.filter(x => !x.c))})(?![\\w])`, "gi"), new RegExp(`(?<![\\w-])(?:${any(all.filter(x => x.c))})(?![\\w])`, "g")]; soon(); }).catch(() => {});
function find(n) {
  const old = hits.get(n); if (old && old.d === n.data) return old.h; const h = [];
  if (n.data.length > 3) for (const re of words2) for (const m of n.data.matchAll(re)) { const k = Object.keys(m.groups).find(k => m.groups[k] !== undefined); if (k) h.push({ a: m.index, b: m.index + m[0].length, g: +k.slice(1) }); }
  h.sort((x, y) => x.a - y.a); hits.set(n, { d: n.data, h }); return h;
}
const NOTERM = "a,button,h1,h2,h3,h4,input,textarea,select,label,svg,.game-term-hover,[contenteditable=true],.ql-editor,[role=button],[data-stopt]>p:first-child";
function glossary() {
  if (!words2 || !paint) return; const p = page(); paint.clear(); if (!DETAIL.test(p) && p !== "CharacterSheet") return;
  const here = location.hash + location.search;
  for (const box of $(p === "CharacterSheet" ? ".sheet-container .prose" : "main :is(.prose,.rule-content)")) {
    if (box.parentElement.closest(".prose,.rule-content") || editing(box) || box.closest("[contenteditable=true]")) continue;
    let seen = new Set(); const w = document.createTreeWalker(box, 5, { acceptNode: n => n.nodeType === 3 ? 1 : /^H[1-4]$/.test(n.tagName) ? (seen = new Set(), 2) : n.matches(NOTERM) ? 2 : 3 });
    for (let n; (n = w.nextNode());) for (const h of find(n)) {
      if (seen.has(h.g) || here.includes(terms[h.g].r)) continue; seen.add(h.g); const r = new Range(); r.setStart(n, h.a); r.setEnd(n, h.b); paint.add(r);
    }
  }
}
function termAt(x, y, el) {
  if (!words2 || !el || !el.closest || H.hasAttribute("data-edit") || !el.closest(".prose,.rule-content") || el.closest(NOTERM)) return null;
  let n, o; if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { n = c.offsetNode; o = c.offset; } } else if (document.caretRangeFromPoint) { const c = document.caretRangeFromPoint(x, y); if (c) { n = c.startContainer; o = c.startOffset; } }
  if (!n || n.nodeType !== 3) return null; const h = find(n).find(h => o >= h.a && o <= h.b); if (!h) return null;
  if ((location.hash + location.search).includes(terms[h.g].r)) return null;
  const r = new Range(); r.setStart(n, h.a); r.setEnd(n, h.b); const b = [...r.getClientRects()].find(b => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2);
  return b ? { g: terms[h.g], b, key: n.data.slice(h.a - 9, h.b + 9) + h.a } : null;
}
function hideTip() { clearTimeout(tipT); if (tip) tip.hidden = true; tipOf = null; }
function showTip(t) {
  if (tipOf === t.key) return; tipOf = t.key;
  if (!tip) { tip = document.createElement("div"); tip.id = "st-tip"; tip.setAttribute("role", "tooltip"); document.body.append(tip); tip.addEventListener("pointerleave", e => e.pointerType === "mouse" && hideTip()); }
  tip.textContent = ""; const h = document.createElement("div"); h.className = "h"; const b = document.createElement("b"); b.textContent = t.g.n; const k = document.createElement("span"); k.textContent = t.g.k === "Condition" ? "Condition" : "Rule"; h.append(b, k);
  const u = document.createElement("ul"); for (const s of t.g.t) { const l = document.createElement("li"), m = /^(Level \d+:) (.*)/.exec(s); if (m) { const q = document.createElement("b"); q.textContent = m[1] + " "; l.append(q, m[2]); } else l.textContent = s; u.append(l); }
  const a = document.createElement("a"); a.href = "#RuleDetail-" + t.g.r; a.textContent = "Read the full rule"; a.onclick = () => setTimeout(hideTip, 0); tip.append(h, u, a); tip.hidden = false; tip.scrollTop = 0;
  const w = tip.offsetWidth, ht = tip.offsetHeight; tip.style.left = Math.max(10, Math.min(t.b.left - 14, innerWidth - w - 10)) + "px"; tip.style.top = (t.b.bottom + ht + 14 > innerHeight && t.b.top - ht - 6 > 0 ? t.b.top - ht - 6 : Math.max(10, Math.min(t.b.bottom + 6, innerHeight - ht - 10))) + "px";
}
let mv = 0; document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || mv) return; mv = requestAnimationFrame(() => {
    mv = 0; if (tip && !tip.hidden && tip.contains(e.target)) { clearTimeout(tipT); return; } const t = e.buttons ? null : termAt(e.clientX, e.clientY, e.target); clearTimeout(tipT);
    if (t) { if (tipOf !== t.key) tipT = setTimeout(() => showTip(t), 140); } else if (tipOf) tipT = setTimeout(hideTip, 260);
  });
}, { passive: true });
document.addEventListener("click", e => { if (tip && tip.contains(e.target)) return; const t = termAt(e.clientX, e.clientY, e.target); if (t && !String(getSelection())) { tipOf = null; showTip(t); } else hideTip(); });
document.addEventListener("keydown", e => e.key === "Escape" && hideTip()); addEventListener("scroll", () => tipOf && hideTip(), { passive: true });

/* ---------- quick facts read from the entry's own words ---------- */
const ABIL = "Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma", DMG = "acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder";
function facts(text) {
  const out = [], add = (k, t) => { if (!out.some(o => o[1] === t)) out.push([k, t]); }, S = text.replace(/\((?:for example|e\.g\.)[^)]*\)/gi, "").replace(/\s+/g, " ").split(/(?<=[.!?:;])\s+/);
  for (const s of S) {
    for (const m of s.matchAll(/\b(?:as|using|use|spend|take|expend) (?:an?|your|one) (bonus action|reaction|action)\b(?! (?:die|dice|surge|on its|on their))/gi)) { const b = s.slice(0, m.index); if (/\byou\b/i.test(b.slice(-90)) || /^as/i.test(m[0]) && /\byou\b/i.test(s.slice(m.index, m.index + 170))) if (!/\b(?:creature|target|ally|allies|it|they|enemy|enemies|opponent|attacker)\b[^,.;]{0,22}$/i.test(b)) add("act", m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()); }
    for (const m of s.matchAll(new RegExp(`(\\byou (?:can |must |may )?)?\\b(?:makes?|succeeds? on|attempts?|fails?) (?:an?|the|their|its) (?:DC (\\d+) )?(${ABIL})(?: or (${ABIL}))? sav(?:ing throw|e)`, "gi"))) if (!m[1] && !/\b(?:when|whenever|if|each time|you can|you may)\b[^,.]*$/i.test(s.slice(0, m.index))) add("save", `${m[2] ? "DC " + m[2] + " " : ""}${m[3]}${m[4] ? " or " + m[4] : ""} save`);
    for (const m of s.matchAll(new RegExp(`(\\d+d\\d+(?: ?\\+ ?\\d+)?) (${DMG}) damage`, "gi"))) if (out.filter(o => o[0] === "dmg").length < 2) add("dmg", `${m[1]} ${m[2].toLowerCase()}`);
    const r = /\b(short or long|short|long) rest/i.exec(s); if (r && /\b(?:regain|again|can['’]t|cannot|once|recover|per|between|expended|uses?)\b/i.test(s) && /\b(?:until|after|when(?:ever)?|per|between|each|every|at the end of|at the start of|finish(?:ing)?)\b/i.test(s) && !/hit points|hit dice|fatigue|strife/i.test(s)) add("rest", "Recharges on a " + (/short/i.test(r[1]) ? "short rest" : "long rest"));
    const x = /\b(?:spend|expend|spending|costs?) (\d+|one|two|three) (?:points? of )?exertion/i.exec(s); if (x) add("cost", `${{ one: 1, two: 2, three: 3 }[x[1].toLowerCase()] || x[1]} exertion`);
    if (/\brequires? (?:your )?concentration|\bwhile you concentrate\b|\bas if concentrating\b/i.test(s)) add("con", "Concentration");
  }
  const o = ["act", "cost", "save", "dmg", "con", "rest"], n = out.filter(x => x[0] === "rest"); const l = out.filter(x => x[0] !== "rest" || x === n[n.findIndex(q => /short/.test(q[1]))] || n.length === 1);
  return l.sort((a, b) => o.indexOf(a[0]) - o.indexOf(b[0])).slice(0, 6);
}
const read = new WeakMap(), FACTPAGE = /^(Class|Subclass|Feat|MagicItem|Heritage|Culture|Background|Destiny|Tradition|Power)Detail$/;
function chips(p) {
  for (const u of $(".st-facts")) if (!u.nextElementSibling || !u.nextElementSibling.hasAttribute("data-stf")) u.remove();
  if (!FACTPAGE.test(p)) return;
  let lead = /^(Feat|MagicItem|Power)/.test(p);
  for (const e of $("main .prose")) {
    if (e.closest("[data-stopt]") || editing(e) || e.parentElement.closest(".prose")) continue;
    const q = e.previousElementSibling, pr = q && q.matches(".st-facts") ? q.previousElementSibling : q, first = lead; lead = false;
    if (read.get(e) === e.innerHTML.length) continue; read.set(e, e.innerHTML.length); set(e, "data-stf", ""); if (q && q !== pr) q.remove();
    if (!first && !(pr && /^H[3-5]$/.test(pr.tagName)) || e.textContent.length > 3000) continue;
    const l = facts(e.innerHTML.replace(/<\/?(?:p|li|ul|div|br|h\d|tr|td)[^>]*>/g, ". ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")); if (!l.length) continue;
    const u = document.createElement("ul"); u.className = "st-facts"; u.setAttribute("aria-label", "Quick facts"); for (const [k, t] of l) { const i = document.createElement("li"); i.dataset.k = k; i.textContent = t; u.append(i); } e.before(u);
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
  if (!H.hasAttribute("data-edit")) { chips(p); colours(); toc(); glossary(); } else if (bar) toc();
}
let t = 0, last = 0;
const soon = () => { if (t) return; t = setTimeout(() => { t = 0; last = Date.now(); try { run(); } catch (e) { console.error("look", e); } }, Date.now() - last > 400 ? 30 : 250); };
new MutationObserver(ms => { if (ms.some(m => !(m.target.closest && m.target.closest("#st-toc,#st-tip")) && m.target !== document.body)) soon(); }).observe(document, { subtree: true, childList: true });
addEventListener("popstate", soon); soon();
})();
