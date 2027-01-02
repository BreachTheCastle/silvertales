/* Silvertales data layer: replaces the Base44 client. Reads the site's own data files,
   and keeps edits, accounts and characters in Supabase. */
(() => {
const PUB = new Set(window.__ST.pub), LIGHT = new Set(window.__ST.light), OWNER_ID = "699a3bb618a2d13b29bf2979";
const FULL_ROUTES = new Set(["CharacterSheet","CharacterBuilder","EntityConnections","ContentLinkAuditor","AdminDashboard","BulkEdit","Export","ClassEdit","SubclassEdit","QuickMultiEdit"]);
const MARK = "\u2063";
const within = (p, ms, v) => Promise.race([p, new Promise(r => setTimeout(() => r(v), ms))]);

/* ---------- little on-page dialogs ---------- */
function toast(msg) {
  let box = document.getElementById("__toasts");
  if (!box) { box = document.createElement("div"); box.id = "__toasts"; document.body.appendChild(box); }
  const t = document.createElement("div"); t.className = "__toast"; t.setAttribute("role", "status"); t.textContent = String(msg);
  t.onclick = () => t.remove(); box.appendChild(t); setTimeout(() => t.remove(), 7000);
}
function dialog(msg, field, def) {
  return new Promise(res => {
    const d = document.createElement("dialog"); d.className = "__dlg";
    const f = document.createElement("form"); f.method = "dialog";
    const p = document.createElement("p"); p.textContent = msg; f.appendChild(p);
    let inp; if (field) { inp = document.createElement("input"); inp.value = def || ""; inp.setAttribute("aria-label", msg); f.appendChild(inp); }
    const row = document.createElement("div");
    const no = document.createElement("button"); no.type = "button"; no.textContent = "Cancel";
    const ok = document.createElement("button"); ok.type = "submit"; ok.textContent = "OK"; ok.className = "ok";
    row.append(no, ok); f.appendChild(row); d.appendChild(f); document.body.appendChild(d);
    let v = field ? null : false;
    no.onclick = () => d.close(); f.onsubmit = e => { e.preventDefault(); v = field ? inp.value : true; d.close(); };
    d.onclose = () => { d.remove(); res(v); };
    d.showModal(); (inp || ok).focus(); if (inp) inp.select();
  });
}
window.__alert = toast; window.__confirm = m => dialog(m, false); window.__prompt = (m, d) => dialog(m, true, d);

/* ---------- address handling: the app thinks in /Page?id=…, the real address is #Page-id ---------- */
const QK = { id: "", class_id: "c-", entity_id: "e-", campaign_id: "m-" };
function toHash(url) {
  const u = new URL(url, "https://x.y"), page = u.pathname.slice(1) || "Home"; let h = page;
  for (const k in QK) { const v = u.searchParams.get(k); if (v && /^[A-Za-z0-9]+$/.test(v)) { h += "-" + QK[k] + v; break; } }
  return /^[A-Za-z0-9-]+$/.test(h) ? "#" + h : "#Home";
}
function fromHash(h) {
  const m = /^#([A-Z][A-Za-z]+)(?:-(?:([cem])-)?([A-Za-z0-9]+))?$/.exec(h || ""); if (!m) return null;
  const k = { c: "class_id", e: "entity_id", m: "campaign_id" }[m[2]] || "id";
  if (/^PatchNote/.test(m[1])) return "/";   // a page that was taken down
  return "/" + (m[1] === "Home" ? "" : m[1]) + (m[3] ? "?" + k + "=" + m[3] : "");
}
const rh = window.history, ORIGIN = "https://silvertales.local"; let cur = "/", st = null; const pops = new Set();
const clean = u => { const x = new URL(String(u), ORIGIN + cur); return x.pathname + x.search + x.hash; };
try { const s = rh.state; if (s && s.__v) { cur = s.__v; st = s.s; } else cur = fromHash(location.hash) || "/"; } catch {}
const write = (m, s, u) => { if (u != null) cur = clean(u); st = s; try { rh[m]({ __v: cur, s }, "", toHash(cur)); } catch {} };
const spot = () => { const u = new URL(cur, ORIGIN); return [u.pathname, u.searchParams.get("id")]; }; let was = spot();
const pop = () => { const [p, i] = spot(), again = /Detail$/.test(p) && p === was[0] && i !== was[1]; was = [p, i]; pops.forEach(f => { try { f({ type: "popstate", state: st }); } catch (e) { console.error(e); } }); if (again) remount(); };   // from one rule to another: the page has to load again
function nav(u) { write("pushState", { idx: ((st && st.idx) || 0) + 1, key: Math.random().toString(36).slice(2, 8) }, u); pop(); window.scrollTo(0, 0); }
window.addEventListener("popstate", e => {
  if (e.state && e.state.__v) { cur = e.state.__v; st = e.state.s; }
  else { const u = fromHash(location.hash); if (!u) return; cur = u; st = null; }
  pop();
});
const loc = {
  get pathname() { return new URL(cur, ORIGIN).pathname; }, get search() { return new URL(cur, ORIGIN).search; }, get hash() { return new URL(cur, ORIGIN).hash; },
  get origin() { return ORIGIN; }, get host() { return "silvertales.local"; }, get hostname() { return "silvertales.local"; }, get protocol() { return "https:"; },
  get href() { return ORIGIN + cur; }, set href(u) { go(u); }, assign(u) { go(u); }, replace(u) { write("replaceState", st, u); pop(); }, reload() { remount(); }, toString() { return this.href; }
};
function go(u) { const x = new URL(String(u), ORIGIN + cur); if (internal(x)) nav(x.pathname + x.search + x.hash); }
const internal = x => x.origin === ORIGIN || /(^|\.)silvertales[\w-]*\.base44\.app$/.test(x.hostname);
const real = s => String(s).split(ORIGIN + cur).join(location.origin + location.pathname + toHash(cur)).replace(/https:\/\/silvertales\.local(\/[^\s"'<>]*)/g, (m, p) => location.origin + location.pathname + toHash(p));
try { const w = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = s => w(real(s)); } catch {}
function remount() { window.dispatchEvent(new Event("__st_remount")); }
window.__vwin = {
  get location() { return loc; }, set location(u) { go(u); }, document,
  history: { get state() { return st; }, get length() { return rh.length; }, pushState: (s, t, u) => { const was = cur.split("#")[0]; write("pushState", s, u); if (cur.split("#")[0] !== was) window.scrollTo({ top: 0, behavior: "instant" }); }, replaceState: (s, t, u) => write("replaceState", s, u), go: n => rh.go(n), back: () => rh.back(), forward: () => rh.forward() },
  addEventListener: (t, f, o) => t === "popstate" ? pops.add(f) : window.addEventListener(t, f, o),
  removeEventListener: (t, f, o) => t === "popstate" ? pops.delete(f) : window.removeEventListener(t, f, o)
};
/* Opening a link in a new tab (middle click, Ctrl click, right click, long press, drag) is done by the browser itself, which needs the real
   address. The link gets it for that moment only, because the app and the styles know links by /Page. */
function lend(e, ms = 0) {
  const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.isContentEditable || a.dataset.lent) return;
  const h = a.getAttribute("href"); if (!h || h[0] === "#") return;
  let x; try { x = new URL(h, ORIGIN + cur); } catch { return; }
  if (!internal(x)) return;
  const to = location.origin + location.pathname + toHash(x.pathname + x.search); a.dataset.lent = "1"; a.setAttribute("href", to);
  setTimeout(() => { delete a.dataset.lent; if (a.getAttribute("href") === to) a.setAttribute("href", h); }, ms);
}
const aside = e => e.ctrlKey || e.metaKey || e.shiftKey;
window.addEventListener("auxclick", e => { if (e.button === 1) lend(e); }, true);
window.addEventListener("click", e => { if (aside(e)) lend(e); }, true);
window.addEventListener("contextmenu", e => lend(e), true);
window.addEventListener("dragstart", e => lend(e), true);
let press = 0;   // iPhones announce no long press, so the address is lent once a finger has rested on the link
window.addEventListener("touchstart", e => { clearTimeout(press); press = setTimeout(() => lend(e, 1500), 250); }, { capture: true, passive: true });
for (const t of ["touchend", "touchmove", "touchcancel"]) window.addEventListener(t, () => clearTimeout(press), { capture: true, passive: true });
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button > 0 || aside(e)) return;
  const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.isContentEditable) return;
  const h = a.getAttribute("href"); if (!h || /^(blob:|data:|mailto:|tel:|javascript:)/i.test(h)) return;
  if (h[0] === "#") { e.preventDefault(); let t = null; try { t = document.getElementById(decodeURIComponent(h.slice(1))); } catch {} if (t) t.scrollIntoView({ behavior: "smooth" }); else { const u = fromHash(h); if (u) nav(u); } return; }
  let x; try { x = new URL(h, ORIGIN + cur); } catch { return; }
  if (internal(x)) { e.preventDefault(); nav(x.pathname + x.search + x.hash); }
  else { a.target = "_blank"; a.rel = "noopener noreferrer"; }
});

