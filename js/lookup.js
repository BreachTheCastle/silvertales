/* The search at the top: press / (or the search button), type a word, read the short answer, open the full page.
   It knows every entry, every named part of one (features, knacks, maneuvers, headings…) and all their text. A part opens
   its entry at the right place (reach). Files: d/lookup*.json, made by tools/lookup.py when the site is published.
   Also turns the names in "Prerequisites" lines into links that explain themselves. Uses d/glossary.json (tools/glossary.py) too. Nothing here is saved. */
(() => {
const SHOW = { PsionicPower: "Power" }, LABEL = { PsionicPower: "Psionic power", MartialKnack: "Knack", MagicItem: "Magic item", MundaneEquipment: "Equipment", ExplorationChallenge: "Exploration challenge" };
const el = (t, p, ...k) => { const e = document.createElement(t); for (const n in p) n in e && n !== "list" ? e[n] = p[n] : e.setAttribute(n, p[n]); e.append(...k.filter(x => x != null)); return e; };
const low = s => s.toLowerCase().replace(/[’‘]/g, "'"), strip = h => { const t = document.createElement("template"); t.innerHTML = String(h || "").replace(/<(?=\/?(?:p|br|li|div|h\d|td|tr)\b)/g, " <"); return t.content.textContent.replace(/\s+/g, " ").replace(/\s+([.,;:)])/g, "$1").trim(); };
/* how words are compared: no capitals, accents, apostrophes, hyphens or symbols */
const fold = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f'’‘]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* the same as "parts" in tools/lookup.py, for entries newer than its files */
const SKIP = /(?:^|_)(?:ids?|refs|date|image|position|color|icon|url|by|status|separator|html)$|^(?:is|has|nxt?|extra)_?|image|content_type|source_book|^(?:power|count|scale|sort_order|parent_category|category_order|monster_tab|action_type|entity_type|type_label|cost|weight|front|guardian|ap|points|mana|structured_prerequisites|connected_feats|variant)$/;
const NAME = ["name", "title", "variant_name", "label", "table_name", "feature_name"], FLAT = new Set(["columns", "rows", "entries", "reminders", "equipment_packages", "suggested_equipment", "regions", "linked_entities", "connections", "mementos", "motivations", "damage", "effect", "feature_connections"]);
function parts(r) {
  const out = [], own = [], rest = x => Object.fromEntries(Object.entries(x).filter(([k]) => !NAME.includes(k)));
  const text = (s, box, name, under) => { const p = s.split(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/i); box.push(strip(p[0])); for (let i = 1; i < p.length; i += 2) { const h = strip(p[i]), b = strip(p[i + 1]); if (h.length > 2 && h !== name) out.push([h, under, [b]]); else box.push((h + " " + b).trim()); } };
  const walk = (o, key, box, name, under, flat) => {
    if (typeof o === "string") text(o, box, name, under);
    else if (Array.isArray(o)) for (let x of o) {
      let n = !flat && !FLAT.has(key) && x && typeof x === "object" && !Array.isArray(x) ? NAME.map(k => typeof x[k] === "string" ? strip(x[k]) : "").find(Boolean) : "";
      if (n && (n.match(/\p{L}/gu) || []).length < 2) { box.push(n); n = ""; x = rest(x); }
      if (n) { const me = [n, under, []]; out.push(me); walk(rest(x), "", me[2], n, n, flat); } else walk(x, "", box, name, under, flat || FLAT.has(key));
    } else if (o && typeof o === "object") for (const k in o) if (!SKIP.test(k)) walk(o[k], k, box, name, under, flat || FLAT.has(k));
  };
  const { name, ...q } = r; if (typeof q.feature_name === "string" && strip(q.feature_name)) { out.push([strip(q.feature_name), "", [strip(q.feature_description)]]); delete q.feature_name; delete q.feature_description; }
  walk(q, "", own, "", "", false); const j = b => b.filter(Boolean).join(" "); return [j(own), out.map(([n, u, b]) => [n, u, j(b)])];
}
window.__stParts = parts;

/* the site's own pages can be searched for too */
const PAGES = { Classes: "Classes", SubclassList: "Archetypes", Heritages: "Heritages", Cultures: "Cultures", Backgrounds: "Backgrounds", Destinies: "Destinies", Feats: "Feats", Spells: "Spells", Powers: "Psionic Powers", MartialKnacks: "Martial Knacks", Traditions: "Combat Traditions", Monsters: "Monsters", Summons: "Summons", MagicItems: "Magic Items", MundaneEquipment: "Equipment", ExplorationChallenges: "Exploration Challenges", Rules: "Rules", Characters: "Characters", Campaigns: "Campaigns" };
let got = null, all = [], file = {};
/* all: what can be found by name. An entry has its parts in ps, and a part has its entry in of and its name in h. x is the text, once it's here */
const next = () => window.stRules && stRules() === "next", get = n => fetch(`d/${n}${next() ? "-next" : ""}.json?v=${window.__VER}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const part = (o, n, u, x) => ({ n, q: fold(n), E: o.E, id: o.id, of: o, h: n, u: u || "", l: o.n + (u && u !== o.n ? ", " + u : ""), x, s: x ? x.slice(0, 260) : "" });
const load = () => got || (got = Promise.all([get("lookup"), fetch(next() ? "d/next-glossary.json" : "d/glossary.json").then(r => r.ok ? r.json() : []).catch(() => [])]).then(async ([x, g]) => {
  const gear = window.stNext && next() ? stNext.coins : s => s, E = x.e.map(([n, k, id, l, s]) => ({ n, q: fold(n), E: x.k[k], id, l: x.k[k] === "MundaneEquipment" ? gear(l) : l, s, ps: [] })), P = x.p.map(([i, n, u]) => { const o = part(E[i], n, u); E[i].ps.push(o); return o; });
  const T = g.filter(t => t.r).map(t => ({ n: t.n, q: fold(t.n), E: "Term", id: t.r, l: t.k === "Condition" || t.k === "Skill" ? t.k : "Rules word", t: t.t, s: t.t.join(" "), x: t.t.join(" "), h: t.n })), S = Object.entries(PAGES).map(([p, n]) => ({ n, q: fold(n), E: "Page", id: p, l: "Page", s: "", x: "", h: n }));
  const now = new Map(E.map(e => [e.id, e])), gone = new Set(), more = [];
  if (window.__stNewer) await Promise.all(x.k.map(k => window.__stNewer(k).then(({ rows, gone: out }) => { out.forEach(i => gone.add(i)); rows.forEach(r => {
    if (!r || !r.name) return; const was = now.get(r.id), [own, ps] = parts(r), o = { n: r.name, q: fold(r.name), E: k, id: r.id, l: was ? was.l : LABEL[k] || k, s: strip((k === "Spell" || k === "Feat" || !r.summary) && (r.description || r.feature) || r.summary).slice(0, 260), x: own };
    o.ps = ps.map(([n, u, x]) => part(o, n, u, x)); gone.add(r.id); more.push(o); }); }).catch(e => console.warn("Newest entries not in the search:", e.message))));
  const made = { E, P }; file = { made }; all = [...T, ...S, ...E.filter(e => !gone.has(e.id)), ...more].flatMap(e => e.ps ? [e, ...e.ps] : [e]); all.forEach(e => { if (e.x !== undefined) e.f = " " + fold(e.x); }); return all;
}).catch(e => { got = null; throw e; }));
/* all the text, fetched the first time someone searches. It is made ready in small steps, so typing never stops for it */

const deep = () => { const mine = file; return mine.p || (mine.p = get("lookup-text").then(async t => {
  const { E, P } = mine.made; if (t.e.length !== E.length || t.p.length !== P.length) throw new Error("The site was just updated."); const conv = window.stNext && next() ? stNext.conv : s => s, tidy = window.stNext && next() ? stNext.noAP : s => s; let at = performance.now();
  for (const [L, X] of [[E, t.e], [P, t.p]]) for (let i = 0; i < L.length; i++) { const o = L[i]; o.x = o.E === "MundaneEquipment" ? conv(X[i].replace(/</g, "&lt;")).replace(/&lt;/g, "<") : tidy(X[i]); o.f = " " + fold(o.x); if (o.of && !o.s) o.s = o.x.slice(0, 260); if (performance.now() - at > 12) { await new Promise(r => setTimeout(r)); at = performance.now(); } }
  mine.ready = true;
}).catch(e => { mine.p = null; throw e; })); };
addEventListener("__st_remount", () => { got = null; all = []; names = null; file = {}; });   // someone signed in or out
const href = e => "#" + (e.E === "Page" ? e.id : e.E === "Tool" ? "Tools" : (e.E === "Term" ? "Rule" : SHOW[e.E] || e.E) + "Detail-" + e.id);

/* names first, best match on top, then every entry that has the words anywhere in its text */
const KIND = { Term: 9, Page: 6, Rule: 4, Class: 3 }, has = (s, w) => s.startsWith(w) || s.includes(" " + w);   // whole words or how they begin; the text in f starts with a space
function search(s) {
  const q = fold(s); if (!q) return []; const w = q.split(" "), R = [], seen = new Set(), put = (e, n, hit) => { seen.add(e.of || e); R.push([n + (e.of ? 0 : KIND[e.E] || 0), { e, hit }]); };
  for (const e of all) {
    let n = e.q === q ? 100 : e.q.startsWith(q) ? 80 - Math.min(20, e.q.length - q.length) : has(e.q, q) ? 50 : w.length > 1 && w.every(x => has(e.q, x)) ? 40 : q.length > 2 && e.q.includes(q) ? 25 : 0;
    if (e.of) { if (n) n -= 5; else if (w.length > 1 && w.some(x => has(e.q, x))) { const all3 = e.q + " " + e.of.q + " " + fold(e.u); if (w.every(x => has(all3, x))) n = 36; } }
    if (n) put(e, n);
  }
  if (q.length > 2) for (const e of all) {
    if (e.of || seen.has(e)) continue; const L = [e, ...e.ps || []];
    let b = L.find(x => x.f && has(x.f, q)), n = 14; if (!b) { b = L.find(x => x.f && x.f.includes(q)); n = 10; }
    if (!b && w.length > 1) { b = L.find(x => x.f && w.every(y => has(x.f, y) || has(x.q, y))); n = 7; if (!b && w.every(y => L.some(x => x.f && has(x.f, y) || has(x.q, y)))) { b = L.find(x => x.f && has(x.f, w.reduce((a, c) => c.length > a.length ? c : a))) || e; n = 3; } }
    if (b) put(b, n, true);
  }
  if (!R.length && q.length > 3) for (const e of all) { const n = near(w, e.q.split(" ")); if (n) put(e, 30 - n * 4); }   // a typing mistake, or "goblins" for "goblin"
  /* hundreds of monsters have a Bite: three of a name come first, the others stay, further down */
  const by = {}; R.sort((a, b) => b[0] - a[0] || a[1].e.n.localeCompare(b[1].e.n) || a[1].e.l.localeCompare(b[1].e.l));
  for (const r of R) { const e = r[1].e; if (!e.of) continue; const k = e.E + e.q; by[k] = (by[k] || 0) + 1; if (by[k] > 3) r[0] = Math.min(r[0], 5); }
  return R.map((r, i) => [r, i]).sort(([a, i], [b, j]) => b[0] - a[0] || i - j).map(x => x[0][1]);
}
/* how many letters are wrong, or 0 when it's another word altogether */
function near(w, v) {
  let sum = 0; for (const a of w) { let best = 9; const most = a.length < 4 ? 0 : a.length < 8 ? 1 : 2; for (const b of v) if (Math.abs(a.length - b.length) <= most) best = Math.min(best, dist(a, b)); if (best > most) return 0; sum += best; } return sum || 1;
}
function dist(a, b) {
  let p2, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; } return p[b.length];
}
/* the words around what was found, with it marked */
function bit(e, hit, s) {
  const box = el("span", { className: "s" }), esc = x => x.replace(/./gu, c => (/[\p{L}\p{N}]/u.test(c) ? c : "\\" + c) + "['’‘]?"), w = fold(s).split(" "), x = hit && e.x || e.s; if (!x) return null;
  const m = new RegExp(w.map(esc).join("[^\\p{L}\\p{N}]+"), "iu").exec(x) || [...w].sort((a, b) => b.length - a.length).map(a => new RegExp(esc(a), "iu").exec(x)).find(Boolean);
  if (!hit || !m) { box.textContent = x.slice(0, 300); return box; }
  let a = Math.max(0, m.index - 70); if (a) a = x.indexOf(" ", a) + 1 || a; if (a > m.index) a = m.index; const z = m.index + m[0].length;
  box.append((a ? "…" : "") + x.slice(a, m.index), el("mark", { textContent: m[0] }), x.slice(z, z + 200) + (x.length > z + 200 ? "…" : "")); return box;
}

/* opens the page at the part that was found: its tab, its fold, then scroll there */
let going = 0;
function reach(e) {
  clearInterval(going); window.__stJump = null; if (!e.h || e.E === "Page") return; const want = fold(e.h), bare = s => fold(s).replace(/ (?:\d+ ap|no ap)$/, ""), aim = bare(e.h), until = Date.now() + 9000, done = new Set(); let still = 0, landed = 0, seat = null;
  const stop = () => { clearInterval(going); ["pointerdown", "wheel", "keydown"].forEach(t => removeEventListener(t, stop, true)); };
  const shown = x => x.getClientRects().length && !x.closest("nav,[role=tablist]"), near = e.u && e.u !== e.n ? bare(e.u) : "";
  const press = x => { done.add(x.textContent); if (x.matches("[role=tab]")) x.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 })); x.click(); still = 1; };
  const look = () => {
    const main = document.querySelector("main"); if (Date.now() > until + (landed ? 2500 : 0)) return stop(); if (!main || !location.hash.includes(e.id)) return;
    const L = [...main.querySelectorAll("h1,h2,h3,h4,h5,h6,button,summary,strong,b,dt,th,span,p,div,a")].filter(x => x.textContent.length < e.h.length + 40 && shown(x)), same = L.filter(x => bare(x.textContent) === aim || fold(x.textContent) === want);
    /* when a name is there more than once, the one closest under the heading it belongs to */
    const head = x => x.matches("h1,h2,h3,h4,h5,h6") || x.closest("h2,h3,h4,h5,h6"), from = near ? [...main.querySelectorAll("h1,h2,h3,h4,h5,h6,button,b,strong")].filter(x => shown(x) && bare(x.textContent).startsWith(near)) : [];
    const gap = x => Math.min(...from.filter(f => f.compareDocumentPosition(x) & 4).map(f => Math.abs(x.getBoundingClientRect().top - f.getBoundingClientRect().top)), 1e9);
    const pick = a => { const b = a.filter(head), c = b.length ? b : a.slice(-1); return from.length ? c.reduce((m, x) => gap(x) < gap(m) ? x : m, c[0]) : c[0]; }, h = pick(same) || still > 2 && pick(L.filter(x => (" " + fold(x.textContent) + " ").includes(" " + aim + " ") && !x.matches(".stl-line")));
    /* long pages go on growing for a moment, so it holds on to the place until they're done or the person scrolls */
    if (h) {
      for (let f; f = h.closest("details:not([open])") || h.parentElement.closest("details:not([open])");) f.open = true; landed = landed || Date.now(); const y = h.getBoundingClientRect().top;
      if (y !== seat) { h.scrollIntoView({ behavior: "instant", block: "start" }); seat = h.getBoundingClientRect().top; }
      if (!h.classList.contains("st-here")) { h.classList.add("st-here"); setTimeout(() => h.classList.remove("st-here"), 2600); }
      if (Date.now() - landed > 2500) stop(); return;
    }
    if (landed) return;
    if (++still < 4 || !main.querySelector("h1,h2,h3,[role=tab]")) return;      // the page gets a moment before anything is opened
    /* a rule's sections are in a drawer */
    const box = document.querySelector("[role=dialog]"), S = box ? [...box.querySelectorAll("button")].filter(x => x.textContent.trim() && x.textContent.trim() !== "Close" && !done.has(x.textContent)) : [], sec = S.find(x => [near, aim].includes(bare(x.textContent))) || S[0];
    if (sec) { press(sec); if (bare(sec.textContent) === aim) { stop(); scrollTo(0, 0); } return; } const way = !box && [...main.querySelectorAll("button[aria-haspopup=dialog]")].find(x => x.textContent.trim() === "Open Sections"); if (way) { way.click(); still = 2; return; } if (box) return stop();
    const B = [...main.querySelectorAll("button,summary,[role=button]")].filter(x => !done.has(x.textContent) && x.getClientRects().length), next = near && B.find(x => bare(x.textContent).startsWith(near)) || B.find(x => x.matches("[role=tab]:not([aria-selected=true])")) || B.find(x => x.matches("details:not([open])>summary,button[data-state=closed]:not([aria-haspopup]),button[aria-expanded=false]:not([aria-haspopup])"));
    if (next) press(next);
  };
  going = setInterval(look, 150); setTimeout(() => ["pointerdown", "wheel", "keydown"].forEach(t => addEventListener(t, stop, true)), 300);
}

function open() {
  if (document.querySelector("dialog.st-look[open]")) return;
  let R = [], at = 0, max = 40, wait = 0, drawn = "";
  const inp = el("input", { type: "text", placeholder: "Search everything…", autocomplete: "off", spellcheck: false, role: "combobox", "aria-expanded": "true", "aria-controls": "st-lkl", "aria-label": "Search everything" }), ul = el("div", { id: "st-lkl", role: "listbox", "aria-label": "Results" }), say = el("p", { className: "n", role: "status" });
  const d = el("dialog", { className: "st-look", "aria-label": "Search" }, el("div", { className: "h" }, inp, el("button", { type: "button", className: "x", textContent: "Close", onclick: () => d.close() })), say, ul);
  const mark = (scroll) => { [...ul.children].forEach((c, i) => { c.setAttribute("aria-selected", i === at); if (i === at) { inp.setAttribute("aria-activedescendant", c.id); if (scroll) c.scrollIntoView({ block: "nearest" }); } }); };
  const over = (c, i) => { c.addEventListener("pointermove", () => { if (at !== i) { at = i; mark(); } }); return c; };
  const row = ({ e, hit }, i) => { const a = el("a", { id: "st-lk" + i, href: href(e), role: "option", tabIndex: -1 }, el("span", { className: "t" }, el("b", { textContent: e.n }), el("i", { textContent: e.l })), bit(e, hit, inp.value), el("span", { className: "go", textContent: e.E === "Term" || e.E === "Rule" ? "Read the full rule" : e.of ? "Open it in " + e.of.n : "Open the full page" })); a.addEventListener("click", x => { if (x.ctrlKey || x.metaKey || x.shiftKey) return; d.close(); reach(e); }); return over(a, i); };
  const draw = keep => {
    drawn = inp.value; const q = drawn.trim(), was = keep && R[at]; R = search(q); at = Math.max(0, was && at ? R.findIndex(r => r.e === was.e) : 0); if (at >= max) at = 0; ul.replaceChildren(...R.slice(0, max).map(row));
    if (R.length > max) ul.append(over(el("button", { type: "button", id: "st-lkm", role: "option", tabIndex: -1, textContent: `Show more (${R.length - max} left)`, onclick: () => { at = max; max += 100; draw2(); } }), max));
    const busy = q && !file.ready && !file.bad;
    say.textContent = !q ? "Every rule, class, feature, knack, spell, monster and item, and all their text. Try “prone”, “fireball” or “heat acclimation”." : busy && !R.length ? "Searching all the text…" : file.bad ? "Only names were searched: the full text didn't load. Close this and try again." : R.length ? "" : "Nothing found. Check the spelling, or try one word."; mark();
    if (busy && all.length && fold(q).length > 2) { const mine = file; deep().then(() => d.isConnected && mine === file && draw(true), e => { console.warn("Search text not loaded:", e.message); mine.bad = true; if (d.isConnected) draw(true); }); }
  };
  const draw2 = () => { const k = at; draw(); at = k; mark(true); inp.focus(); };
  inp.addEventListener("input", () => { max = 40; clearTimeout(wait); wait = setTimeout(() => draw(), file.ready ? 90 : 0); });
  inp.addEventListener("keydown", e => { const n = ul.children.length; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (n) { at = (at + (e.key === "ArrowDown" ? 1 : n - 1)) % n; mark(true); } } else if (e.key === "Enter") { e.preventDefault(); clearTimeout(wait); if (drawn !== inp.value) draw(); if (ul.children[at]) ul.children[at].click(); } });
  const back = document.activeElement; d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.addEventListener("close", () => { d.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); });
  document.body.append(d); d.showModal(); inp.focus(); delete file.bad; if (all.length) draw(); else { say.textContent = "Loading…"; load().then(() => d.isConnected && draw()).catch(() => { say.textContent = "The search didn't load. Check your connection, then close this and try again."; }); }
}
window.stLookup = open; window.__stFind = async q => { await load(); await deep(); return q === undefined ? all : search(q); };   // the second one is for tests/search.mjs
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("header button"); if (b && b.querySelector(".lucide-search")) { e.preventDefault(); e.stopPropagation(); open(); } }, true);
document.addEventListener("keydown", e => {
  const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey, k = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k"; if (!slash && !k) return;
  if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable=true],.ql-editor") || document.querySelector("dialog[open],[role=dialog]") || document.documentElement.hasAttribute("data-edit")) return; e.preventDefault(); open();
});

/* ---------- names in prerequisites ---------- */
const PICK = ["Class", "Feat", "Heritage", "Culture", "Background", "Subclass", "Tradition", "Destiny", "Spell", "PsionicPower", "MartialKnack", "MagicItem"], HINT = { feat: "Feat", feats: "Feat", spell: "Spell", heritage: "Heritage", culture: "Culture", background: "Background", archetype: "Subclass", tradition: "Tradition", destiny: "Destiny", class: "Class", level: "Class", levels: "Class", knack: "MartialKnack" };
let names = null;
function index() { if (names) return names; names = new Map(); for (const e of all) if (!e.h && PICK.includes(e.E)) { if (!names.has(low(e.n))) names.set(low(e.n), []); names.get(low(e.n)).push(e); } return names; }
function link(box) {
  const s = box.textContent, N = index(), W = [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu)].map(m => ({ a: m.index, b: m.index + m[0].length, w: m[0] })), out = [];
  for (let i = 0; i < W.length; i++) for (let j = Math.min(W.length, i + 9) - 1; j >= i; j--) {
    const x = s.slice(W[i].a, W[j].b); if (/[,;]/.test(x) && j - i < 3) continue; let c = N.get(low(x)) || (j === i || !/s$/.test(x) ? null : N.get(low(x).replace(/s$/, ""))) || (j === i && /s$/.test(x) ? N.get(low(x).replace(/s$/, "")) : null); if (!c) continue;
    const hint = HINT[(W[j + 1] || {}).w?.toLowerCase()], want = hint && c.find(e => e.E === hint);
    if (!want && !/^\p{Lu}/u.test(x)) continue;                         // everyday words only count next to "feat", "level" and so on
    if (j === i && !want && !c.some(e => /Class|Heritage|Culture|Background|Feat/.test(e.E))) continue;
    out.push({ a: W[i].a, b: W[j].b, e: want || PICK.map(k => c.find(e => e.E === k)).find(Boolean) }); i = j; break;
  }
  if (!out.length) return; const f = document.createDocumentFragment(); let p = 0;
  for (const o of out) { f.append(s.slice(p, o.a)); const a = el("a", { className: "st-ref", href: href(o.e), textContent: s.slice(o.a, o.b) }); a.stRef = o.e; f.append(a); p = o.b; }
  f.append(s.slice(p)); box.replaceChildren(f);
}
window.stLinks = () => {
  const b = [...document.querySelectorAll("main [data-needs]")].filter(x => x.dataset.done !== x.textContent && !x.closest("[contenteditable=true]")); if (!b.length) return;
  load().then(() => b.forEach(x => { if (!x.isConnected || x.dataset.done === x.textContent) return; x.dataset.done = x.textContent; if (!x.querySelector("a")) link(x); })).catch(() => {});
};
window.stRefTip = a => { const e = a.stRef; return e && { n: e.n, k: e.l, t: [e.s || "Open it to read more."], href: href(e), go: "Open the full page" }; };
})();
