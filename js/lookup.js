/* Quick lookup: press / (or the search button), type a word, read the short answer, open the full page.
   Also turns the names in "Prerequisites" lines into links that explain themselves. Uses d/lookup.json
   (tools/lookup.py) and d/glossary.json (tools/glossary.py). Nothing here is saved. */
(() => {
const SHOW = { PsionicPower: "Power" }, LABEL = { PsionicPower: "Psionic power", MartialKnack: "Knack", MagicItem: "Magic item", MundaneEquipment: "Equipment", ExplorationChallenge: "Exploration challenge" };
const el = (t, p, ...k) => { const e = document.createElement(t); for (const n in p) n in e && n !== "list" ? e[n] = p[n] : e.setAttribute(n, p[n]); e.append(...k.filter(x => x != null)); return e; };
const low = s => s.toLowerCase().replace(/[’‘]/g, "'"), strip = h => { const t = document.createElement("template"); t.innerHTML = String(h || "").replace(/<(?=\/?(?:p|br|li|div|h\d)\b)/g, " <"); return t.content.textContent.replace(/\s+/g, " ").trim(); };
let got = null, all = [];
const load = () => got || (got = Promise.all([fetch("d/lookup.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), fetch(window.stRules && stRules() === "next" ? "d/next-glossary.json" : "d/glossary.json").then(r => r.ok ? r.json() : []).catch(() => [])]).then(async ([x, g]) => {
  const E = x.e.map(([n, k, id, l, s, h]) => ({ n, q: low(n), E: x.k[k], id, l, s, h })), have = new Set(E.filter(e => !e.h).map(e => e.id));
  const T = g.map(t => ({ n: t.n, q: low(t.n), E: "Term", id: t.r, l: t.k === "Condition" || t.k === "Skill" ? t.k : "Rules word", t: t.t, s: t.t.join(" "), h: t.n }));
  if (window.__stNewer) await Promise.all(x.k.map(k => window.__stNewer(k).then(a => a.forEach(r => { const o = have.has(r.id) && E.find(e => e.id === r.id && !e.h), s = strip(k === "Spell" || k === "Feat" || !r.summary ? r.description || r.feature : r.summary).slice(0, 260); if (o) { o.n = r.name; o.q = low(r.name || ""); o.s = s; } else E.push({ n: r.name, q: low(r.name || ""), E: k, id: r.id, l: (LABEL[k] || k) + (r.friends_only ? ", friends only" : ""), s }); })).catch(() => {})));
  const terms = new Set(T.map(t => t.q)), gone = window.stNext ? await stNext.hidden() : new Set(); all = [...T, ...E.filter(e => !(e.h && terms.has(e.q)) && !gone.has(e.id))]; return all;
}).catch(e => { got = null; throw e; }));
addEventListener("__st_remount", () => { got = null; all = []; names = null; });   // someone signed in or out
const href = e => "#" + (e.E === "Term" ? "Rule" : SHOW[e.E] || e.E) + "Detail-" + e.id;
const jump = e => { window.__stJump = e.h ? { h: e.h, id: e.id, at: Date.now() } : null; };

function search(q) {
  q = low(q.trim()); if (!q) return []; const w = q.split(/\s+/), R = [];
  for (const e of all) {
    let s = e.q === q ? 100 : e.q.startsWith(q) ? 80 - Math.min(20, e.q.length - q.length) : e.q.includes(" " + q) ? 50 : w.length > 1 && w.every(x => e.q.includes(x)) ? 40 : q.length > 2 && e.q.includes(q) ? 25 : 0;
    if (!s && q.length > 3 && e.E === "Term" && low(e.s).includes(q)) s = 8;
    if (!s && q.length > 3 && low(e.s).includes(q)) s = 3;
    if (s) R.push([s + (e.E === "Term" ? 9 : e.E === "Rule" ? 4 : e.E === "Class" ? 3 : 0), e]);
  }
  return R.sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n)).slice(0, 40).map(x => x[1]);
}
function open() {
  if (document.querySelector("dialog.st-look")) return;
  let R = [], at = 0;
  const inp = el("input", { type: "text", placeholder: "Type a rule, spell, class, item…", autocomplete: "off", spellcheck: false, role: "combobox", "aria-expanded": "true", "aria-controls": "st-lkl", "aria-label": "Look something up" }), ul = el("div", { id: "st-lkl", role: "listbox", "aria-label": "Results" }), say = el("p", { className: "n", role: "status" });
  const d = el("dialog", { className: "st-look", "aria-label": "Quick lookup" }, el("div", { className: "h" }, inp, el("button", { type: "button", className: "x", textContent: "Close", onclick: () => d.close() })), say, ul);
  const mark = (scroll) => { [...ul.children].forEach((c, i) => { c.setAttribute("aria-selected", i === at); if (i === at) { inp.setAttribute("aria-activedescendant", c.id); if (scroll) c.scrollIntoView({ block: "nearest" }); } }); };
  const draw = () => {
    R = search(inp.value); at = 0; ul.replaceChildren(...R.map((e, i) => { const a = el("a", { id: "st-lk" + i, href: href(e), role: "option", tabIndex: -1 }, el("span", { className: "t" }, el("b", { textContent: e.n }), el("i", { textContent: e.l })), e.s ? el("span", { className: "s", textContent: e.s }) : null, el("span", { className: "go", textContent: e.E === "Term" || e.E === "Rule" ? "Read the full rule" : "Open the full page" })); a.addEventListener("click", () => { jump(e); d.close(); }); a.addEventListener("pointermove", () => { if (at !== i) { at = i; mark(); } }); return a; }));
    say.textContent = !inp.value.trim() ? "Short answers appear as you type. Try “prone”, “fireball” or “long rest”." : R.length ? "" : "Nothing found. Check the spelling, or try one word."; mark();
  };
  inp.addEventListener("input", draw);
  inp.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (R.length) { at = (at + (e.key === "ArrowDown" ? 1 : R.length - 1)) % R.length; mark(true); } } else if (e.key === "Enter" && ul.children[at]) { e.preventDefault(); ul.children[at].click(); } });
  const back = document.activeElement; d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.addEventListener("close", () => { d.remove(); if (back && back.isConnected) back.focus(); });
  document.body.append(d); d.showModal(); inp.focus(); if (all.length) draw(); else { say.textContent = "Loading…"; load().then(() => d.isConnected && draw()).catch(() => { say.textContent = "The lookup didn't load. Check your connection, then close this and try again."; }); }
}
window.stLookup = open;
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("header button"); if (b && b.querySelector(".lucide-search")) { e.preventDefault(); e.stopPropagation(); open(); } }, true);
document.addEventListener("keydown", e => {
  const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey, k = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k"; if (!slash && !k) return;
  if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable=true],.ql-editor") || document.querySelector("dialog[open],[role=dialog]") || document.documentElement.hasAttribute("data-edit")) return; e.preventDefault(); open();
});

/* ---------- names in prerequisites ---------- */
const PICK = ["Class", "Feat", "Heritage", "Culture", "Background", "Subclass", "Tradition", "Destiny", "Spell", "PsionicPower", "MartialKnack", "MagicItem"], HINT = { feat: "Feat", feats: "Feat", spell: "Spell", heritage: "Heritage", culture: "Culture", background: "Background", archetype: "Subclass", tradition: "Tradition", destiny: "Destiny", class: "Class", level: "Class", levels: "Class", knack: "MartialKnack" };
let names = null;
function index() { if (names) return names; names = new Map(); for (const e of all) if (!e.h && PICK.includes(e.E)) { if (!names.has(e.q)) names.set(e.q, []); names.get(e.q).push(e); } return names; }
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
