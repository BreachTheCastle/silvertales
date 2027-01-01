/* Cover pictures. Pic draws a picture the same way everywhere, Cover is the tool that sets it: its previews are Pic too,
   in the same shapes (lists.css, "cover pictures"), so what you see while editing is what you get.
   A position is {x, y, scale, r}. x and y: which part shows, 0 to 100. scale: 0 the whole picture fits, 100 it just fills the box, above that it is enlarged.
   r: the picture's width / height, written by this tool. A position without r is from the old tool and keeps looking as it did: only pages that used the old zoom (old) use it. */
import { r as React, b as db } from "./main.js";
const h = React.createElement, { useState, useRef, useEffect } = React;
const num = (v, d) => v === null || v === "" || !Number.isFinite(+v) ? d : +v;
export const place = (p, old, r) => { const o = p && typeof p === "object" ? p : {}, y = p === "top" ? 0 : p === "bottom" ? 100 : 50;
  return { x: num(o.x, 50), y: num(o.y, y), scale: o.r ? num(o.scale, 100) : old ? Math.max(100, num(o.scale, old)) : 100, r: o.r || r || 0 }; };
const size = (p, W, H) => { const a = Math.min(W, H * p.r), b = Math.max(W, H * p.r), w = p.scale < 100 ? a + (b - a) * p.scale / 100 : b * p.scale / 100; return [w, w / p.r]; };

export function Pic({ src, pos, old, sq, className = "", eager, onSize, style, children }) {
  const p = place(pos, old); if (sq) p.scale = Math.max(100, p.scale);
  const at = `${p.x}% ${p.y}%`, t = p.scale / 100, fill = "max(100cqw,100cqh*" + p.r + ")", fit = "min(100cqw,100cqh*" + p.r + ")";
  const css = p.r ? { left: p.x + "%", top: p.y + "%", transform: `translate(${-p.x}%,${-p.y}%)`, aspectRatio: String(p.r), width: t < 1 ? `calc(${fit}*${1 - t} + ${fill}*${t})` : `calc(${fill}*${t})` }
    : { inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: at, transformOrigin: at, transform: t > 1 ? `scale(${t})` : undefined };
  const img = { src, alt: "", decoding: "async", loading: eager ? undefined : "lazy", draggable: false };
  return h("span", { className: "st-pic " + (sq ? "sq " : "") + className + (t < 1 ? " whole" : ""), style }, t < 1 && h("img", { ...img, className: "back", "aria-hidden": true }),
    h("img", { ...img, className: "front", style: css, onLoad: onSize && (e => onSize(e.target.naturalWidth / e.target.naturalHeight)) }), children);
}

/* one real-shape preview: drag it, or use the arrow keys */
function Frame({ src, p, set, shape, label, onSize }) {
  const ref = useRef(null), from = useRef(null), [held, hold] = useState(false);
  const move = (dx, dy) => { const b = ref.current.getBoundingClientRect(), q = from.current ? from.current.p : p, [w, hh] = size(shape === "sq" ? { ...q, scale: Math.max(100, q.scale) } : q, b.width, b.height);
    const go = (v, d, free) => Math.abs(free) < 1 ? v : Math.round(Math.max(0, Math.min(100, v + d / free * 100)) * 10) / 10; set({ x: go(q.x, dx, b.width - w), y: go(q.y, dy, b.height - hh) }); };
  return h("figure", { className: "st-frame " + shape }, h("div", { ref, tabIndex: 0, role: "group", "aria-label": label + ". Drag, or use the arrow keys, to move the picture.", className: held ? "held" : "",
      onPointerDown: e => { if (!p.r || e.button) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, p }; hold(true); },
      onPointerMove: e => from.current && move(e.clientX - from.current.x, e.clientY - from.current.y), onPointerUp: () => { from.current = null; hold(false); }, onPointerCancel: () => { from.current = null; hold(false); },
      onKeyDown: e => { const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (k && p.r) { e.preventDefault(); move(...k); } } },
    h(Pic, { src, pos: p, sq: shape === "sq", className: shape, eager: true, onSize })), h("figcaption", null, label));
}

