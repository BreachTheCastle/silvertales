/* Breaks long text into short paragraphs while it is shown. One bullet is one thing: a point is never cut into paragraphs, every point
   keeps its own bullet, and a list of one is shown as a paragraph. Only the results of one roll and choices go in a list under the point
   they belong to. Every word stays, in the same order; nothing here is saved. js/theme.js calls easyRead(box) on each piece of entry text, never on editors. */
(() => {
const LONG = 45, BLOCKY = "p,ul,ol,table,h1,h2,h3,h4,h5,h6,div,blockquote,br,img,hr";
const ABBR = /(?:\b(?:vs|etc|ft|lb|lbs|oz|Mr|Mrs|Ms|Dr|St|No|pg|e\.g|i\.e|approx)|\b[A-Z])\.$/;
const n = s => (s.match(/\S+/g) || []).length;
/* what happens on a success or a failure, the limit on use, what grows with level */
const OUT = /^(?:On (?:a|an) (?:successful|failed|success|failure|critical|hit|miss|natural|\d)|If (?:it|they|he|she|you|the [\w' -]{2,30}|a [\w' -]{2,30}) (?:fails?|succeeds?)\b|If the [\w'’ ]{0,30}?(?:save|saving throw|check|attack)[\w ]{0,8}(?:fails|succeeds|hits|misses|successful)|(?:A|An|Any|Each) [\w' -]{2,30}?(?:that|who|which) (?:fails|succeeds)|With a (?:success|fail)|Success:|Failure:)/i;
const END = /^(?:Once (?:you(?:['’]ve| have)?|this|it)(?: \w+)? (?:use|used|do|done)|You (?:can|may) (?:only )?use (?:this|it) |You can['’]?t use (?:this|it) again|You (?:regain (?!(?:a number of )?hit points)|must finish)|This (?:effect|spell|feature) (?:ends|lasts)|The (?:effect|spell) ends|After (?:you use|using) this|When you use this (?:feature|ability|trait) again)/i;
const GROW = /^(?:At Higher Levels|(?:At|Starting at|Beginning at|When you reach|Upon reaching|Once you reach) (?:\d+(?:st|nd|rd|th)|level)|(?:This|The|Your) [\w' ]{2,30} (?:increases?|improves?) (?:to|by|when|at)|When you cast this spell (?:using|with|at) )/i;
/* a sentence that leans on the one before it stays with it */
const LEAN = /^(?:This|These|That|Those|It|Its|They|Their|He|She|However|For (?:example|instance)|But|And|Or|So|Such|Likewise|Similarly|Then|Doing so|In this case|In addition to this)\b/;
/* a new roll starts a new set of results */
const AGAIN = /\bmakes? (?:a|an|another) [^.]{0,60}?(?:check|saving throw|save|attack)\b/i;
const kind = s => OUT.test(s) ? "out" : END.test(s) ? "end" : GROW.test(s) ? "grow" : "";

function sentences(t) {
  const cut = []; let deep = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; if (c === "(" || c === "[") deep++; else if (c === ")" || c === "]") deep = Math.max(0, deep - 1);
    if (deep || !/[.!?]/.test(c)) continue; let j = i + 1; while (/["”'’)\]]/.test(t[j] || "")) j++;
    const m = /^\s+(?=["“‘(]?[A-Z0-9])/.exec(t.slice(j, j + 12)); if (!m || c === "." && ABBR.test(t.slice(Math.max(0, i - 8), i + 1))) continue;
    cut.push(j + m[0].length); i = j;
  }
  return [0, ...cut, t.length].slice(0, -1).map((a, i, l) => ({ a, b: i + 1 < l.length ? l[i + 1] : t.length })).filter(s => t.slice(s.a, s.b).trim());
}
/* "choose one: a; b; or c" becomes a list */
function options(t, s) {
  const x = t.slice(s.a, s.b), c = x.indexOf(":"); if (c < 8) return null; const body = x.slice(c + 1); if (/[()]/.test(body) && /\([^)]*;/.test(body)) return null;
  const p = []; let from = c + 1; for (const m of body.matchAll(/;\s*/g)) { p.push([s.a + from, s.a + c + 1 + m.index + m[0].length]); from = c + 1 + m.index + m[0].length; } p.push([s.a + from, s.b]);
  return p.length > 2 && p.every(q => n(t.slice(...q)) > 1) ? { intro: [s.a, s.a + c + 1], items: p } : null;
}
function plan(t) {
  const S = sentences(t).map(s => ({ ...s, x: t.slice(s.a, s.b).trim() })); const out = []; let g = null;
  /* a short bold lead-in such as "Ice Armor." stays with the sentence after it */
  for (let i = 0; i + 1 < S.length; i++) if (n(S[i].x) <= 5) { S[i + 1] = { a: S[i].a, b: S[i + 1].b, x: S[i].x + " " + S[i + 1].x, k: kind(S[i + 1].x) }; S.splice(i--, 1); }
  S.forEach(s => { s.k = s.k || kind(s.x); s.w = n(s.x); s.o = options(t, s); });
  const outs = S.filter(s => s.k === "out").length; if (n(t) < LONG && outs < 2 && !S.some(s => s.o)) return null;
  const shut = () => { if (g) out.push(g); g = null; };
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (s.o) { shut(); out.push({ t: "p", a: s.o.intro[0], b: s.o.intro[1] }, { t: "ul", items: s.o.items }); continue; }
    if (s.k === "out") {   /* each result of one roll is a point; what follows from a result stays inside its point */
      const items = [[s.a, s.b]]; let j = i + 1;
      for (; j < S.length; j++) {
        const q = S[j], last = items[items.length - 1]; if (q.o) break; if (q.k === "out") { items.push([q.a, q.b]); continue; }
        if (q.k || AGAIN.test(q.x)) break; let n = j; while (n < S.length && n < j + 3 && !S[n].k && !S[n].o && !AGAIN.test(S[n].x)) n++;
        if (LEAN.test(q.x) || n < S.length && S[n].k === "out") last[1] = q.b; else break;
      }
      if (items.length > 1) { shut(); out.push({ t: "ul", items }); i = j - 1; continue; }
    }
    /* everything else stays as sentences, and one that leans on the last never starts a paragraph */
    if (g && (s.k && s.k !== g.k && s.k !== "out" || g.w + s.w > (LEAN.test(s.x) ? 2 * LONG : LONG) && g.w > 9)) shut();
    if (g) { g.b = s.b; g.w += s.w; } else g = { t: "p", a: s.a, b: s.b, w: s.w, k: s.k };
  } shut();
  /* a list needs two points */
  for (let i = 0; i < out.length; i++) if (out[i].t === "ul" && out[i].items.length < 2) { const [a, b] = out[i].items[0], x = t.slice(a, b).trim(); out[i] = { t: "p", a, b, w: n(x), k: kind(x) }; }
  /* no tiny leftovers */
  for (let i = 1; i < out.length; i++) { const p = out[i - 1], q = out[i]; if (p.t === "p" && q.t === "p" && !q.k && q.w < 9 && p.w) { p.b = q.b; p.w += q.w; out.splice(i--, 1); } }
  return out.length > 1 ? out : null;
}
function cutter(e) {
  const T = []; let p = 0; const w = document.createTreeWalker(e, 4); for (let x; (x = w.nextNode());) { T.push([x, p]); p += x.data.length; }
  const at = (o, end) => { for (const [x, s] of T) if (end ? o <= s + x.data.length : o < s + x.data.length) return [x, o - s]; const l = T[T.length - 1]; return [l[0], l[0].data.length]; };
  return (a, b) => { const r = new Range(); r.setStart(...at(a)); r.setEnd(...at(b, true)); return tidy(wrap(r, e)); };
}
/* cloning keeps bold, italics and links; a piece that starts inside one keeps that too */
function wrap(r, e) { let f = r.cloneContents(), c = r.commonAncestorContainer; if (c.nodeType === 3) c = c.parentNode; while (c !== e) { const k = c.cloneNode(false); k.append(f); f = document.createDocumentFragment(); f.append(k); c = c.parentNode; } return f; }
function tidy(f) { for (const x of f.querySelectorAll("*")) if (!x.textContent && !x.matches("img,br,hr")) x.remove(); return f; }
const LEAD = /^(?:["“]?(?:On|If|A|An|Any|Each|With|At|Once|Starting|Beginning|When|Upon)\b[^,.:;]{3,60}[,:]|(?:A|An|Any|Each) [\w'’ -]{2,30}?(?:that|who|which) (?:fails|succeeds)(?: (?:on )?(?:this|the|its|their|a) (?:saving throw|save|check))?|(?:Success|Failure|At Higher Levels)[.:])/;
function bold(e) {
  const x = e.firstChild; if (!x || x.nodeType !== 3) return; const m = LEAD.exec(x.data.trimStart()); if (!m) return; const s = x.data.length - x.data.trimStart().length;
  const b = document.createElement("b"); b.className = "ez-k"; const rest = x.splitText(s + m[0].length); b.textContent = x.data; x.replaceWith(b); e.insertBefore(rest, b.nextSibling);
}
/* inside a point only its lists are set apart: the sentences before and after one stay together */
function points(p) {
  if (!p.some(g => g.t === "ul")) return null; const o = [];
  for (const g of p) { const l = o[o.length - 1]; if (g.t === "p" && l && l.t === "p") l.b = g.b; else o.push(g.t === "p" ? { ...g, k: "" } : g); }
  return o;
}
/* what a Condition does, written out in italics after the effect that gives it: a small line of its own, so it doesn't read as the next sentence */
const NOTE = /^\s*(?:Blinded|Charmed|Confused|Deafened|Doomed|Enraged|Frightened|Grappled|Invisible|Paralyzed|Petrified|Poisoned|Prone|Rattled|Restrained|Slowed|Stunned|Unconscious): /;
function notes(box) { for (const m of box.querySelectorAll("p>em,li>em")) if (!m.className && !m.closest("table") && NOTE.test(m.textContent)) m.className = "ez-note"; }
function leaf(e) {
  const t = e.lastElementChild; if (!t || t.className !== "ez-note" || t.nextSibling && t.nextSibling.data.trim()) return cut(e);
  /* set aside while the sentences before it are sorted */
  const li = e.tagName === "LI", next = e.nextSibling, home = e.parentNode; t.remove(); cut(e); if (li || e.isConnected) { e.append(t); return; }
  const p = document.createElement("p"); p.setAttribute("data-ez", ""); p.append(t); home.insertBefore(p, next);
}
function cut(e) {
  const t = e.textContent; if (t.length < 90 || e.querySelector(BLOCKY)) return; let p = plan(t); if (!p) return; if (e.tagName === "LI" && !(p = points(p))) return;
  const piece = cutter(e), f = document.createDocumentFragment(), li = e.tagName !== "P";
  for (const g of p) {
    if (g.t === "p") { const q = li ? document.createElement("p") : e.cloneNode(false); q.append(piece(g.a, g.b)); q.setAttribute("data-ez", ""); if (g.k && g !== p[0]) bold(q); f.append(q); continue; }
    const u = document.createElement("ul"); u.setAttribute("data-ez", ""); for (const i of g.items) { const l = document.createElement("li"); l.append(piece(...i)); bold(l); u.append(l); } f.append(u);
  }
  if (squash(f.textContent) !== squash(t)) return;
  if (li) e.replaceChildren(f); else e.replaceWith(f);
}
/* lists as written: a point that only continues the one before it goes inside it */
const label = l => { const x = [...l.childNodes].find(y => y.nodeType !== 3 || y.data.trim()); if (x && x.nodeName === "P") return label(x); return x && /^(?:B|STRONG)$/.test(x.nodeName) && (/[:.?!,]\s*$/.test(x.textContent) || /^\s*[:.]/.test(x.nextSibling ? x.nextSibling.textContent : "")) ? x.textContent.replace(/[^\w ]/g, "").trim() : ""; };
const TAIL = /^(?:Limit|Uses?|Growth|Edge case|Duration|Lasts|Later|Ends?|Recharge|Concentration|Recovery|Higher levels?|At higher levels?|In play)$/i;
function nest(u, under) {
  const L = [...u.children]; if (L.length < 2 || u.hasAttribute("data-ez") || u.className || L.some(l => l.tagName !== "LI" || l.className || own(l))) return;
  const before = u.previousElementSibling, led = under !== undefined ? under : !!before && /:\s*$/.test(before.textContent), tx = l => l.textContent.trim();
  for (let i = 0; i < L.length; i++) {
    const l = L[i], mine = label(l), ask = /:$/.test(tx(l)) && tx(l).length > 15, kids = [];
    if (l.querySelector("ul,ol")) continue;
    if (ask) { const named = L[i + 1] && !!label(L[i + 1]); for (let j = i + 1; j < L.length && !!label(L[j]) === named && !TAIL.test(label(L[j])); j++) kids.push(L[j]); }
    else if (!led && /[.!?]$/.test(tx(l))) for (let j = i + 1; j < L.length && !label(L[j]) && LEAN.test(tx(L[j])) && !L[j].querySelector(BLOCKY); j++) { l.append(" ", ...L[j].childNodes); L[j].remove(); i = j; }
    if (!kids.length) continue; i += kids.length;
    const v = document.createElement("ul"); v.append(...kids); nest(v, ask); v.setAttribute("data-ez", ""); l.append(v);
  }
}
/* a single point between paragraphs looked like a list that had lost the rest */
function alone(u) {
  const l = u.children[0]; if (u.children.length !== 1 || l.tagName !== "LI" || u.className || l.className || own(l) || u.closest("li") || l.querySelector(BLOCKY)) return;
  const p = document.createElement("p"); p.append(...l.childNodes); u.replaceWith(p);
}
/* names at the start of every point ("Terror. People fear death.") are bold, as they are everywhere else */
const PLAIN = /^([A-Z][^.!?:;,()]{2,40}\.)\s+\S/, SAYS = /\b(?:is|are|has|have|can|can't|must|you|your|it|they|this|these|there|choose|roll|know|gain|takes?|makes?)\b/i;
function names(u) {
  const L = [...u.children]; if (L.length < 3 || u.className || !L.every(l => { const x = l.firstChild && l.firstChild.nodeName === "P" ? l.firstChild.firstChild : l.firstChild, m = x && x.nodeType === 3 && PLAIN.exec(x.data.trimStart()); return m && n(m[1]) < 7 && !SAYS.test(m[1]); })) return;
  for (const l of L) { const x = l.firstChild.nodeName === "P" ? l.firstChild.firstChild : l.firstChild, rest = x.splitText(x.data.length - x.data.trimStart().length + PLAIN.exec(x.data.trimStart())[1].length), b = document.createElement("strong"); b.textContent = x.data.trim(); x.replaceWith(b); b.after(rest); }
}
/* in a list with long points, each name stands on a line of its own above its text */
function tall(u) {
  const L = [...u.children], long = l => { const c = l.cloneNode(true); c.querySelectorAll("ul,ol,table,.ez-note").forEach(x => x.remove()); return n(c.textContent) > 60; };
  if (L.length < 2 || !L.some(l => label(l) && long(l))) return; for (const l of L) if (label(l)) l.setAttribute("data-tall", "");
}
const squash = s => s.replace(/\s+/g, "");
const fixed = new WeakMap();
const own = e => { for (const k in e) if (k.startsWith("__reactProps$")) return e[k]; return null; };
window.easyRead = box => {
  const l = box.innerHTML.length; if (fixed.get(box) === l) return; const mine = own(box);
  if (!mine || mine.dangerouslySetInnerHTML) {   /* text the page builder still manages is left alone */
    for (const u of box.querySelectorAll("ol")) if (!u.closest("table") && !own(u)) names(u);
    for (const u of box.querySelectorAll("ul")) if (!u.closest("table,[data-ez]") && !own(u)) { names(u); nest(u); alone(u); }
    notes(box);
    for (const e of box.querySelectorAll("p,li")) if (!e.closest("table,[data-ez],h1,h2,h3,h4") && !own(e)) leaf(e);
    if (!box.querySelector(BLOCKY)) leaf(box);
    for (const u of box.querySelectorAll("ul")) if (!u.closest("table,[data-ez]") && !own(u)) tall(u);
  }
  fixed.set(box, box.innerHTML.length);
};
window.easyPlan = plan;
})();
