/* The "New rules" preview. window.stRules() says "now" or "next": one choice for this device, "now" unless someone turns
   it on. The owner sees a button in the header; anyone else turns it on with the owner's link (?rules=next).
   With it on, the lists and pages show d/next.json (rules pages) and d/next-<Kind>.json (rewritten entries), both built by
   tools/next.py from next/, over the current text, and
   equipment is converted while it is shown. Nothing here is ever saved, and editors always get the current text. */
(() => {
const KEY = "st_rules", H = document.documentElement, S = "◆", RAW = /Edit$|^(BulkEdit|Export|CharacterSheet|CharacterBuilder|AdminDashboard|ContentLinkAuditor|EntityConnections|DraftManager)$/;
let on = false; try { on = localStorage.getItem(KEY) === "next"; } catch {}
try { const u = new URL(location.href), q = u.searchParams.get("rules"); if (q === "next" || q === "now") { on = q === "next"; localStorage.setItem(KEY, q); u.searchParams.delete("rules"); history.replaceState(history.state, "", u); } } catch {}
window.stRules = () => on ? "next" : "now";
const page = () => ((window.__vwin && __vwin.location.pathname) || "/").slice(1) || "Home", active = () => on && !RAW.test(page());

/* ---------- the data ---------- */
let got = null; const START = { id: "" }, kinds = new Map();
const load = () => got || (got = fetch("d/next.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The new rules didn't load."); return r.json(); }).then(d => { d.byId = new Map(d.rules.map(r => [r.id, r])); d.gone = new Set(d.hide); d.has = {}; for (const E in d.ids) d.has[E] = new Set(d.ids[E]); d.entries = {}; d.fr = {}; OPT = d.options; START.id = d.rules[0].id; return d; }).catch(e => { got = null; throw e; }));

