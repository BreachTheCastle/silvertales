/* Small pieces the sheet and the builder share: icons, panels, fields, text, dice. How they look is in hero.css. */
import { r as React, b as db } from "./main.js";
import { RULES } from "./rules.js";
import { num, sign, roll, parseDice } from "./heroCalc.js";
import { plain, list } from "./heroContent.js";
export const h = React.createElement;
const { useState, useEffect, useRef, useCallback } = React;
const PATH = { plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "M6 6l12 12M18 6L6 18", find: "M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4", down: "M6 9l6 6 6-6", next: "M9 18l6-6-6-6", back: "M15 18l-6-6 6-6", bed: "M3 18v-7h18v7M3 15h18M3 11V6M7 11V9h5v2", sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6L4.6 4.6M19.4 19.4L18 18M18 6l1.4-1.4M4.6 19.4L6 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", more: "M5 12h.01M12 12h.01M19 12h.01", up: "M12 19V5M6 11l6-6 6 6", dice: "M12 2.5l8.5 5v9l-8.5 5-8.5-5v-9zM12 2.5L7 14h10zM7 14l5 7.5L17 14M3.5 7.5L7 14M20.5 7.5L17 14", star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z", check: "M5 12.5l4.5 4.5L19 7.5", undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", book: "M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 19V5", heart: "M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11z", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", bag: "M6 8h12l1.5 12h-15zM9 8a3 3 0 0 1 6 0", wand: "M4 20L15 9M17 3v4M15 5h4M20 11v3M18.5 12.5h3", sword: "M20 4L9 15M6 12l6 6M7.5 16.5L4 20M20 4h-5M20 4v5", list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01", swap: "M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7" };
export const Icon = ({ d, s = 20 }) => h("svg", { className: "hs-i", viewBox: "0 0 24 24", width: s, height: s, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, h("path", { d: PATH[d] || d }));
/* the site's action symbol; it explains itself */
const SYM = { action: "Action", bonus: "Bonus action", reaction: "Reaction", free: "Free object interaction" };
export const Sym = ({ k }) => { const s = window.stSym && window.stSym(SYM[k] || k); return s ? h("span", { className: "hs-sym", dangerouslySetInnerHTML: { __html: s } }) : null; };
export const Btn = ({ i, children, main, warn, small, className, ...p }) => h("button", { type: "button", ...p, className: "hs-btn" + (main ? " main" : "") + (warn ? " warn" : "") + (small ? " small" : "") + (className ? " " + className : "") }, i && h(Icon, { d: i, s: small ? 17 : 19 }), children);
export const IconBtn = ({ i, label, ...p }) => h("button", { type: "button", "aria-label": label, title: label, ...p, className: "hs-ib " + (p.className || "") }, h(Icon, { d: i }));

/* text somebody wrote: shown as it is, without anything that could run */
const tpl = document.createElement("template"), safe = new Map();
export function clean(t) {
  t = String(t ?? ""); if (!/[<&]/.test(t)) return t.trim() ? t.split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("") : "";
  let v = safe.get(t); if (v !== undefined) return v; tpl.innerHTML = t; for (const e of tpl.content.querySelectorAll("script,style,iframe,object,embed,form,link,meta,base,svg,math,template")) e.remove();
  for (const e of tpl.content.querySelectorAll("*")) for (const a of [...e.attributes]) if (/^on|^srcdoc$|^formaction$/i.test(a.name) || /^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*(javascript|data(?!:image\/(png|jpe?g|webp|gif)))/i.test(a.value)) e.removeAttribute(a.name);
  v = tpl.innerHTML; safe.set(t, v); return v;
}
export const Rich = React.memo(({ html, className }) => { const c = clean(html); return c ? h("div", { className: "prose prose-sm max-w-none hs-rich " + (className || ""), "data-terms": "", dangerouslySetInnerHTML: { __html: c } }) : null; });
/* the first sentence or two: a short answer, in the writer's own words */
export const brief = (t, most = 150) => { const s = plain(clean(t)); if (s.length <= most) return s; const cut = s.slice(0, most), e = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! ")); return e > 45 ? cut.slice(0, e + 1) : cut.replace(/\s\S*$/, "") + "…"; };

export const useMedia = q => { const [m, set] = useState(() => matchMedia(q).matches); useEffect(() => { const l = matchMedia(q), f = () => set(l.matches); l.addEventListener("change", f); return () => l.removeEventListener("change", f); }, [q]); return m; };
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

/* A panel over the page. The browser's own dialog keeps the keyboard inside and closes on Escape. */
export function Panel({ title, sub, onClose, children, foot, wide, className }) {
  const ref = useRef(null), out = useRef(false), shut = useCallback(() => { const d = ref.current; if (out.current) return; out.current = true; if (!d || still()) return onClose(); d.classList.add("out"); setTimeout(onClose, 170); }, [onClose]);
  useEffect(() => { const d = ref.current, back = document.activeElement; if (d && !d.open) d.showModal(); return () => { if (d && d.open) d.close(); if (back && back.isConnected) back.focus({ preventScroll: true }); }; }, []);
  return h("dialog", { ref, className: "hs-panel" + (wide ? " wide" : "") + (className ? " " + className : ""), "aria-label": title, onCancel: e => { e.preventDefault(); shut(); }, onClick: e => { if (e.target === ref.current) shut(); } },
    h("div", { className: "hs-ph" }, h("div", null, h("h2", null, title), sub && h("p", null, sub)), h(IconBtn, { i: "x", label: "Close", onClick: shut })),
    h("div", { className: "hs-pb" }, ...[].concat(children).map(c => typeof c === "function" ? c(shut) : c)), foot && h("div", { className: "hs-pf" }, typeof foot === "function" ? foot(shut) : foot));
}
/* something that opens in place */
export const Fold = ({ open, children }) => { const [seen, setSeen] = useState(open); useEffect(() => { if (open) setSeen(true); }, [open]); return h("div", { className: "hs-fold" + (open ? " open" : ""), "aria-hidden": !open, inert: open ? undefined : "" }, h("div", null, (open || seen) && h("div", null, children))); };

/* ---------- fields ---------- */
let ids = 0; const useId = () => useState(() => "hs" + ++ids)[0];
export function Txt({ value, onChange, label, hint, big, sugg, ...p }) { const id = useId(); return h("div", { className: "hs-f" + (big ? " big" : "") }, label && h("label", { htmlFor: id }, label), h("input", { id, type: "text", autoComplete: "off", value: value ?? "", onChange: e => onChange(e.target.value), list: sugg ? id + "l" : undefined, ...p }), sugg && h("datalist", { id: id + "l" }, sugg.map(s => h("option", { key: s, value: s }))), hint && h("small", null, hint)); }
export function Num({ value, onChange, label, hint, step = 1, min, max }) { const id = useId(), go = n => onChange(String(Math.min(max ?? 1e9, Math.max(min ?? -1e9, num(value) + n)))); return h("div", { className: "hs-f num" }, label && h("label", { htmlFor: id }, label), h("div", null, h(IconBtn, { i: "minus", label: "Less" + (label ? ": " + label : ""), onClick: () => go(-step) }), h("input", { id, type: "text", inputMode: "numeric", autoComplete: "off", value: value ?? "", onChange: e => onChange(e.target.value) }), h(IconBtn, { i: "plus", label: "More" + (label ? ": " + label : ""), onClick: () => go(step) })), hint && h("small", null, hint)); }
export function Pick({ value, onChange, label, opts, hint }) { const id = useId(), o = opts.map(x => Array.isArray(x) ? x : [x, x]); return h("div", { className: "hs-f" }, label && h("label", { htmlFor: id }, label), h("select", { id, value: value ?? "", onChange: e => onChange(e.target.value) }, !o.some(x => String(x[0]) === String(value ?? "")) && h("option", { value: value ?? "" }, value || "Choose"), o.map(x => h("option", { key: x[0], value: x[0] }, x[1]))), hint && h("small", null, hint)); }
export const Tick = ({ value, onChange, label, hint }) => h("label", { className: "hs-tick" }, h("input", { type: "checkbox", checked: !!value, onChange: e => onChange(e.target.checked) }), h("span", null, label, hint && h("small", null, hint)));
export function Area({ value, onChange, label, tall }) {
  const ref = useRef(null), last = useRef(null), id = useId(); useEffect(() => { const e = ref.current; if (e && value !== last.current && document.activeElement !== e) { e.innerHTML = clean(value); last.current = value; } }, [value]);
  const say = () => { const v = ref.current.innerHTML.replace(/^(<br>|<p><br><\/p>|<div><br><\/div>)$/, ""); last.current = v; onChange(v); }, cmd = (c, a) => e => { e.preventDefault(); ref.current.focus(); document.execCommand(c, false, a); say(); };
  return h("div", { className: "hs-f area" }, label && h("label", { id }, label), h("div", { className: "hs-ed" }, h("div", { className: "hs-edb" }, h("button", { type: "button", "aria-label": "Bold", onMouseDown: cmd("bold") }, h("b", null, "B")), h("button", { type: "button", "aria-label": "Italic", onMouseDown: cmd("italic") }, h("i", null, "I")), h("button", { type: "button", "aria-label": "List", onMouseDown: cmd("insertUnorderedList") }, h(Icon, { d: "list", s: 18 }))),
    h("div", { ref, className: "hs-edt" + (tall ? " tall" : ""), contentEditable: true, suppressContentEditableWarning: true, role: "textbox", "aria-multiline": true, "aria-labelledby": label ? id : undefined, onInput: say, onPaste: e => { const t = e.clipboardData.getData("text/html"); e.preventDefault(); document.execCommand(t ? "insertHTML" : "insertText", false, t ? clean(t.replace(/<!--[\s\S]*?-->/g, "").replace(/\s(style|class|id)="[^"]*"/gi, "")) : e.clipboardData.getData("text/plain")); say(); } })));
}
/* one field from its description: [key, label, kind, extra] */
export function Field({ f, v, set }) { const [, label, k, x, hint] = f, p = { label, value: v, onChange: set, hint }; return k === "n" ? h(Num, { ...p, ...(x || {}) }) : k === "a" ? h(Area, p) : k === "c" ? h(Tick, p) : k === "s" ? h(Pick, { ...p, opts: x }) : k === "l" ? h(Txt, { ...p, value: Array.isArray(v) ? v.join(", ") : v, onChange: t => set(t.split(/,\s?(?![^(]*\))/)), hint: hint || "Put a comma between them." }) : h(Txt, { ...p, sugg: x }); }
export const Form = ({ fields, o, set }) => h("div", { className: "hs-form" }, fields.map((f, i) => typeof f === "string" ? h("h3", { key: i }, f) : h("div", { key: f[0], className: "c-" + (f[2] || "t") }, h(Field, { f, v: o[f[0]], set: v => set(f[0], v) }))));

/* circles you can tap: full ones are what you have left */
export function Pips({ n, max, set, label, read }) {
  if (max > 12) return h("div", { className: "hs-count" }, !read && h(IconBtn, { i: "minus", label: `Use one: ${label}`, disabled: n <= 0, onClick: () => set(n - 1) }), h("b", null, n, h("small", null, " / " + max)), !read && h(IconBtn, { i: "plus", label: `Get one back: ${label}`, disabled: n >= max, onClick: () => set(n + 1) }));
  return h("div", { className: "hs-pips", role: "group", "aria-label": `${label}: ${n} of ${max} left` }, Array.from({ length: max }, (_, i) => h("button", { key: i, type: "button", disabled: read, className: i < n ? "on" : "", "aria-label": i < n ? `Use one: ${label}` : `Get one back: ${label}`, onClick: () => set(i < n ? n - 1 : n + 1) })));
}

/* ---------- dice ---------- */
const throwAll = dice => dice.map(d => ({ ...d, r: Array.from({ length: Math.min(60, d.n) }, () => roll(d.sides)) }));
const addUp = dice => dice.reduce((n, d) => n + (d.neg ? -1 : 1) * d.r.reduce((a, b) => a + b, 0), 0);
/* open(what): what = { t: name, d20: true, mod, exp: "1d4", specs: [{name,die}], crit: 20 } or { t, dice: "2d6", mod, type } */
export function useDice(id, name) {
  const [now, setNow] = useState(null), log = useRef(null);
  const write = (x, again) => { const text = (x.d20 ? "1d20" : x.what.dice) + (x.mod ? (x.mod > 0 ? "+" : "") + x.mod : ""), row = { character_id: id, character_name: name || "Unknown", notation: text + (x.exp ? "+" + x.exp.die : ""), rolls: x.d20 ? [x.kept, ...(x.exp ? [x.exp.r] : [])] : x.dice.flatMap(d => d.r), modifier: x.mod, total: x.total, label: x.what.t + (x.mode ? ` (${x.mode})` : ""), timestamp: new Date().toISOString() }; if (!id) return; const L = db.entities.DiceRollLog; if (again && log.current) log.current = log.current.then(r => r && L.update(r.id, row).then(() => r)).catch(() => null); else log.current = L.create(row).catch(() => null); };
  const finish = (x, again) => { if (x.d20) { x.kept = !x.mode ? x.a : x.mode === "advantage" ? Math.max(x.a, x.b) : Math.min(x.a, x.b); x.total = x.kept + x.mod + (x.exp ? x.exp.r : 0); } else x.total = addUp(x.dice) + x.mod; x.key = Math.random(); setNow(x); write(x, again); };
  const open = useCallback(what => { const mod = num(what.mod); if (what.d20) finish({ what, mod, d20: true, a: roll(20), b: roll(20), exp: what.exp ? { die: what.exp, r: roll(parseDice(what.exp).dice[0].sides) } : null }); else { const p = parseDice(what.dice); if (!p.dice.length) return finish({ what, mod: mod + p.plus, dice: [] }); finish({ what, mod: mod + p.plus, dice: throwAll(p.dice) }); } }, [id, name]);
  const E = RULES.expertise, S = ["1d4", "1d6", "1d8", "1d10", "1d12"];
  const tray = now && h("div", { className: "hs-tray", role: "status", key: "tray" },
    h("div", { className: "hs-tr1" }, h("div", null, h("strong", null, now.what.t), h("span", null, now.d20 ? `d20 ${now.mode ? `(${now.a}, ${now.b})` : `(${now.a})`} ${now.mod ? sign(now.mod) : ""}${now.exp ? ` + ${now.exp.die.slice(1)} (${now.exp.r})` : ""}` : now.dice.map(d => `${d.n}d${d.sides} (${d.r.join(", ")})`).join(" + ") + (now.mod ? " " + sign(now.mod) : "") + (now.what.type ? " " + now.what.type.toLowerCase() : ""))),
      h("b", { key: now.key, className: "hs-tot" + (now.d20 && now.kept >= (now.what.crit || 20) ? " top" : now.d20 && now.kept === 1 ? " low" : "") }, now.total), h(IconBtn, { i: "x", label: "Close the roll", onClick: () => setNow(null) })),
    now.d20 && now.kept >= (now.what.crit || 20) && h("p", { className: "hs-crit" }, now.what.dmg ? "Critical hit" : "Natural " + now.kept), now.d20 && now.kept === 1 && h("p", { className: "hs-crit low" }, "Natural 1"),
    list(now.what.notes).map((n, i) => h("p", { key: i, className: "hs-warn" }, n)),
    h("div", { className: "hs-tr2" }, now.d20 ? h(React.Fragment, null,
      ["advantage", "disadvantage"].map(m => h("button", { key: m, type: "button", "aria-pressed": now.mode === m, onClick: () => finish({ ...now, mode: now.mode === m ? "" : m }, true) }, m === "advantage" ? "Advantage" : "Disadvantage")),
      h("button", { type: "button", "aria-pressed": !!now.exp, onClick: () => { const i = now.exp ? S.indexOf(now.exp.die) + 1 : 0, die = now.exp && i >= E.length ? null : S[i]; finish({ ...now, exp: die ? { die, r: roll(+die.slice(2)) } : null }, true); } }, now.exp ? `Expertise ${now.exp.die.slice(1)}` : "Expertise die"),
      list(now.what.specs).map(s => h("button", { key: s.name, type: "button", onClick: () => { const die = now.exp ? S[Math.min(E.length - 1, S.indexOf(now.exp.die) + 1)] : s.die || "1d4"; finish({ ...now, exp: { die, r: roll(+die.slice(2)) } }, true); } }, "+ " + s.name)),
      now.what.dmg && h("button", { type: "button", className: "go", onClick: () => open({ ...now.what.dmg, crit2: now.kept >= (now.what.crit || 20) }) }, "Roll damage"))
      : now.dice.length > 0 && h("button", { type: "button", "aria-pressed": !!now.crit, onClick: () => finish({ ...now, crit: !now.crit, dice: now.crit ? now.dice.map(d => ({ ...d, n: d.n / 2, r: d.r.slice(0, d.n / 2) })) : now.dice.map(d => ({ ...d, n: d.n * 2, r: [...d.r, ...throwAll([d])[0].r] })) }, true) }, "Critical: double the dice"),
      h("button", { type: "button", onClick: () => open(now.what) }, "Roll again")));
  return [open, tray];
}
