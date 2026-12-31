/* Breaks long text into short paragraphs and bullet points while it is shown. Every word stays, in the same
   order; nothing here is saved. js/theme.js calls easyRead(box) on each piece of entry text, never on editors. */
(() => {
const LONG = 45, BLOCKY = "p,ul,ol,table,h1,h2,h3,h4,h5,h6,div,blockquote,br,img,hr";
const ABBR = /(?:\b(?:vs|etc|ft|lb|lbs|oz|Mr|Mrs|Ms|Dr|St|No|pg|e\.g|i\.e|approx)|\b[A-Z])\.$/;
const n = s => (s.match(/\S+/g) || []).length;
/* what happens on a success or a failure, the limit on use, what grows with level */
const OUT = /^(?:On (?:a|an) (?:successful|failed|success|failure|critical|hit|miss|natural|\d)|On each|If (?:it|they|he|she|you|the [\w' -]{2,30}|a [\w' -]{2,30}) (?:fails?|succeeds?)\b|If the [\w'’ ]{0,30}?(?:save|saving throw|check|attack)[\w ]{0,8}(?:fails|succeeds|hits|misses|successful)|(?:A|An|Any|Each) [\w' -]{2,30}?(?:that|who|which) (?:fails|succeeds)|With a (?:success|fail)|Success:|Failure:)/i;
const END = /^(?:Once (?:you(?:['’]ve| have)?|this|it)(?: \w+)? (?:use|used|do|done)|You (?:can|may) (?:only )?use (?:this|it) |You can['’]?t use (?:this|it) again|You (?:regain (?!(?:a number of )?hit points)|must finish)|This (?:effect|spell|feature) (?:ends|lasts)|The (?:effect|spell) ends|After (?:you use|using) this|When you use this (?:feature|ability|trait) again)/i;
const GROW = /^(?:At Higher Levels|(?:At|Starting at|Beginning at|When you reach|Upon reaching|Once you reach) (?:\d+(?:st|nd|rd|th)|level)|(?:This|The|Your) [\w' ]{2,30} (?:increases?|improves?) (?:to|by|when|at)|When you cast this spell (?:using|with|at) )/i;
/* game rules get bullet points, story text gets short paragraphs */
const RULE = /\b(?:DC|saving throw|damage|hit points|action|reaction|feet|advantage|proficien\w+|spell slot|you can|you may|you gain|can['’]?t|must|until|rounds?|check|bonus|AC)\b/i;
/* a sentence that leans on the one before it stays with it */
const LEAN = /^(?:This|These|That|Those|It|Its|They|Their|He|She|However|For (?:example|instance)|But|And|Or|So|Such|Likewise|Similarly|Then|Doing so|In this case|In addition to this)\b/;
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
  const rules = S.filter(s => RULE.test(s.x)).length, list = n(t) >= LONG && S.length > 3 && rules > 2 && rules / S.length > .6; let hit = false;
  S.forEach((s, i) => {
    if (s.o) { shut(); out.push({ t: "p", a: s.o.intro[0], b: s.o.intro[1] }, { t: "ul", items: s.o.items }); return; }
    if (s.k === "end" || s.k === "grow") hit = false; else if (s.k === "out") hit = true;
    if (hit && (g && g.t === "ul" || outs > 1 || S[i + 1] && !S[i + 1].k) || list && i && !s.k) {
      if (!g || g.t !== "ul") { if (!g || !LEAN.test(s.x) || s.k) { shut(); g = { t: "ul", items: [], w: 0 }; } }
      if (g.t === "ul") { const last = g.items[g.items.length - 1]; if (last && !s.k && LEAN.test(s.x) && g.w + s.w < LONG) { last[1] = s.b; g.w += s.w; } else { g.items.push([s.a, s.b]); g.w = s.w; } return; }
    }
    if (g && g.t === "ul") shut();
    if (g && (s.k && s.k !== g.k || g.w + s.w > LONG && g.w > 9)) shut();
    if (g) { g.b = s.b; g.w += s.w; } else g = { t: "p", a: s.a, b: s.b, w: s.w, k: s.k };
  }); shut();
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
function leaf(e) {
  const t = e.textContent; if (t.length < 90 || e.querySelector(BLOCKY)) return; const p = plan(t); if (!p) return;
  const cut = cutter(e), f = document.createDocumentFragment(), li = e.tagName !== "P";
  for (const g of p) {
    if (g.t === "p") { const q = li ? document.createElement("p") : e.cloneNode(false); q.append(cut(g.a, g.b)); q.setAttribute("data-ez", ""); if (g.k && g !== p[0]) bold(q); f.append(q); continue; }
    const u = document.createElement("ul"); u.setAttribute("data-ez", ""); for (const i of g.items) { const l = document.createElement("li"); l.append(cut(...i)); bold(l); u.append(l); } f.append(u);
  }
  if (squash(f.textContent) !== squash(t)) return;
  if (li) e.replaceChildren(f); else e.replaceWith(f);
}
const squash = s => s.replace(/\s+/g, "");
const fixed = new WeakMap();
const own = e => { for (const k in e) if (k.startsWith("__reactProps$")) return e[k]; return null; };
window.easyRead = box => {
  const l = box.innerHTML.length; if (fixed.get(box) === l) return; const mine = own(box);
  if (!mine || mine.dangerouslySetInnerHTML) {   /* text the page builder still manages is left alone */
    for (const e of box.querySelectorAll("p,li")) if (!e.closest("table,[data-ez],h1,h2,h3,h4") && !own(e)) leaf(e);
    if (!box.querySelector(BLOCKY)) leaf(box);
  }
  fixed.set(box, box.innerHTML.length);
};
window.easyPlan = plan;
})();
