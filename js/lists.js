/* One list page for every kind of entry: search, sort, filters, cards or rows, and a reader beside the list.
   What each kind shows is in entry.js. How it looks is in lists.css. */
import { r as React, E as Link, c as url, b as db } from "./main.js";
import { Q as QuickMultiEdit } from "./QuickMultiEdit.js";
import { h, KINDS, Entry, plain, summary, frac } from "./entry.js";
const { useState, useEffect, useMemo, useRef, useDeferredValue, useCallback } = React;
const STEP = 60, WIDE = "(min-width:1400px)";
const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); s.setItem(k, JSON.stringify(v)); } catch { return null; } };
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").toLowerCase();
const cut = s => s.length > 60 ? s.slice(0, 58).replace(/\s\S*$/, "") + "…" : s;
const useMedia = q => { const [m, set] = useState(() => matchMedia(q).matches); useEffect(() => { const l = matchMedia(q), f = () => set(l.matches); l.addEventListener("change", f); return () => l.removeEventListener("change", f); }, [q]); return m; };
/* the reader's own choice: open beside the list, or go to the full page. Shared with the "Aa" settings. */
const useFull = () => { const g = () => !!window.stReading && stReading.get("open") === "page", [v, set] = useState(g); useEffect(() => { const f = () => set(g()); addEventListener("st-reading", f); return () => removeEventListener("st-reading", f); }, []); return v; };
const Icon = ({ d }) => h("svg", { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, h("path", { d }));
const ICON = { find: "M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", filter: "M4 6h16M7 12h10M10 18h4", x: "M6 6l12 12M18 6L6 18", cards: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", rows: "M4 6h16M4 12h16M4 18h16", out: "M7 17L17 7M9 7h8v8", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", back: "M15 18l-6-6 6-6", next: "M9 18l6-6-6-6" };

/* a panel over the page: the browser's own dialog keeps the keyboard inside it and closes on Escape */
function Over({ label, className, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => { if (d && d.open) d.close(); }; }, []);
  return h("dialog", { ref, className: "stl-over " + className, "aria-label": label, onCancel: e => { e.preventDefault(); onClose(); }, onClick: e => { if (e.target === ref.current) onClose(); } }, children);
}

function Facet({ f, opts, on, toggle }) {
  const [all, setAll] = useState(false), big = opts.length > 9 && !f.grid, show = big && !all ? opts.filter((o, i) => i < 7 || on.includes(o[0])) : opts;
  if (opts.length < 2 && !on.length) return null;
  return h("fieldset", { className: "stl-facet" + (f.grid ? " grid" : "") }, h("legend", null, f.l, f.all && on.length > 1 && h("small", null, " (must match all)")),
    h("div", null, show.map(([v, n]) => h("label", { key: v, className: (on.includes(v) ? "on" : "") + (n ? "" : " none") + (v.length > 3 ? " long" : "") },
      h("input", { type: "checkbox", checked: on.includes(v), onChange: () => toggle(f.k, v) }), h("span", null, v), h("small", { "aria-label": n + " found" }, n)))),
    big && h("button", { type: "button", className: "stl-more", "aria-expanded": all, onClick: () => setAll(!all) }, all ? "Show fewer" : `Show all ${opts.length}`));
}