const clone = o => o === undefined ? o : JSON.parse(JSON.stringify(o));

/* ---------- talking to Supabase ---------- */
const API = window.__ST.api, KEY = window.__ST.key, SK = "st_session";
let ses = null; try { ses = JSON.parse(localStorage.getItem(SK)); } catch {}
const keep = s => { ses = s; try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch {} };
window.addEventListener("storage", e => { if (e.key !== SK) return; const was = ses && ses.uid; try { ses = JSON.parse(e.newValue); } catch { ses = null; } if ((ses && ses.uid) !== was) changed(); });
const writes = window.__stWrites = { open: 0, failed: 0 };   // version.js waits for these before it refreshes
async function http(path, o, token) {
  if (!/rpc\/(rec_(create|update|delete)|pub_save|version_save|camp_join|people_link|friends_save|friend_set)|storage\//.test(path)) return ask(path, o, token);
  writes.open++; try { return await ask(path, o, token); } catch (e) { writes.failed++; throw e; } finally { writes.open--; }
}
async function ask(path, o, token) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), 30000); let r;
  try { r = await fetch(API + path, { ...o, signal: c.signal, headers: { apikey: KEY, ...(token ? { Authorization: "Bearer " + token } : {}), ...(o.body && !(o.body instanceof Blob) ? { "Content-Type": "application/json" } : {}), ...(o.headers || {}) } }); }
  catch { throw Object.assign(new Error("Couldn't reach the site's database. Check your connection and try again."), { offline: true }); }
  finally { clearTimeout(k); }
  const t = await r.text(); let b = null; try { b = t ? JSON.parse(t) : null; } catch { b = t; }
  if (!r.ok) throw Object.assign(new Error((b && (b.message || b.msg || b.error_description || b.error)) || "The database answered " + r.status), { status: r.status, code: b && b.code });
  return b;
}
const took = b => keep({ at: b.access_token, rt: b.refresh_token, ex: Date.now() + (b.expires_in || 3600) * 1000, uid: b.user && b.user.id });
let ren = null;
const locked = f => navigator.locks ? navigator.locks.request("st_refresh", f) : f();
async function token() {
  if (!ses) return null; if (ses.ex - Date.now() > 60000) return ses.at;
  ren = ren || locked(async () => {
    try { const s = JSON.parse(localStorage.getItem(SK)); if (s && s.ex - Date.now() > 60000) { ses = s; return s.at; } } catch {}
    try { took(await http("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: ses.rt }) })); return ses.at; }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { keep(null); toast("You've been signed out. Sign in again to carry on."); changed(); return null; } throw e; }
  }).finally(() => { ren = null; });
  return ren;
}
const rpc = async (fn, args) => http("/rest/v1/rpc/" + fn, { method: "POST", body: JSON.stringify(args || {}) }, await token());

/* ---------- who is looking ---------- */
let whoP = null;
const who = () => whoP = whoP || (async () => { if (!ses) return null; const m = await rpc("me"); if (!m) { keep(null); return null; } return m; })().catch(e => { whoP = null; throw e; });
const isOwner = async () => { try { const m = await who(); return !!m && m.role === "owner"; } catch { return false; } };
async function me() {
  const m = await who(); if (!m) throw new Error("Not signed in");
  return { id: m.role === "owner" ? OWNER_ID : m.id, email: m.username, full_name: m.name || m.username, role: m.role === "owner" ? "admin" : "user" };
}
function changed() { whoP = null; hid.clear(); fri.clear(); remount(); }

/* ---------- the owner's newer edits, laid over the site's files ---------- */
const baked = fetch("d/baked.json", { cache: "no-cache" }).then(r => r.json()).catch(() => ({ v: "0", t: "2026-01-01T00:00:00Z" }));
let edP = null;                                // entity -> Map(id -> row, or null when deleted)
const edits = () => edP = edP || (async () => {
  const b = await baked, r = await rpcAnon("pub_since", { p_after: b.t }), m = new Map();
  for (const x of r.rows) { if (!m.has(x.e)) m.set(x.e, new Map()); m.get(x.e).set(x.id, x.x ? null : { ...x.d, id: x.id }); }
  return m;
})().catch(e => { console.warn("Newest edits not loaded:", e.message); setTimeout(() => { edP = null; }, 5000); return null; });
const rpcAnon = (fn, args) => http("/rest/v1/rpc/" + fn, { method: "POST", body: JSON.stringify(args) }, null);
const hid = new Map();                         // full text of locked entries, owner only
const hidden = async E => { if (!await isOwner()) return new Map(); if (!hid.has(E)) hid.set(E, rpc("hidden_list", { p_e: E }).then(a => new Map(a.map(r => [r.id, r]))).catch(e => { hid.delete(E); throw e; })); return hid.get(E); };
const fri = new Map();                         // friends-only entries: the database gives them to the owner and approved accounts only
/* for the search at the top: what the files don't have yet. Entries edited since, and friends-only ones for those allowed, as the site shows them, and the ids of entries taken away */
window.__stNewer = async E => { const l = await overlay(E, []), shut = r => r.is_locked && !r.description, a = l.filter(r => !shut(r)), o = (await edits() || new Map()).get(E) || new Map(); return { rows: window.stNext ? await Promise.all(a.map(r => stNext.one(E, r.id, r))) : a, gone: [...[...o].filter(x => !x[1]).map(x => x[0]), ...l.filter(shut).map(r => r.id)] }; };
const friends = async E => {
  let m = null; try { m = ses && await who(); } catch {} if (!m || !(m.friend || m.role === "owner")) return new Map();
  if (!fri.has(E)) fri.set(E, rpc("friends_list", { p_e: E }).then(a => new Map(a.map(r => [r.id, r]))).catch(e => { fri.delete(E); console.warn("Friends-only entries not loaded:", e.message); return new Map(); }));
  return fri.get(E);
};
const friNext = new Map();                     // the same entries rewritten for the new rules: { id: changed fields }, fetched only while that switch is on
window.__stFriendsNext = async E => { if (!(await friends(E)).size) return {}; if (!friNext.has(E)) friNext.set(E, rpc("friends_next", { p_e: E }).catch(e => { friNext.delete(E); console.warn("New rules text not loaded:", e.message); return {}; })); return friNext.get(E); };
async function savePub(E, id, rec) {
  if (!await isOwner()) throw Object.assign(new Error("Only the site's owner can change this."), { status: 403 });
  const lock = rec && rec.is_locked, fr = await friends(E);
  if (rec && rec.friends_only && !lock) {
    await rpc("friends_save", { p_e: E, p_id: id, p_data: rec }); fr.set(id, rec); (await hidden(E)).delete(id);
    const m = await edits(); if (m) { if (!m.has(E)) m.set(E, new Map()); m.get(E).set(id, null); } return;
  }
  const show = rec ? lock ? stub(rec) : rec : null;
  await rpc("pub_save", { p_e: E, p_id: id, p_data: show, p_hidden: lock ? rec : null });
  const m = await edits(); if (m) { if (!m.has(E)) m.set(E, new Map()); m.get(E).set(id, show); }
  fr.delete(id); const h = await hidden(E); lock ? h.set(id, rec) : h.delete(id);
}

/* ---------- the site's own data files ---------- */
const files = new Map();
const file = p => { if (!files.has(p)) files.set(p, baked.then(b => fetch(p + "?v=" + b.v)).then(r => { if (!r.ok) throw new Error("Couldn't load " + p); return r.json(); }).catch(e => { files.delete(p); throw e; })); return files.get(p); };
const count = async E => ((await baked).shards || window.__ST.shards)[E] || 0;
const light = E => LIGHT.has(E) ? file(`d/${E}.json`) : full(E);
const fulls = new Map();
const full = E => { if (!fulls.has(E)) fulls.set(E, count(E).then(n => Promise.all(Array.from({ length: n }, (_, i) => file(`d/${E}.${i}.json`)))).then(a => a.flat()).catch(e => { fulls.delete(E); throw e; })); return fulls.get(E); };

async function overlay(E, base) {
  const [ed, h, fr] = await Promise.all([edits(), hidden(E), friends(E)]), o = ed && ed.get(E);
  if (!o && !h.size && !fr.size) return base;
  const m = new Map(base.map(r => [r.id, r]));
  if (o) for (const [k, v] of o) v ? m.set(k, v) : m.delete(k);
  for (const [k, v] of h) if (m.has(k)) m.set(k, v);
  for (const [k, v] of fr) m.set(k, v);
  return [...m.values()];
}
const page = () => loc.pathname.slice(1);
async function all(E, wantFull) { return overlay(E, PUB.has(E) ? await (wantFull ? full(E) : light(E)) : []); }

async function byId(E, id) {
  if (!PUB.has(E)) return (await rpc("rec_list", { p_e: E, p_q: { id } }))[0] || null;
  const [ed, h, fr] = await Promise.all([edits(), hidden(E), friends(E)]), o = ed && ed.get(E);
  if (fr.has(id)) return fr.get(id);
  if (o && o.has(id) && !o.get(id)) return null;
  if (h.has(id)) return h.get(id); if (o && o.has(id)) return o.get(id);
  if (!LIGHT.has(E)) return (await full(E)).find(r => r.id === id) || null;
  const l = (await light(E)).find(r => r.id === id); if (!l) return null;
  return l._s === undefined ? l : (await file(`d/${E}.${l._s}.json`)).find(r => r.id === id) || null;
}
/* entries that were merged into another one: d/moved.json sends old links and saved picks to the entry that was kept */
const moves = window.__stMoved = fetch("d/moved.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
const kept = async (E, id) => { const m = (await moves)[E]; return m && Object.hasOwn(m, id) ? m[id] : id; };
const val = v => typeof v === "string" ? v.toLowerCase() : v;
function order(a, sort) {
  const s = sort || "-created_date", d = s[0] === "-" ? -1 : 1, k = s.replace(/^[-+]/, "");
  return a.map((r, i) => [r, i]).sort(([x, i], [y, j]) => { const p = val(x[k]), q = val(y[k]); if (p == null || q == null) return p == null && q == null ? i - j : p == null ? 1 : -1; return p < q ? -d : p > q ? d : i - j; }).map(x => x[0]);
}
const strip = r => { const c = JSON.parse(JSON.stringify(r)); delete c._s; delete c._t; return c; };
const fin = (a, sort, lim, skip) => { a = order(a, sort); skip = skip || 0; return a.slice(skip, lim ? skip + lim : undefined).map(strip); };
const hit = (r, q) => Object.entries(q).every(([k, w]) => {
  if (k === "$or") return w.some(x => hit(r, x)); if (k === "$and") return w.every(x => hit(r, x)); const v = r[k];
  if (w && typeof w === "object" && !Array.isArray(w)) return Object.entries(w).every(([o, x]) => o === "$in" ? (Array.isArray(v) ? v.some(y => x.includes(y)) : x.includes(v)) : o === "$ne" ? v !== x : o === "$gte" ? v >= x : o === "$gt" ? v > x : o === "$lte" ? v <= x : o === "$lt" ? v < x : o === "$exists" ? (v !== undefined) === x : o === "$regex" ? new RegExp(x, w.$options || "").test(v || "") : true);
  return Array.isArray(v) && !Array.isArray(w) ? v.includes(w) : v === w || (v == null && w == null);
});
const cutIn = o => typeof o === "string" ? o.endsWith(MARK) : o && typeof o === "object" ? Object.values(o).some(cutIn) : false;
const STUB = ["id","name","cover_image","image_position","class_color","locked_message","content_type","is_locked","is_playtest","is_motif","is_prestige","is_traditional","is_extra","sort_order","created_date","updated_date"];
const stub = r => Object.fromEntries(STUB.filter(k => k in r).map(k => [k, r[k]]));
const hex = () => Date.now().toString(16).slice(-8).padStart(8, "0") + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");
const subs = new Map(); const emit = (E, type, data) => (subs.get(E) || []).forEach(f => { try { f({ type, id: data.id, data: strip(data) }); } catch (e) { console.error(e); } });
const now = () => new Date().toISOString().slice(0, -1) + "000";


const line = new Map();                        // saves to one entry go one after another
function serial(k, f) { const p = (line.get(k) || Promise.resolve()).catch(() => {}).then(f); line.set(k, p); p.catch(() => {}).finally(() => { if (line.get(k) === p) line.delete(k); }); return p; }
const plain = q => { const o = {}; for (const k in q) if (/^(id|created_by|\w+_id|user_email|entity_type|content_type)$/.test(k) && typeof q[k] === "string") o[k] = q[k]; return o; };
function people(E) {
  const api = {
    async list(sort, lim, skip) { return fin(await rpc("rec_list", { p_e: E }), sort, lim, skip); },
    async filter(q, sort, lim, skip) {
      q = q || {}; let a;
      if (q.$or) { const l = await Promise.all(q.$or.flatMap(x => Object.values(x).some(v => v && v.$in) ? Object.entries(x).flatMap(([k, v]) => v.$in.map(i => ({ [k]: i }))) : [x]).map(x => rpc("rec_list", { p_e: E, p_q: plain(x) }))); a = [...new Map(l.flat().map(r => [r.id, r])).values()]; }
      else a = await rpc("rec_list", { p_e: E, p_q: plain(q) });
      return fin(a.filter(r => hit(r, q)), sort, lim, skip);
    },
    async get(id) { const r = await byId(E, id); if (!r) throw Object.assign(new Error("Not found"), { status: 404 }); return r; },
    async create(d) { if (!ses) { signin(); throw new Error("Sign in to save this."); } const r = await rpc("rec_create", { p_e: E, p_id: hex(), p_data: clone(d) }); mine.add(r.id); emit(E, "create", r); return r; },
    async update(id, d) {
      return serial(E + id, async () => {
        let r; const m = await me().catch(() => null), k = Object.keys(d);
        if (E === "Campaign" && m && k.length === 1 && k[0] === "member_emails" && d.member_emails.includes(m.email)) r = await rpc("camp_join", { p_id: id }).catch(e => { toast(e.message); throw e; });
        else r = await rpc("rec_update", { p_e: E, p_id: id, p_patch: clone(d) });
        emit(E, "update", r); return r;
      });
    },
    async delete(id) { await rpc("rec_delete", { p_e: E, p_id: id }); emit(E, "delete", { id }); return { success: true }; },
    async bulkCreate(a) { const o = []; for (const d of a) o.push(await api.create(d)); return o; },
    async bulkUpdate(a) { const o = []; for (const d of a) o.push(await api.update(d.id, d)); return o; },
    async deleteMany(q) { const a = await api.filter(q); for (const r of a) await api.delete(r.id); return { deleted: a.length }; },
    async schema() { return {}; },
    subscribe(f) { if (!subs.has(E)) subs.set(E, new Set()); subs.get(E).add(f); return () => subs.get(E).delete(f); }
  };
  return api;
}
/* while a campaign is open, look every few seconds for what other players did */
const seen = new Map(); let looking = false;
setInterval(async () => {
  if (looking || document.hidden || page() !== "CampaignHome" || !ses) return;
  const id = new URLSearchParams(loc.search).get("id"); if (!id) return; looking = true;
  try {
    const [c] = await rpc("rec_list", { p_e: "Campaign", p_q: { id } });
    if (c) { const k = "c" + id; if (seen.has(k) && seen.get(k) !== c.updated_date) emit("Campaign", "update", c); seen.set(k, c.updated_date); }
    const l = await rpc("rec_list", { p_e: "DiceRollLog", p_q: { campaign_id: id } }), k = "d" + id, old = seen.get(k), nw = new Set(l.map(r => r.id));
    if (old) for (const r of order(l, "created_date")) if (!old.has(r.id) && !mine.has(r.id)) emit("DiceRollLog", "create", { ...r, campaign_id: id });
    seen.set(k, nw);
  } catch {} finally { looking = false; }
}, 6000);
const mine = new Set();

const nx = window.stNext || { rows: async (E, a) => a, one: async (E, id, r) => r, split: async (E, id, r, d) => d, fresh: () => ({}) };   // js/next.js: shows the current rules over the classic text, and keeps edits of the two apart
function entity(E) {
  if (!PUB.has(E) && E !== "VersionHistory") return people(E);
  const api = {
    async list(sort, lim, skip) { return fin(await nx.rows(E, await all(E, FULL_ROUTES.has(page()))), sort, lim, skip); },
    async filter(q, sort, lim, skip) {
      q = q || {};
      if (E === "VersionHistory") return !q.entity_id || !await isOwner() ? [] : fin(await rpc("hidden_list", { p_e: E, p_k: q.entity_id }), sort, lim, skip);
      if (typeof q.id === "string") q = { ...q, id: await kept(E, q.id) }; if (q.id && Array.isArray(q.id.$in)) q = { ...q, id: { ...q.id, $in: await Promise.all(q.id.$in.map(i => kept(E, i))) } };
      if (typeof q.id === "string" && Object.keys(q).length === 1) { const r = await nx.one(E, q.id, await byId(E, q.id)); return r ? [strip(r)] : []; }
      let a = (await nx.rows(E, await all(E, !LIGHT.has(E)))).filter(r => hit(r, q));
      if (LIGHT.has(E)) a = (await Promise.all(a.map(async r => r._t ? nx.one(E, r.id, await byId(E, r.id)) : r))).filter(Boolean);
      return fin(a, sort, lim, skip);
    },
    async get(id) { id = await kept(E, id); const r = await nx.one(E, id, await byId(E, id)); if (!r) throw Object.assign(new Error("Not found"), { status: 404 }); return strip(r); },
    async create(d) {
      if (cutIn(d)) throw new Error("Open this entry first, then copy it.");
      const t = now(), r = { ...nx.fresh(), ...clone(d), id: hex(), created_date: t, updated_date: t }; delete r.created_by; delete r.created_by_id;
      if (E === "VersionHistory") { if (await isOwner()) await rpc("version_save", { p_id: r.id, p_k: r.entity_id, p_data: r }); return r; }
      await savePub(E, r.id, r); emit(E, "create", r); return strip(r);
    },
    async update(id, d) {
      return serial(E + id, async () => {
        const r = await byId(E, id); if (!r) throw Object.assign(new Error("Not found"), { status: 404 });
        let p = clone(d); delete p.id;
        if (cutIn(p)) { const l = (await light(E)).find(x => x.id === id) || {}; for (const k in p) if (cutIn(p[k])) { if (JSON.stringify(p[k]) === JSON.stringify(l[k])) delete p[k]; else throw new Error("Open this entry to edit it."); } }
        p = await nx.split(E, id, r, p); const n = { ...strip(r), ...p, updated_date: now() };
        if (!await edits()) throw new Error("The newest edits haven't loaded yet, so nothing was saved. Try again in a few seconds.");
        await savePub(E, id, n); const o = await nx.one(E, id, n); emit(E, "update", o); return strip(o);
      });
    },
    async delete(id) { await savePub(E, id, null); emit(E, "delete", { id }); return { success: true }; },
    async bulkCreate(a) { const o = []; for (const d of a) o.push(await api.create(d)); return o; },
    async bulkUpdate(a) { const o = []; for (const d of a) o.push(await api.update(d.id, d)); return o; },
    async deleteMany(q) { const a = await api.filter(q); for (const r of a) await api.delete(r.id); return { deleted: a.length }; },
    async schema() { return {}; },
    subscribe(f) { if (!subs.has(E)) subs.set(E, new Set()); subs.get(E).add(f); return () => subs.get(E).delete(f); }
  };
  return api;
}
const ents = {}; const entities = new Proxy({}, { get: (_, E) => typeof E === "string" ? (ents[E] = ents[E] || entity(E)) : undefined });


/* ---------- pictures people add ---------- */
async function shrink(f) {                     // at most 1600 px across, as WebP
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return f;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)); if (k === 1 && f.size < 400000) return f;
    const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    const o = await new Promise(r => c.toBlob(r, "image/webp", .86)); return o && o.type === "image/webp" && o.size < f.size ? o : f;
  } catch { return f; }
}
async function UploadFile({ file: f }) {
  const m = await who(); if (!m) { signin(); throw new Error("Sign in to add pictures."); }
  const b = await shrink(f), x = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "application/pdf": "pdf", "text/plain": "txt" }[b.type];
  if (!x) throw new Error("That kind of file can't be added. Use a PNG, JPG, WebP or GIF.");
  if (b.size > 5242880) throw new Error("That file is over 5 MB.");
  const n = `${m.id}/${hex()}.${x}`;
  await http("/storage/v1/object/pics/" + n, { method: "POST", body: new Blob([b], { type: b.type }), headers: { "Content-Type": b.type, "cache-control": "max-age=31536000" } }, await token());
  return { file_url: `${API}/storage/v1/object/public/pics/${n}` };
}
const noAI = async () => { throw new Error("The AI import tools aren't connected on this site. Type or paste the entry into the editor instead."); };
const functions = { async invoke(n, a) {
  if (n === "checkCredits") return { data: { allowed: true } };
  if (n === "getCreditCode") return { data: {} };
  if (n === "fetchBlobContent") return { data: { content: await (await fetch(a.url)).text() } };
  return noAI();
} };

