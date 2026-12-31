/* The site's version, and the notice players see when a newer one is out.
   The publish workflow writes the number into index.html and version.json. */
(() => {
const HERE = window.__VER, num = v => { const m = /^1\.(\d+)$/.exec(v || ""); return m ? +m[1] : 0; };
const where = () => { const l = window.__vwin && window.__vwin.location; return l ? l.pathname + l.search : ""; };
const page = () => where().split("?")[0].slice(1) || "Home", EDITOR = /Edit$|^(BulkEdit|CharacterBuilder|AdminDashboard)$/;

/* ---------- has someone typed something here that isn't saved? ---------- */
let touched = { at: "", els: new Set() };
const touch = el => { const w = where(); if (touched.at !== w) touched = { at: w, els: new Set() }; touched.els.add(el); };
for (const t of ["input", "change"]) document.addEventListener(t, e => touch(e.target), true);
document.addEventListener("click", e => { if (EDITOR.test(page()) && e.target.closest && e.target.closest("main button,[role=dialog] button")) touch(e.target); }, true);
const filled = e => e.isConnected && !/search|filter/i.test((e.type || "") + (e.placeholder || "") + (e.getAttribute("aria-label") || "")) && !/^(checkbox|radio|range|select-one)$/.test(e.type) && String(e.isContentEditable ? e.textContent : e.value || "").trim();
function unsaved() {
  if (touched.at !== where() || !touched.els.size) return false; if (EDITOR.test(page())) return true;
  return [...touched.els].some(e => filled(e) && (page() !== "CharacterSheet" || e.closest("[role=dialog],dialog")));
}

/* ---------- refreshing ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function settle() {                      // the open character sheet saves itself on this event; then wait for every save to land
  const w = window.__stWrites || { open: 0, failed: 0 }, f = w.failed, ask = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(ask); await wait(400);
  for (let i = 0; w.open && i < 150; i++) await wait(200);
  return { held: ask.defaultPrevented, ok: !w.open && w.failed === f };
}
async function refresh(files) {
  const b = bar && bar.querySelector(".go"); if (b) { b.disabled = true; b.textContent = "Saving…"; }
  const back = () => { if (b) { b.disabled = false; b.textContent = "Refresh"; } };
  const dirty = unsaved(), s = await settle();
  if (!s.ok) { back(); window.__alert("Your last changes couldn't be saved, so the page wasn't refreshed. Try again in a moment."); return; }
  if ((dirty || s.held) && !await window.__confirm("This page may have changes you haven't saved. Refresh anyway and lose them?")) { back(); return; }
  if (b) b.textContent = "Refreshing…";
  const again = (u, cache) => fetch(u, { cache }).then(r => r.blob()).catch(() => {});
  await Promise.race([Promise.all([again(location.pathname, "reload"), ...(files || []).map(f => again("js/" + f, "no-cache"))]), wait(8000)]);
  location.reload();
}

/* ---------- the notice ---------- */
let bar = null, later = 0, shown = "";
function notice(v) {
  if (bar && shown === v.n) return; if (bar) bar.remove(); shown = v.n;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  bar = el("div"); bar.id = "st-update"; bar.setAttribute("role", "status");
  const go = el("button", "go", "Refresh"), no = el("button", "no", "Later"); go.type = no.type = "button";
  go.onclick = () => refresh(v.js); no.onclick = () => { bar.remove(); bar = null; later = Date.now() + 18e5; };
  bar.append(el("span", "", `Silver Tales has been updated to v${v.n}.`), go, no); document.body.append(bar);
}
let last = 0;
async function look() {
  if (document.hidden || Date.now() - last < 60000) return; last = Date.now();
  try { const v = await (await fetch("version.json?" + last, { cache: "no-store" })).json(); if (num(v.n) > num(HERE) && Date.now() > later) notice(v); } catch {}
}
if (num(HERE)) { setTimeout(look, 4000); setInterval(look, 180000); document.addEventListener("visibilitychange", look); }

const css = document.createElement("style");
css.textContent = `#st-ver{font-size:12px;font-weight:600;color:#6d28d9;font-variant-numeric:tabular-nums}
#st-update{position:fixed;top:74px;left:50%;transform:translateX(-50%);z-index:45;display:flex;align-items:center;gap:8px;width:max-content;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:12px;background:#1e1b2e;color:#fff;font:500 14px/1.35 Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28)}
#st-update button{min-height:36px;padding:0 14px;border-radius:8px;font-weight:600;white-space:nowrap}#st-update .go{background:#fff;color:#1e1b2e}#st-update .go:disabled{opacity:.7}#st-update .no{color:#ddd6fe}
#st-update button:focus-visible{outline:2px solid #a78bfa;outline-offset:2px}@media print{#st-update{display:none}}`;
document.head.append(css);
})();