const Card = React.memo(function Card({ d, r, view, open, picked, pick, onOpen, owner, showArt, full }) {
  const art = showArt && d.art(r), lock = r.is_locked && !owner, line = d.line(r), sum = view === "rows" && line && !d.read ? "" : summary(d, r), pos = r.image_position;
  const chips = (d.chips(r) || []).filter(Boolean).map(c => cut(String(c))), src = r.content_type && r.content_type !== "Official" ? r.content_type === "Voidrunner" ? "Skyfarer" : r.content_type : "";
  const body = [
    art && h("span", { key: "a", className: "stl-art", style: d.tint && d.tint(r) ? { "--tint": d.tint(r) } : undefined }, h("img", { src: art, alt: "", loading: "lazy", decoding: "async", style: pos && pos.x != null ? { objectPosition: `${pos.x}% ${pos.y}%` } : undefined })),
    h("span", { key: "b", className: "stl-txt" }, h("span", { className: "stl-t" }, r.name), line && h("span", { className: "stl-l" }, line),
      (chips.length > 0 || src) && h("span", { className: "stl-c" }, chips.map((c, i) => h("span", { key: i }, c)), src && h("span", { className: "stl-src" }, src)),
      lock ? h("span", { className: "stl-s" }, r.locked_message || "Incomplete") : sum && h("span", { className: "stl-s" }, sum))];
  const cls = "stl-card" + (art ? " art" : "") + (open ? " open" : "") + (lock ? " lock" : ""), st = d.tint && d.tint(r) ? { "--tint": d.tint(r) } : undefined;
  if (pick) return h("li", null, h("label", { className: cls + " pick" + (picked ? " open" : ""), style: st }, h("input", { type: "checkbox", checked: picked, onChange: () => pick(r.id), "aria-label": r.name }), body));
  if (lock) return h("li", null, h("div", { className: cls, style: st }, body));
  if (d.href) return h("li", null, h("a", { className: cls, href: d.href(r), target: "_blank", rel: "noopener noreferrer" }, body, h("span", { className: "stl-out" }, h(Icon, { d: ICON.out }), h("span", { className: "sr-only" }, "opens in a new tab"))));
  return h("li", null, h(Link, { to: url(d.page) + "?id=" + r.id, id: "stl-" + r.id, className: cls, style: st, "aria-current": open ? "true" : undefined,
    onClick: e => { if (d.read && !full && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onOpen(r.id); } else onOpen(null); } }, body));
});

export function listPage(E) { return () => { const cid = E === "Subclass" ? new URLSearchParams(__vwin.location.search).get("class_id") || "" : ""; return h(List, { key: E + cid, d: KINDS[E], cid }); }; }