/* the rewritten entries of one kind, fetched the first time a page needs them */
const kind = (d, E) => !d.has[E] ? Promise.resolve() : kinds.get(E) || (kinds.set(E, fetch(`d/next-${E}.json`, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The new rules didn't load."); return r.json(); }).then(x => { d.entries[E] = x; }).catch(e => { kinds.delete(E); throw e; })), kinds.get(E));

/* the broad heritages and the Callings: entries that only the new rules have. The older ones they gather are marked as Library */
let freshP = null; const fresh = (d, E) => !d.library[E] ? Promise.resolve() : freshP || (freshP = fetch("d/next-new.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The new rules didn't load."); return r.json(); }).then(x => { d.fresh = x; }).catch(e => { freshP = null; throw e; }));
const shelf = (d, E, r) => { const k = d.library[E] && d.library[E][r.id]; return k ? { ...r, library: k } : r; };

/* friends-only entries have their rewritten text in the database too, for the same people */
const own = async (d, E) => { d.fr[E] = window.__stFriendsNext ? await __stFriendsNext(E) : {}; };

/* ---------- which rules this group uses ----------
   Only what differs from the start is kept, on this device. stOptional() gives { id: true or false } for every rule, or null with the preview off. */
let OPT = [], mine = {}; const OK = "st_opt"; const readOpt = () => { try { mine = JSON.parse(localStorage.getItem(OK)) || {}; } catch { mine = {}; } }; readOpt();
try { const u = new URL(location.href), q = u.searchParams.get("use"); if (q !== null) { mine = Object.fromEntries(q.split(".").filter(Boolean).map(x => x[0] === "-" ? [x.slice(1), false] : [x, true])); localStorage.setItem(OK, JSON.stringify(mine)); u.searchParams.delete("use"); history.replaceState(history.state, "", u); } } catch {}
const uses = () => { const u = Object.fromEntries(OPT.map(o => [o.id, mine[o.id] === undefined ? o.on : !!mine[o.id]])); for (const o of OPT) if (u[o.id] && !o.on) for (const x of o.rep) u[x] = false; return u; };
const by = o => OPT.find(x => !x.on && x.rep.includes(o.id) && uses()[x.id]);     // the rule that stands in for this one
window.stOptional = () => on ? uses() : null;
function keep(m) { for (const o of OPT) if (m[o.id] === o.on) delete m[o.id]; mine = m; try { localStorage.setItem(OK, JSON.stringify(m)); } catch {} dispatchEvent(new CustomEvent("st_rules", { detail: stRules() })); draw(); }
function choose(id, v) {
  const m = { ...mine, [id]: v }, o = OPT.find(x => x.id === id), said = [], name = x => (OPT.find(y => y.id === x) || {}).n, was = uses();
  if (v) { for (const x of o.not) if (was[x]) { m[x] = false; said.push(name(x) + " is now off, because the two can't be used together."); } for (const x of o.needs) if (!was[x]) { m[x] = true; said.push(name(x) + " is now on, because this rule needs it."); } if (!o.on) for (const x of o.rep) if (was[x]) said.push("It takes the place of " + name(x) + "."); if (o.on) for (const x of OPT) if (!x.on && x.rep.includes(id) && was[x.id]) { m[x.id] = false; said.push(x.n + " is now off, because it took the place of this rule."); } }
  else for (const x of OPT) if (x.needs.includes(id) && was[x.id]) { m[x.id] = false; said.push(x.n + " is now off too, because it needs this rule."); }
  keep(m); return said.join(" ");
}
const changed = () => OPT.filter(o => uses()[o.id] !== o.on && !(o.on && by(o)));
const link = () => { const q = Object.entries(mine).map(([k, v]) => (v ? "" : "-") + k).join("."); return location.origin + location.pathname + "?rules=next" + (q ? "&use=" + q : ""); };
const WAYS = [["Easy and quick", { slots: false, flank: false, supply: false, milestones: true, themes: true }], ["The full game", {}], ["Grim and dangerous", { trust: false, injuries: true, weekrest: true, usage: true }]];
function rules() {     // the switches on "Which Rules You Use", and the line on each page a choice changes
  const R = document.querySelector("main .rule-content"); if (!R) return; const list = R.querySelectorAll(".nx-sw"), u = uses(), id = new URLSearchParams(__vwin.location.search).get("id");
  for (const li of list) {
    const o = OPT.find(x => li.classList.contains("nx-o-" + x.id)); if (!o) continue; let b = li.querySelector("button");
    if (!b) { b = el("button", { type: "button", onclick: () => { const t = choose(o.id, !uses()[o.id]); const s = document.getElementById("nx-said"); if (s) s.textContent = o.n + (uses()[o.id] ? " is on. " : " is off. ") + t; } }); b.setAttribute("role", "switch"); b.setAttribute("aria-label", o.n); li.append(b); }
    if (b.getAttribute("aria-checked") !== String(u[o.id])) b.setAttribute("aria-checked", u[o.id]); const w = o.on && !u[o.id] && by(o), t = w ? w.n + " takes its place." : ""; let n = li.querySelector(".nx-by"); if (t && !n) li.append(n = el("span", { className: "nx-by" })); if (n && n.textContent !== t) n.textContent = t;
  }
  if (list.length && !R.querySelector("#nx-ways")) {
    const box = el("div", { id: "nx-ways" }), said = el("p", { id: "nx-said" }); said.setAttribute("role", "status");
    for (const [n, m] of WAYS) box.append(el("button", { type: "button", textContent: n, onclick: () => { keep(Object.fromEntries(Object.entries(m).filter(([k]) => OPT.some(o => o.id === k)))); said.textContent = n + ": your rules are set."; } }));
    const c = el("button", { type: "button", textContent: "Copy the link with these rules", onclick: async () => { try { await navigator.clipboard.writeText(link()); said.textContent = "Copied. Anyone who opens it gets the same rules."; } catch { said.replaceChildren(el("input", { value: link(), readOnly: true })); } } }); box.append(c);
    list[0].parentElement.previousElementSibling.before(box, said);
  }
  const want = changed().filter(o => o.pages.includes(id)), sig = want.map(o => o.id).join(), old = R.querySelector(".nx-house"); if ((old ? old.dataset.s : "") === sig) return; if (old) old.remove(); if (!want.length) return;
  const h = el("div", { className: "nx-house" }, el("p", { className: "t", textContent: "Your group plays this differently" }), el("ul", {}, ...want.map(o => el("li", {}, el("strong", { textContent: o.n + (o.on ? " is off. " : ". ") }), o.house)))); h.dataset.s = sig; const at = R.querySelector(".nx-badge"); at ? at.after(h) : R.prepend(h);
}

/* ---------- reading older gear with the new numbers ---------- */
const COND = "blinded|charmed|deafened|frightened|grappled|restrained|poisoned(?!, frozen)|stunned|paralyzed|petrified|unconscious|incapacitated|slowed|confused|rattled|doomed|bloodied";
const sp = n => { const k = Math.max(1, Math.round(n / 5)); return k + (k === 1 ? " Space" : " Spaces"); };
const LENGTH = "(?! ?(?:\\/|long|tall|wide|deep|high|thick|across|in diameter|of (?!you\\b|it\\b|the\\b|a\\b|an\\b|that\\b|them\\b|each\\b|your\\b|movement\\b)))";
function coins(s, text) {
  return s.replace(/(\d[\d,]*(?:\.\d+)?)\s?(pp|gp|sp|cp)\b/g, (m, n, u) => u === "cp" ? text ? +n.replace(/,/g, "") / 10 + " cp" : (() => { const v = +n.replace(/,/g, ""); return v % 10 ? v === 1 ? "10 for 1 cp" : v === 2 ? "5 for 1 cp" : v === 5 ? "2 for 1 cp" : `10 for ${v} cp` : v / 10 + " cp"; })() : n + " " + { pp: "gp", gp: "sp", sp: "cp" }[u])
    .replace(/(\d[\d,]*) (platinum|gold|silver)\b/g, (m, n, u) => n + " " + { platinum: "gold", gold: "silver", silver: "copper" }[u]);
}
function words(s) {
  return coins(s, 1)
    .replace(/\b(\d+) ?(?:ft\.|feet) ?\/ ?(\d+) ?mph/g, (m, n, v) => `${sp(n)} / ${v} mph`).replace(/\b(\d+)-ft\. radius/g, (m, n) => sp(n).replace(/ Spaces?/, "-Space") + " radius").replace(/\b(\d+)-foot by (\d+)-foot space/g, (m, a, b) => `space of ${a / 5} by ${b / 5} Spaces`)
    .replace(/\b([2-9]\d\d|1[6-9]\d)\/[\d,]+ ft\./g, (m, n) => sp(n)).replace(/\bAs an action\b/g, "For 2 AP").replace(/\bAs a bonus action\b/g, "For 1 AP").replace(/\bas an Interact action\b/g, "for 2 AP").replace(/\bshort or long rest\b/g, "Short or Long Rest")
    .replace(/\b(\d+)-foot-radius,? (\d+)-foot(?:-high|-tall)? cylinder/g, (m, r, h) => `Burst ${r / 5}, ${sp(h)} high`)
    .replace(/\b(\d+)-foot-radius(?: sphere)?/g, (m, r) => r % 5 ? m : "Burst " + r / 5)
    .replace(/\b(\d+)-foot radius/g, (m, r) => r % 5 ? m : sp(r).replace(/ Spaces?/, "-Space") + " radius")
    .replace(/\b(\d+)-foot(?:-long)? cone/g, (m, r) => r % 5 ? m : "Cone " + r / 5)
    .replace(/\b(\d+)-foot cube/g, (m, r) => r % 5 ? m : "Cube " + r / 5)
    .replace(/\b(\d+)-foot(?:-| )square/g, (m, r) => r % 5 ? m : `${r / 5}-Space square`)
    .replace(/\b(\d+)\/(\d+)( (?:feet|ft\.))/g, (m, a, b) => { const n = Math.min(20, Math.round(a / 5)), x = Math.min(20, n * 2); return x > n ? `${n} Spaces, or ${x} with Disadvantage` : n + " Spaces"; })
    .replace(new RegExp(`(?<![\\d,.])(\\d{1,3})( |&nbsp;)(?:feet|foot|ft\\.)(?![\\w-])${LENGTH}`, "g"), (m, n, g) => n % 5 ? m : sp(n).replace(" ", g))
    .replace(/\b(takes?|requires?) an action\b/g, (m, v) => (/s$/.test(v) ? "costs" : "cost") + " 2 AP").replace(/\b(takes?|requires?) a bonus action\b/g, (m, v) => (/s$/.test(v) ? "costs" : "cost") + " 1 AP")
    .replace(/\bwhich takes 2 actions\b/g, "which costs 4 AP over two turns").replace(/\b2 actions\b/g, "4 AP")
    .replace(/\btake the (?:Dash|dash) action as a bonus action\b/g, "Move once each turn for no AP").replace(/\btake the (?:Hide|hide) action as a bonus action\b/g, "Hide once each turn for no AP").replace(/\btake the (?:Hide|hide) action\b/g, "Hide")
    .replace(/\b(can|may|you|to) (?:use|spend|take) (?:a|your) bonus action to\b/g, "$1 spend 1 AP to").replace(/\b(can|may|you|to) (?:use|spend|take) (?:an|your|its|their) action to\b/g, "$1 spend 2 AP to")
    .replace(/\bby (?:using|spending) (?:its|an|your|their) action to\b/g, "by spending 2 AP to").replace(/\buntil an action is (?:spent|used)\b/g, "until someone spends 2 AP").replace(/\buntil 4 AP are (?:spent|used)\b/g, "until someone spends 4 AP over two turns")
    .replace(/\bas an? (?:interact )?action\b/g, "for 2 AP").replace(/\bas a bonus action\b/g, "for 1 AP").replace(/\bwithout using an action\b/g, "for no AP").replace(/\b(?:a|your) bonus action\b/g, "1 AP").replace(/\buse your reaction\b/g, "use your Reaction")
    .replace(/\badvantage\b/g, "Advantage").replace(/\bdisadvantage\b/g, "Disadvantage").replace(/\bexpertise di(e|ce)\b/g, "Expertise Di$1").replace(/\bproficiency bonus\b/g, "Proficiency Bonus").replace(/\b(short|long) rests?\b/g, m => m.replace(/\b\w/g, c => c.toUpperCase())).replace(/\bdifficult terrain\b/g, "Difficult Terrain").replace(/\bcritical hit\b/g, "Critical Hit")
    .replace(new RegExp(`\\b(?:${COND})\\b`, "g"), c => c[0].toUpperCase() + c.slice(1)).replace(/\b(knocked|falls?|fall|land|lands|is|are) prone\b/g, "$1 Prone");
}
const conv = html => String(html || "").replace(/(\d) ?<\/(strong|b)>( ?)(feet|foot)\b/g, "$1 $4</$2>").split(/(<[^>]*>)/).map((x, i) => i % 2 ? x : words(x)).join("");
const LIVING = /^(Vehicle|Pet|Follower|Mount|Construct Companion|Siege Weapon|Services|Egg)$/;
const slots = r => { if (LIVING.test(r.type || "")) return null; const w = +r.weight || 0; return w < 1 ? 0 : w <= 10 ? 1 : w <= 30 ? 2 : Math.ceil(w / 10); };
const cost = html => { const t = String(html || ""), m = /\b(?:for|spends?|spending|costs?) ([1-4]) AP\b/.exec(t); return m ? Math.min(3, +m[1]) : /\buse your Reaction\b/.test(t) ? "reaction" : undefined; };
function gear(r) {
  const o = { ...r, cost: coins(String(r.cost || "")), slots: slots(r), nx: 1 };
  if (r.description) o.description = conv(r.description); if (Array.isArray(r.variants)) o.variants = r.variants.map(v => ({ ...v, cost: v.cost && coins(String(v.cost)), description: v.description && conv(v.description), slots: v.weight > 0 ? slots({ ...v, type: r.type }) : null }));
  const ap = cost(o.description); if (ap !== undefined) o.ap = ap; return o;
}
const SIGN = { 0: "○", 1: "◆", 2: "◆◆", 3: "◆◆◆", reaction: "↺" }, money = x => typeof x === "string" ? coins(x, 1) : Array.isArray(x) ? x.map(money) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, money(v)])) : x;
function one(d, E, r) {
  if (!r || r.nx) return r;
  const f = r.friends_only && d.fr[E] && d.fr[E][r.id];
  if (E === "MundaneEquipment") return f ? { ...r, ...f, nx: 1 } : gear(r); if (E === "MagicItem") r = { ...r, ...(r.cost ? { cost: coins(String(r.cost)) } : {}), ...(Array.isArray(r.variants) ? { variants: r.variants.map(v => v.cost ? { ...v, cost: coins(String(v.cost)) } : v) } : {}) };
  if (E === "Monster" && r.encounters && (f || !r.friends_only)) r = { ...r, encounters: money(r.encounters) };
  if (r._t && d.has[E] && d.has[E].has(r.id) && !r.friends_only) return { ...(E === "Class" ? { ...r, power: d.power[r.id] || "none" } : r), nx: 1 };
  let p = r.friends_only ? f && { ...f, nx: 1 } : d.entries[E] && d.entries[E][r.id]; if (E === "Class") r = { ...r, power: d.power[r.id] || "none" };
  if (!p) return r; p = { ...r, ...p }; if (E === "Monster" && Array.isArray(p.actions)) p.actions = p.actions.map(a => ({ ...a, name: a.ap === undefined || a.ap === null || /[◆↺○]/.test(a.name) ? a.name : `${a.name} ${SIGN[a.ap] || ""}`.trim() })); return p;
}
window.stNext = {
  async rows(E, a) { if (!active()) return a; const d = await load(); await fresh(d, E); if (!a.every(r => r._t)) await kind(d, E); if (a.some(r => r.friends_only)) await own(d, E); a = a.map(r => one(d, E, r)); return E === "Rule" ? [...d.rules, ...a.filter(r => !d.gone.has(r.id))] : d.library[E] ? [...Object.values(d.fresh[E]), ...a.map(r => shelf(d, E, r))] : a; },
  async one(E, id, r) { if (!active()) return r; const d = await load(); if (E === "Class" && r && d.front[id]) r = { ...r, front: d.front[id] }; if (!r && d.library[E]) { await fresh(d, E); if (d.fresh[E][id]) return d.fresh[E][id]; } if (d.has[E] && d.has[E].has(id)) await kind(d, E); if (r && r.friends_only) await own(d, E); return E === "Rule" && d.byId.get(id) || one(d, E, r); },
  extra: async E => { if (!on) return []; const d = await load(); if (d.library[E]) { await fresh(d, E); return Object.values(d.fresh[E]).map(r => ({ ...r, summary: r.summary + (r.was ? " Includes " + r.was + "." : "") })); } return E === "Rule" ? d.rules : /^(Spell|Feat|PsionicPower|MartialKnack)$/.test(E) && d.has[E] ? (await kind(d, E), Object.values(d.entries[E])) : []; }, hidden: async () => on ? (await load()).gone : new Set(), conv, coins,
  /* for the character pages, which show the new text beside the saved one: { Kind: { id: entry } }, plus class kinds and ready-made origins */
  async entries(E) { const d = await load(); if (E.length) await fresh(d, "Heritage"); await Promise.all(E.flatMap(k => [kind(d, k), own(d, k)])); return { entries: Object.fromEntries(E.map(k => [k, { ...d.entries[k], ...d.fr[k] }])), power: d.power, bundles: d.bundles, library: d.library, fresh: d.fresh }; },
  async broad() { const d = await load(); await fresh(d, "Heritage"); return d.fresh; },
  /* role and routine at the top of a monster */
  top(m) { const e = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); if (!m.nx || !m.role) return ""; return `<div class="nx-role"><p><b>${e(m.role)}</b>${m.guardian ? " <span>Has opportunity attacks ↺</span>" : ""}${m.initiative_score ? ` <span>Initiative score ${e(m.initiative_score)}</span>` : ""}</p>${Array.isArray(m.routine) && m.routine.length ? "<dl>" + m.routine.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${v}</dd></div>`).join("") + "</dl>" : ""}</div>`; }
};

/* ---------- the switch ---------- */
const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
function turn(v) {
  if (v === on) return; on = v; try { localStorage.setItem(KEY, v ? "next" : "now"); } catch {}
  dispatchEvent(new CustomEvent("st_rules", { detail: stRules() })); dispatchEvent(new Event("__st_remount")); draw();
}
addEventListener("storage", e => { if (e.key === OK) { readOpt(); keep({ ...mine }); } if (e.key === KEY && (e.newValue === "next") !== on) turn(e.newValue === "next"); });
const go = () => load().then(() => { __vwin.location.href = "/RuleDetail?id=" + START.id; }).catch(e => __alert(e.message));
function open() {
  if (document.querySelector("dialog.nx-dlg")) return;
  const d = el("dialog", { className: "nx-dlg" }), x = el("button", { type: "button", className: "x", textContent: "Close", onclick: () => d.close() });
  const main = el("button", { type: "button", className: "nx-main", textContent: on ? "Turn the new rules off" : "Turn the new rules on", onclick: () => { d.close(); const w = !on; turn(w); if (w) go(); } });
  const copy = el("button", { type: "button", textContent: "Copy the link for your group", onclick: async () => { try { await navigator.clipboard.writeText(link()); copy.textContent = "Copied"; } catch { copy.replaceWith(el("input", { value: link(), readOnly: true })); } } });
  d.append(el("div", { className: "h" }, el("h2", { textContent: "New rules preview", id: "nx-h" }), x),
    el("p", { textContent: on ? "You're reading the site with the new rules." : "Read the site with the new rules: 3 Action Points a turn, Spaces, Mana, silver prices and weapons for every score." }),
    el("ul", {}, el("li", { textContent: "The Start Here page lists what is converted so far." }), el("li", { textContent: "Pages that aren't converted yet keep their current text, with a note on how to read it." }), el("li", { textContent: "This only changes what you see on this device. Nothing saved is changed." })),
    el("div", { className: "b" }, main, copy), el("p", { className: "n", textContent: "Anyone who opens that link sees the new rules on their own device, with the same optional rules as you, until they turn them off." }));
  d.setAttribute("aria-labelledby", "nx-h"); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { d.remove(); const b = document.getElementById("nx-b"); b && b.focus(); }; document.body.append(d); d.showModal();
}
let owner = false; const ask = () => window.__stClient && __stClient.auth.me().then(m => m.role === "admin", () => false).then(v => { if (v !== owner) { owner = v; draw(); } });
/* pages whose text is already converted, and the one-line key for the rest */
const OWN = /^(Home|Rules|MundaneEquipment|Equipment|MundaneEquipmentDetail|Characters|CharacterSheet|CharacterBuilder|Campaigns|Campaign\w+|PatchNotes|MyFavorites|Suggestions|Suggestion\w+)?$/;
let bar = null, sig = "";
async function note() {
  const p = page(), id = new URLSearchParams(__vwin.location.search).get("id"), E = ((p.match(/^(\w+)Detail$/) || [])[1] || "").replace(/^Power$/, "PsionicPower");
  if (OWN.test(p)) return ""; const d = await load(); if (E === "Rule" && d.byId.has(id) || E && d.has[E] && d.has[E].has(id)) return "nx"; if (d.library[E]) { await fresh(d, E); if (d.fresh[E][id]) return "nx"; } if (E && window.__stFriendsNext) { await own(d, E); if (d.fr[E][id]) return "nx"; } return /Detail$/.test(p) ? "old" : "";
}
async function draw() {
  H.toggleAttribute("data-nx", on);
  const s = document.querySelector("header .lucide-search"), near = document.getElementById("st-aa") || s && s.closest("button"); let b = document.getElementById("nx-b");
  if (near && (on || owner)) { if (!b) { b = el("button", { type: "button", id: "nx-b", title: "New rules preview", onclick: open }, el("i", { textContent: S }), el("span", { textContent: "New rules" })); b.setAttribute("aria-haspopup", "dialog"); b.firstChild.setAttribute("aria-hidden", "true"); near.after(b); } b.setAttribute("aria-label", "New rules preview, " + (on ? "on" : "off")); b.classList.toggle("on", on); } else if (b) b.remove();
  if (!on || RAW.test(page())) { if (bar) { bar.remove(); bar = null; sig = ""; } H.removeAttribute("data-nxp"); return; }
  if (page() === "RuleDetail" && OPT.length) rules();
  const at = page() + __vwin.location.search; if (bar && bar.isConnected && sig === at) return; sig = at; let k = ""; try { k = await note(); } catch {} if (sig !== at || !on) return;
  H.toggleAttribute("data-nxp", k === "nx"); const head = document.querySelector("header"); if (!head) { sig = ""; return; }
  if (!bar) { bar = el("div", { id: "nx-bar" }); bar.setAttribute("role", "note"); }
  bar.replaceChildren(el("p", {}, el("b", { textContent: k === "old" ? "Not converted yet. " : "New rules preview. " }), k === "old" ? "Read an action as 2 AP, a bonus action as 1 AP, 5 feet as 1 Space, gold as silver and a spell slot as Mana." : `${S} is 1 Action Point, ↺ is your Reaction and ○ is free.`),
    el("div", {}, el("button", { type: "button", textContent: "Start here", onclick: go }), el("button", { type: "button", textContent: "Turn off", onclick: () => turn(false) })));
  const m = document.querySelector("main"); if (m && bar.nextElementSibling !== m) m.before(bar);
}
let t = 0; const soon = () => { if (!t) t = setTimeout(() => { t = 0; draw(); }, 60); };
new MutationObserver(soon).observe(H, { subtree: true, childList: true }); addEventListener("popstate", soon); addEventListener("__st_remount", () => setTimeout(ask, 50)); addEventListener("DOMContentLoaded", () => setTimeout(ask, 300)); H.toggleAttribute("data-nx", on);
})();