/* ---------- signing in ---------- */
const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p || {}); e.append(...k); return e; };
const mail = u => u + "@players.silvertales.app";   // only a key for the database: nothing is ever sent there
const login = async (u, p) => took(await http("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: mail(u), password: p }) }));
const account = (o, t) => http("/functions/v1/account", { method: "POST", body: JSON.stringify(o) }, t);
function sheet(title, ...body) {
  const d = el("dialog", { className: "__dlg" }), x = el("button", { type: "button", className: "__x", textContent: "×", onclick: () => d.close() }); x.setAttribute("aria-label", "Close");
  d.append(x, el("h2", { textContent: title }), ...body); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); return d;
}
const field = (label, p) => { const i = el("input", { required: true, ...p }); return [el("label", { className: "__f" }, label, i), i]; };
function signin(mode) {
  if (document.querySelector("dialog.__auth")) return;
  let up = mode === "up"; const [ul, u] = field("Username", { autocomplete: "username", autocapitalize: "none", spellcheck: false, pattern: "[A-Za-z0-9_\\-]{3,24}", title: "3 to 24 letters, numbers, - or _" });
  const [pl, p] = field("Password", { type: "password", minLength: 8 }), err = el("p", { className: "__err" }), ok = el("button", { type: "submit", className: "ok" }), sw = el("button", { type: "button", className: "__sw" }), note = el("p", { className: "__note" });
  const f = el("form", {}, ul, pl, note, err, ok, sw), d = sheet("", f), h = d.querySelector("h2"); d.classList.add("__auth"); err.setAttribute("role", "alert");
  const draw = () => { h.textContent = up ? "Create your account" : "Sign in"; ok.textContent = up ? "Create account" : "Sign in"; sw.textContent = up ? "I already have an account" : "I'm new here, create an account"; p.autocomplete = up ? "new-password" : "current-password"; note.textContent = up ? "No email needed. Pick a password of at least 8 characters that you don't use anywhere else, and keep it safe." : ""; err.textContent = ""; };
  sw.onclick = () => { up = !up; draw(); }; draw(); u.focus();
  f.onsubmit = async e => {
    e.preventDefault(); const n = u.value.trim().toLowerCase(); ok.disabled = true; err.textContent = "";
    try { if (up) await account({ do: "signup", username: n, password: p.value }); await login(n, p.value); d.close(); changed(); }
    catch (x) { err.textContent = x.code === "invalid_credentials" || /invalid login/i.test(x.message) ? "That username and password don't match." : x.message; ok.disabled = false; }
  };
}
window.__stAccount = {
  signedIn: () => !!ses, signin: () => signin(),
  password() {
    const [al, a] = field("New password", { type: "password", minLength: 8, autocomplete: "new-password" }), err = el("p", { className: "__err" }), ok = el("button", { type: "submit", className: "ok", textContent: "Change password" }), f = el("form", {}, al, err, ok), d = sheet("Change password", f);
    f.onsubmit = async e => { e.preventDefault(); ok.disabled = true; try { await http("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: a.value }) }, await token()); d.close(); toast("Password changed."); } catch (x) { err.textContent = x.message; ok.disabled = false; } };
  },
  async people() {
    let p; try { p = await rpc("people"); } catch (e) { return toast(e.message); } if (!p) return;
    const box = el("div", { className: "__ppl" }), d = sheet("Players", box);
    const acc = p.accounts, by = new Map(acc.map(a => [a.id, a]));
    // friends: pick a username, and that account can read everything friends-only
    const players = acc.filter(a => a.role !== "owner"), list = el("div"), opts = el("datalist", { id: "__fr" }), err = el("p", { className: "__err" }), add = el("button", { type: "submit", className: "ok", textContent: "Add friend" });
    const [fl, fi] = field("Friend's username", { autocomplete: "off", autocapitalize: "none", spellcheck: false }); fi.setAttribute("list", "__fr");
    const set = async (a, on) => { await rpc("friend_set", { p_user: a.id, p_on: on }); a.friend = on; draw(); toast(on ? `${a.username} can see everything now. If they have the site open, they need to refresh it.` : `${a.username} can't see your friends-only content any more.`); };
    const draw = () => {
      const f = players.filter(a => a.friend); opts.replaceChildren(...players.filter(a => !a.friend).map(a => el("option", { value: a.username })));
      list.replaceChildren(...f.map(a => { const b = el("button", { type: "button", textContent: "Remove" }); b.setAttribute("aria-label", "Remove " + a.username); b.onclick = async () => { b.disabled = true; try { await set(a, false); } catch (e) { toast(e.message); b.disabled = false; } }; return el("div", { className: "__row" }, el("span", {}, a.username, el("small", { textContent: "Sees everything" })), b); }));
      if (!f.length) list.append(el("p", { className: "__note", textContent: "No friends added yet." }));
    };
    const form = el("form", { className: "__fadd" }, fl, add, opts); draw();
    form.onsubmit = async e => {
      e.preventDefault(); err.textContent = ""; const n = fi.value.trim().replace(/^@/, "").toLowerCase(), a = acc.find(x => x.username.toLowerCase() === n); if (!n) return;
      if (!a) { err.textContent = `Nobody has signed up as "${n}" yet. Ask them to create an account first.`; return; }
      if (a.role === "owner") { err.textContent = "That's you. You already see everything."; return; }
      if (a.friend) { err.textContent = `${a.username} is already a friend.`; return; }
      add.disabled = true; try { await set(a, true); fi.value = ""; } catch (x) { err.textContent = x.message; } add.disabled = false;
    };
    box.append(el("h3", { textContent: "Friends" }), el("p", { className: "__note", textContent: "Friends see everything on the site, including the books only you can see otherwise. Other players and visitors don't." }), form, err, list);
    box.append(el("h3", { textContent: "Accounts" }), ...acc.map(a => { const b = el("button", { type: "button", textContent: "Reset password" });
      b.onclick = async () => { const w = await dialog(`New password for ${a.username} (at least 8 characters). Tell them yourself.`, true, ""); if (!w) return; try { await account({ do: "reset", user: a.id, password: w }, await token()); toast("Password changed for " + a.username + "."); } catch (e) { toast(e.message); } };
      return el("div", { className: "__row" }, el("span", {}, `${a.username}${a.role === "owner" ? " (you)" : ""} · ${a.characters} character${a.characters === 1 ? "" : "s"}`), ...(a.role === "owner" ? [] : [b])); }));
    const old = p.old.filter(o => !o.user_id), done = p.old.filter(o => o.user_id);
    if (old.length) box.append(el("h3", { textContent: "Players from the old site" }), el("p", { className: "__note", textContent: "Once someone has made an account here, pick it to give them back their characters. Check it's really them first." }));
    for (const o of old) {
      const s = el("select", {}, el("option", { value: "", textContent: "Give to…" }), ...acc.map(a => el("option", { value: a.id, textContent: a.username }))); s.setAttribute("aria-label", "Give " + o.email + "'s things to");
      s.onchange = async () => { const a = by.get(s.value); if (!a) return; if (!await dialog(`Give everything ${o.email} made to ${a.username}? You can't undo this here.`)) { s.value = ""; return; } try { await rpc("people_link", { p_label: o.label, p_user: a.id }); d.close(); toast("Done. " + a.username + " has their characters back."); window.__stAccount.people(); } catch (e) { toast(e.message); } };
      box.append(el("div", { className: "__row" }, el("span", {}, o.email, el("small", { textContent: o.characters.length ? o.characters.join(", ") : "No characters" })), s));
    }
    if (done.length) box.append(el("h3", { textContent: "Already given back" }), ...done.map(o => el("div", { className: "__row" }, el("span", { textContent: `${o.email} → ${(by.get(o.user_id) || {}).username || "?"}` }))));
  }
};
window.__stClient = {
  entities, functions,
  integrations: { Core: { UploadFile, InvokeLLM: noAI, async SendEmail() { throw new Error("Sending email isn't available on this site."); } } },
  auth: { me, async isAuthenticated() { try { await me(); return true; } catch { return false; } },
    async updateMe(d) { if (d.full_name) await rpc("me_name", { p_name: d.full_name }); whoP = null; return me(); },
    redirectToLogin: () => signin(), async logout() { const t = await token().catch(() => null); keep(null); if (t) http("/auth/v1/logout?scope=local", { method: "POST" }, t).catch(() => {}); changed(); }, setToken() {} },
  appLogs: { logUserInApp: async () => {} }, users: {}, cleanup() {}
};
window.__stDebug = { rpc, full, light, edits };
})();