function List({ d, cid }) {
  const KEY = "st_list_" + d.E + cid, was = useMemo(() => store(sessionStorage, KEY) || {}, [KEY]);
  const [rows, setRows] = useState(null), [err, setErr] = useState(""), [owner, setOwner] = useState(false), [cls, setCls] = useState(null);
  const [q, setQ] = useState(was.q || ""), [on, setOn] = useState(was.on || {}), [sort, setSort] = useState(was.sort || d.sorts[0].k), [tab, setTab] = useState(was.tab || "");
  const [n, setN] = useState(was.n || STEP), [view, setView] = useState(() => store(localStorage, "st_view") || "cards"), [sheet, setSheet] = useState(false);
  const [open, setOpen] = useState(was.open || null), [picks, setPicks] = useState(null), wide = useMedia(WIDE), side = useMedia("(min-width:1024px)");
  const dq = useDeferredValue(q), full = useFull(), list = useRef(null), find = useRef(null);

  const load = useCallback(async () => {
    try {
      const [a, m, c] = await Promise.all([cid ? Promise.all([db.entities[d.E].filter({ class_id: cid }), !!window.stRules && stRules() === "next" ? stNext.broad().then(x => Object.values(x.Subclass)) : []]).then(x => x.flat()) : db.entities[d.E].list(), db.auth.me().catch(() => null), cid ? db.entities.Class.filter({ id: cid }) : null]);
      setOwner(!!m && m.role === "admin"); setCls(c && c[0] || null); setRows(a.filter(r => r && r.name)); setErr("");
    } catch (e) { console.error(e); setErr(e.message || "Something went wrong."); }
  }, [d, cid]);
  useEffect(() => { load(); return db.entities[d.E].subscribe ? db.entities[d.E].subscribe(load) : undefined; }, [load]);
  useEffect(() => { store(sessionStorage, KEY, { ...store(sessionStorage, KEY), q, on, sort, tab, n, open }); }, [KEY, q, on, sort, tab, n, open]);
  useEffect(() => { if (!rows) return; const s = store(sessionStorage, KEY) || {}; if (s.y) { store(sessionStorage, KEY, { ...s, y: 0 }); requestAnimationFrame(() => window.scrollTo(0, s.y)); } }, [!rows]);

  /* everything a search looks at, made once for each entry */
  const text = useRef(new WeakMap()), body = r => { let t = text.current.get(r); if (!t) text.current.set(r, t = fold([r.name, d.line(r), d.also ? d.also(r) : "", plain(r.summary), plain(r.description), plain(r.feature)].join(" "))); return t; };
  const facets = useMemo(() => cid ? d.facets.filter(f => f.k !== "class") : d.facets, [d, cid]);
  const S = d.sorts.find(s => s.k === sort) || d.sorts[0];
  const calc = useMemo(() => {
    const words = fold(dq).split(/\s+/).filter(Boolean), act = facets.filter(f => (on[f.k] || []).length);
    const vals = new Map(), get = (f, r) => { let v = vals.get(r); if (!v) vals.set(r, v = {}); return v[f.k] || (v[f.k] = f.get(r).filter(Boolean)); };
    const fits = (f, r) => { const v = get(f, r); return f.all ? on[f.k].every(x => v.includes(x)) : on[f.k].some(x => v.includes(x)); };
    const found = (rows || []).filter(r => { if (!words.length) return true; const t = body(r); return words.every(w => t.includes(w)); });
    const tabs = {}; for (const t of d.tabs) tabs[t] = { all: 0, n: 0 };
    for (const r of rows || []) tabs[d.tab(r)].all++;
    const kept = found.filter(r => act.every(f => fits(f, r))); for (const r of kept) tabs[d.tab(r)].n++;
    const live = d.tabs.filter(t => tabs[t].all), now = live.includes(tab) ? tab : live[0] || d.tabs[0];
    const inTab = found.filter(r => d.tab(r) === now), opts = {};
    for (const f of facets) {
      const c = new Map(); for (const r of rows || []) if (d.tab(r) === now) for (const v of get(f, r)) c.set(v, 0);
      for (const r of inTab) if (act.every(g => g === f && !f.all || fits(g, r))) for (const v of new Set(get(f, r))) c.set(v, c.get(v) + 1);
      for (const v of on[f.k] || []) if (!c.has(v)) c.set(v, 0);
      const i = v => { const k = f.ord ? f.ord.indexOf(v) : -1; return k < 0 ? 999 : k; };
      opts[f.k] = [...c].sort((a, b) => f.num ? frac(a[0].replace(/ .*/, "")) - frac(b[0].replace(/ .*/, "")) : (a[0] === "Official" ? -1 : b[0] === "Official" ? 1 : 0) || i(a[0]) - i(b[0]) || a[0].localeCompare(b[0]));
    }
    let out = kept.filter(r => d.tab(r) === now), cmp = S.cmp;
    if (S.ctx) { const top = {}; for (const r of rows || []) { const k = S.head(r), t = top[k] || (top[k] = [1, 1e9]); if (r.parent_category_pinned) t[0] = 0; if (typeof r.parent_category_sort_order === "number") t[1] = Math.min(t[1], r.parent_category_sort_order); } cmp = (a, b) => { const x = S.head(a), y = S.head(b); return top[x][0] - top[y][0] || top[x][1] - top[y][1] || x.localeCompare(y) || !!b.is_pinned - !!a.is_pinned || (a.nx && b.nx ? a.sort_order - b.sort_order : 0); }; }
    out = out.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name));
    if (words.length && S.k === "name") { const w = words.join(" "), rank = r => { const m = fold(r.name); return m === w ? 0 : m.startsWith(w) ? 1 : m.includes(w) ? 2 : 3; }; out = out.map(r => [rank(r), r]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
    return { tabs, live, now, opts, out };
  }, [rows, dq, on, S, tab, facets]);
  const { out, live, now, tabs, opts } = calc, chosen = facets.flatMap(f => (on[f.k] || []).map(v => [f, v])), dirty = chosen.length > 0 || q;
  const reset = () => setN(STEP);
  const toggle = (k, v) => { setOn(o => { const a = o[k] || []; return { ...o, [k]: a.includes(v) ? a.filter(x => x !== v) : [...a, v] }; }); reset(); };
  const clear = () => { setOn({}); setQ(""); reset(); };
  const cur = open && rows && !full ? rows.find(r => r.id === open) : null, at = cur ? out.indexOf(cur) : -1;
  const onOpen = useCallback(id => { if (id) setOpen(id); else store(sessionStorage, KEY, { ...store(sessionStorage, KEY), y: window.scrollY }); }, [KEY]);
  const close = () => { const id = open; setOpen(null); requestAnimationFrame(() => { const e = document.getElementById("stl-" + id); e && e.focus({ preventScroll: wide }); }); };
  const step = k => { const r = out[at + k]; if (r) { if (at + k >= n) setN(at + k + 20); setOpen(r.id); } };
  const pane = useRef(null);
  useEffect(() => { if (cur && pane.current) { pane.current.scrollTop = 0; const t = pane.current.querySelector(".stl-name"); t && t.focus({ preventScroll: true }); } }, [open, !cur]);

  const apply = async (k, v) => {
    const ids = [...picks]; if (!ids.length) return; let x = v; if (v === "true" || v === "false") x = v === "true"; if (k === "level") x = parseInt(v) || 0;
    try {
      const T = db.entities[d.E];
      if (k === "addClass") { const c = String(v).trim(); if (!c) return; for (const id of ids) { const r = rows.find(y => y.id === id), a = r.classes || []; if (!a.some(y => y.toLowerCase() === c.toLowerCase())) await T.update(id, { classes: [...a, c] }); } }
      else for (const id of ids) await T.update(id, { [k]: x });
      await load(); setPicks(null);
    } catch (e) { __alert("Batch update failed: " + (e.message || "Unknown error")); }
  };
  const pick = useCallback(id => setPicks(s => { const t = new Set(s); t.has(id) ? t.delete(id) : t.add(id); return t; }), []);

  const showArt = useMemo(() => !!d.art && !!rows && rows.filter(r => d.art(r)).length > rows.length / 2, [rows, d]);   // a few pictures among hundreds only make the rows uneven
  const title = cid ? `${cls ? cls.name : ""} Subclasses`.trim() : d.title, note = d.notes[now];
  const filters = h("div", { className: "stl-facets" }, facets.map(f => h(Facet, { key: f.k, f, opts: opts[f.k] || [], on: on[f.k] || [], toggle })));
  const some = facets.some(f => (opts[f.k] || []).length > 1 || (on[f.k] || []).length);
  const shown = out.slice(0, n), groups = []; if (S.head && !(dq && S.k === "name")) for (const r of shown) { const t = S.head(r), g = groups[groups.length - 1]; g && g[0] === t ? g[1].push(r) : groups.push([t, [r]]); } else groups.push(["", shown]);
  const sizes = {}; if (S.head) for (const r of out) { const t = S.head(r); sizes[t] = (sizes[t] || 0) + 1; }
  const reader = cur && h(React.Fragment, null,
    h("div", { className: "stl-bar" },
      h("button", { type: "button", disabled: at < 1, onClick: () => step(-1) }, h(Icon, { d: ICON.back }), h("span", null, "Previous")), h("button", { type: "button", disabled: at < 0 || at >= out.length - 1, onClick: () => step(1) }, h("span", null, "Next"), h(Icon, { d: ICON.next })),
      h(Link, { to: url(d.page) + "?id=" + cur.id, className: "page", onClick: () => onOpen(null) }, h(Icon, { d: ICON.full }), h("span", null, "Full page")),
      h("button", { type: "button", className: "x", onClick: close }, h(Icon, { d: ICON.x }), h("span", null, "Close"))),
    h("div", { className: "stl-pane", ref: pane }, h(Entry, { key: cur.id, d, r: cur, owner, onDeleted: () => { setOpen(null); load(); } })));

  return h("div", { className: "stl" + (cur && wide ? " reading" : "") },
    h("header", { className: "stl-head" },
      cid && h(Link, { to: url("ClassDetail") + "?id=" + cid, className: "stl-back" }, "‹ Back to " + (cls ? cls.name : "the class")),
      h("div", null, h("h1", null, title), h("p", null, d.sub),
        window.__stAccount && !window.__stAccount.signedIn() && h("p", { className: "stl-in" }, h("button", { type: "button", onClick: () => window.__stAccount.signin() }, "Sign in"), " to see your private books.")),
      h("div", { className: "stl-own" }, d.E === "Class" && h(Link, { to: url("SubclassList"), className: "stl-btn" }, "See all subclasses"),
        owner && d.quick && h("button", { type: "button", className: "stl-btn", "aria-pressed": !!picks, onClick: () => { setPicks(picks ? null : new Set()); setOpen(null); } }, picks ? "Stop quick edit" : "Quick edit"),
        owner && d.edit && h(Link, { to: url(d.edit) + (cid ? "?class_id=" + cid : ""), className: "stl-btn main" }, d.E === "Tool" ? "Add tool" : "Create " + d.one))),
    live.length > 1 && h("div", { className: "stl-tabs", role: "group", "aria-label": "Kinds of " + d.many }, live.map(t => h("button", { key: t, type: "button", "aria-pressed": t === now, onClick: () => { setTab(t); reset(); } }, t, h("small", null, dirty ? tabs[t].n : tabs[t].all)))),
    note && now !== "Standard" && h("div", { className: "stl-note" }, h("strong", null, note[0]), h("p", null, note[1])),
    h("div", { className: "stl-tools", role: "search" },
      h("div", { className: "stl-find" }, h(Icon, { d: ICON.find }), h("input", { ref: find, type: "search", value: q, "aria-label": "Search " + d.many, placeholder: d.hint || "Search " + d.many, autoComplete: "off", spellCheck: false, onChange: e => { setQ(e.target.value); reset(); } }),
        q && h("button", { type: "button", "aria-label": "Clear search", onClick: () => { setQ(""); find.current.focus(); } }, h(Icon, { d: ICON.x }))),
      some && !side && h("button", { type: "button", className: "stl-btn", "aria-haspopup": "dialog", onClick: () => setSheet(true) }, h(Icon, { d: ICON.filter }), "Filters", chosen.length > 0 && h("b", null, chosen.length)),
      d.sorts.length > 1 && h("label", { className: "stl-sort" }, h("span", null, "Sort by"), h("select", { value: S.k, onChange: e => { setSort(e.target.value); reset(); } }, d.sorts.map(s => h("option", { key: s.k, value: s.k }, s.l)))),
      d.read && side && !!window.stReading && h("div", { className: "stl-view", role: "group", "aria-label": "How entries open" }, [["", "Side panel", "Open entries in a panel beside the list"], ["page", "Full page", "Open entries as a full page"]].map(([v, l, t]) => h("button", { key: v, type: "button", "aria-pressed": full === (v === "page"), title: t, onClick: () => stReading.set("open", v) }, h("span", null, l)))),
      h("div", { className: "stl-view", role: "group", "aria-label": "How to show the results" }, [["cards", "Cards"], ["rows", "List"]].map(([v, l]) => h("button", { key: v, type: "button", "aria-pressed": view === v, title: l, onClick: () => { setView(v); store(localStorage, "st_view", v); } }, h(Icon, { d: ICON[v] }), h("span", null, l))))),
    h("div", { className: "stl-main" + (some && side ? " side" : "") },
      some && side && h("aside", { className: "stl-side", "aria-label": "Filters" }, h("div", { className: "stl-sh" }, h("h2", null, "Filters"), chosen.length > 0 && h("button", { type: "button", onClick: () => { setOn({}); reset(); } }, "Clear")), filters),
      h("section", { className: "stl-res", "aria-label": title, ref: list },
        h("div", { className: "stl-count" }, h("p", { role: "status" }, rows ? `${out.length.toLocaleString("en")} ${out.length === 1 ? d.one : d.many}` : err ? "" : "Loading…"),
          chosen.map(([f, v]) => h("button", { key: f.k + v, type: "button", className: "stl-on", "aria-label": `Remove filter ${f.l}: ${v}`, onClick: () => toggle(f.k, v) }, f.grid ? f.l + " " + v : v, h(Icon, { d: ICON.x }))), chosen.length > 1 && h("button", { type: "button", className: "stl-clear", onClick: () => { setOn({}); reset(); } }, "Clear all")),
        picks && h(QuickMultiEdit, { selectedCount: picks.size, fields: d.quick.map(([key, label, options]) => options ? { key, label, type: "select", options } : { key, label, type: "text" }), onApply: apply, onCancel: () => setPicks(null) }),
        err && h("div", { className: "stl-empty", role: "alert" }, h("strong", null, "This list didn't load."), h("p", null, err), h("button", { type: "button", className: "stl-btn main", onClick: load }, "Try again")),
        !rows && !err && h("ul", { className: "stl-list " + view, "aria-hidden": true }, Array.from({ length: 9 }, (_, i) => h("li", { key: i }, h("div", { className: "stl-card wait" })))),
        rows && !out.length && !err && h(Empty, { d, dirty, clear, live, now, tabs, setTab }),
        rows && groups.map(([t, g], i) => h(React.Fragment, { key: t + i }, t && h("h2", { className: "stl-g" }, t, h("small", null, sizes[t])), h("ul", { className: "stl-list " + view }, g.map(r => h(Card, { key: r.id, d, r, view, owner, showArt, full, open: !full && open === r.id, onOpen, pick: picks ? pick : null, picked: !!picks && picks.has(r.id) }))))),
        out.length > n && h("div", { className: "stl-next" }, h("p", null, `Showing ${n} of ${out.length.toLocaleString("en")}`), h("button", { type: "button", className: "stl-btn main", onClick: () => setN(n + STEP) }, `Show ${Math.min(STEP, out.length - n)} more`))),
      cur && wide && h("aside", { className: "stl-read", "aria-label": cur.name, onKeyDown: e => { if (e.key === "Escape") close(); } }, reader)),
    cur && !wide && h(Over, { label: cur.name, className: "read", onClose: close }, reader),
    sheet && !side && h(Over, { label: "Filters", className: "filters", onClose: () => setSheet(false) },
      h("div", { className: "stl-bar" }, h("h2", null, "Filters"), h("button", { type: "button", className: "x", onClick: () => setSheet(false) }, h(Icon, { d: ICON.x }), h("span", null, "Close"))), h("div", { className: "stl-pane" }, filters),
      h("div", { className: "stl-foot" }, h("button", { type: "button", className: "stl-btn", disabled: !chosen.length, onClick: () => { setOn({}); reset(); } }, "Clear all"), h("button", { type: "button", className: "stl-btn main", onClick: () => { setSheet(false); reset(); } }, `Show ${out.length.toLocaleString("en")} ${out.length === 1 ? d.one : d.many}`))));
}

function Empty({ d, dirty, clear, live, now, tabs, setTab }) {
  const [rule, setRule] = useState(null), else_ = live.filter(t => t !== now && tabs[t].n);
  useEffect(() => { if (d.E === "Condition") db.entities.Rule.list().then(a => setRule(a.find(r => /^conditions?\b/i.test(r.name)))).catch(() => {}); }, [d]);
  return h("div", { className: "stl-empty" }, h("strong", null, rule ? "Conditions are explained in the rules." : `No ${d.many} found.`),
    dirty ? h("p", null, "Try fewer filters or another word.") : null,
    dirty && else_.map(t => h("button", { key: t, type: "button", className: "stl-btn", onClick: () => setTab(t) }, `See ${tabs[t].n} in ${t}`)),
    dirty && h("button", { type: "button", className: "stl-btn main", onClick: clear }, "Clear search and filters"), rule && h(Link, { to: url("RuleDetail") + "?id=" + rule.id, className: "stl-btn main" }, "Read " + rule.name));
}