const SIDE = ["Heritage", "Culture", "Background", "Destiny", "Tradition", "Spell", "MagicItem", "MundaneEquipment"], OLD = { Class: 120, Rule: 120, Monster: 100 };
/* value, position, onChange, onPosition; detail and onDetail when the page has its own position; kinds without them show no pictures in their lists */
export function Cover({ kind, value, position, detail, onChange, onPosition, onDetail }) {
  const [r, setR] = useState(0), [busy, setBusy] = useState(false), [over, setOver] = useState(false), [err, setErr] = useState(""), file = useRef(null), two = !!onDetail;
  useEffect(() => setR(0), [value]);
  const card = place(position, 0, r), page = two ? place(detail, OLD[kind], r) : place(position, OLD[kind], r), same = two && !!(detail && detail.same);
  if (r) card.r = page.r = r;
  const out = p => ({ x: p.x, y: p.y, scale: Math.round(p.scale), rotation: 0, r: Math.round(p.r * 1e4) / 1e4 });
  const setCard = c => { const n = out({ ...card, ...c }); onPosition(n); if (same) onDetail({ ...n, same: true }); };
  const setPage = c => two ? onDetail(out({ ...page, ...c })) : onPosition(out({ ...page, ...c }));
  const put = url => { onChange(url); const n = { x: 50, y: 25, scale: 100, rotation: 0 }; onPosition(n); if (two) onDetail({ ...n, same: true }); };
  const add = async f => { if (!f || busy) return; if (!/^image\//.test(f.type)) return setErr("That file isn't a picture."); setErr(""); setBusy(true);
    try { put((await db.integrations.Core.UploadFile({ file: f })).file_url); } catch (e) { setErr(e.message || "The picture didn't upload. Try again."); } finally { setBusy(false); } };
  const btn = (t, onClick, on) => h("button", { type: "button", className: "stl-btn", onClick, "aria-pressed": on, disabled: busy }, t);
  const zoom = (p, set, l) => h("div", { className: "st-zoom" }, h("label", null, h("span", null, "Zoom"), h("input", { type: "range", min: 0, max: 300, step: 1, value: p.scale, "aria-label": "Zoom, " + l, onChange: e => set({ scale: +e.target.value }) })),
    btn("Whole picture", () => set({ scale: 0 }), p.scale === 0), btn("Fill", () => set({ scale: 100 }), p.scale === 100));
  const drop = { onDragOver: e => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files[0]); } };
  const pick = h("input", { ref: file, type: "file", accept: "image/*", hidden: true, onChange: e => { const f = e.target.files[0]; e.target.value = ""; add(f); } });
  if (!value) return h("div", { className: "st-cover empty" + (over ? " over" : ""), ...drop }, pick, h("button", { type: "button", onClick: () => file.current.click(), disabled: busy }, busy ? "Adding the picture…" : "Choose a picture, or drop one here"), err && h("p", { role: "alert" }, err));
  const F = { src: value, onSize: v => v && setR(v) };
  return h("div", { className: "st-cover" + (over ? " over" : ""), ...drop }, pick,
    h("div", { className: "st-ctop" }, h("p", null, "Drag a picture to move it. This is exactly how it will look."), btn(busy ? "Adding…" : "Change picture", () => file.current.click()), btn("Remove", () => onChange(""))), err && h("p", { role: "alert" }, err),
    two ? h("section", null, h("h4", null, "In lists"), zoom(card, setCard, "in lists"), h("div", { className: "st-frames" }, h(Frame, { ...F, p: card, set: setCard, shape: "card", label: "Card" }), h(Frame, { ...F, p: card, set: setCard, shape: "sq", label: "Phone list, rows and character builder" }))) : null,
    h("section", null, two && h("h4", null, "On its own page"), zoom(page, setPage, "on its own page"), two && h("label", { className: "st-same" }, h("input", { type: "checkbox", checked: same, onChange: e => onDetail(e.target.checked ? { ...out(card), same: true } : out(page)) }), "Same as in lists"),
      h("div", { className: "st-frames" }, h(Frame, { ...F, p: page, set: setPage, shape: "page", label: "Full page" }), SIDE.includes(kind) && h(Frame, { ...F, p: page, set: setPage, shape: "side", label: "Side panel" }), h(Frame, { ...F, p: page, set: setPage, shape: "phone", label: "Page on a phone" }))));
}
