/* Settings: which actions you play with (js/next.js), and how the site reads: letters, size, spacing, line length and background. Remembered on this device only; never touches content. */
(() => {
const H = document.documentElement, KEY = "st_reading", OPT = {
  font: ["Letters", [["", "Standard"], ["clear", "Extra clear"], ["dys", "OpenDyslexic"]]], size: ["Text size", [["", "Normal"], ["l", "Large"], ["xl", "Larger"], ["xxl", "Largest"]]],
  space: ["Spacing", [["", "Normal"], ["wide", "Wide"]]], line: ["Line length", [["", "Full width"], ["med", "Medium"], ["short", "Short"]]], paper: ["Background", [["", "White"], ["cream", "Cream"]]], open: ["Spells, feats, items and the like open", [["", "In a panel"], ["page", "As a full page"]]] };
const EASY = { font: "clear", size: "", space: "wide", line: "short", paper: "cream" };
let now = {}; try { now = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const apply = () => { for (const k in OPT) now[k] ? H.setAttribute("data-r-" + k, now[k]) : H.removeAttribute("data-r-" + k); const b = document.getElementById("st-aa"); if (b) b.classList.toggle("on", Object.keys(now).some(k => k !== "open" && now[k])); dispatchEvent(new Event("st-reading")); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {} apply(); };
apply(); addEventListener("storage", e => { if (e.key === KEY) { try { now = JSON.parse(e.newValue) || {}; } catch { now = {}; } apply(); } });
window.stReading = { get: k => now[k] || "", set: (k, v) => { now[k] = v; save(); } };
const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
function open() {
  if (document.querySelector("dialog.st-read")) return;
  const d = el("dialog", { className: "st-read" }), draw = () => d.querySelectorAll("input[name^=r-]").forEach(i => { i.checked = (now[i.name.slice(2)] || "") === i.value; });
  const on = el("button", { type: "button", className: "st-easy", textContent: "Turn on easy reading", onclick: () => { now = { ...EASY, size: now.size || "", open: now.open || "" }; save(); draw(); } }), off = el("button", { type: "button", textContent: "Back to normal", onclick: () => { now = { open: now.open || "" }; save(); draw(); } });
  const x = el("button", { type: "button", className: "x", textContent: "Close", onclick: () => d.close() });
  d.append(el("div", { className: "h" }, el("h2", { textContent: "Settings", id: "st-rh" }), x), window.stPlay ? el("fieldset", {}, el("legend", { textContent: "Actions on your turn" }), el("div", {}, ...[["next", "3 Action Points"], ["now", "Classic actions"]].map(([v, t]) => el("label", {}, el("input", { type: "radio", name: "play", value: v, checked: stPlay() === v, onchange: () => stPlay(v) }), el("span", { textContent: t }))))) : "", el("p", { textContent: "Easy reading uses clearer letters, more space, shorter lines and a softer background. Normally text fills the whole width. You can also set each one yourself." }), el("div", { className: "b" }, on, off),
    ...Object.entries(OPT).map(([k, [l, o]]) => el("fieldset", {}, el("legend", { textContent: l }), el("div", {}, ...o.map(([v, t]) => el("label", {}, el("input", { type: "radio", name: "r-" + k, value: v, onchange: () => { now[k] = v; save(); } }), el("span", { textContent: t, className: k === "font" ? "f-" + (v || "std") : "" })))))),
    el("p", { className: "n", textContent: "Saved on this device." }));
  d.setAttribute("aria-labelledby", "st-rh"); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { d.remove(); const b = document.getElementById("st-aa"); b && b.focus(); }; document.body.append(d); draw(); d.showModal();
}
function button() {
  if (document.getElementById("st-aa")) return; const s = document.querySelector("header .lucide-search"), b = s && s.closest("button"); if (!b) return;
  const a = el("button", { type: "button", id: "st-aa", title: "Settings", onclick: open }, el("span", { textContent: "Aa" })); a.setAttribute("aria-label", "Settings"); a.setAttribute("aria-haspopup", "dialog"); b.after(a);
  if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", "Search the site"); apply();
}
new MutationObserver(button).observe(H, { subtree: true, childList: true }); button();
})();
