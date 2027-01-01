/* The rules the site plays by. window.stRules() says "next" (3 Action Points, the default for everyone) or "now" (classic
   actions and bonus actions), which is one choice per device in Settings (js/reading.js).
   With "next", the lists and pages show d/next.json (rules pages) and d/next-<Kind>.json (rewritten entries), both built by
   tools/next.py from next/, over the classic text, and equipment is converted while it is shown.
   When the owner edits what this file changed, the edit is kept beside the classic text, in the entry's "nxt" (see split). */
(() => {
const KEY = "st_play", H = document.documentElement, RAW = /^(CharacterSheet|CharacterBuilder|AdminDashboard|ContentLinkAuditor|EntityConnections|DraftManager)$/;
let on = true; try { on = localStorage.getItem(KEY) !== "now"; } catch {}
try { const u = new URL(location.href), q = u.searchParams.get("rules"); if (q === "next" || q === "now") { on = q === "next"; localStorage.setItem(KEY, q); u.searchParams.delete("rules"); history.replaceState(history.state, "", u); } } catch {}
window.stRules = () => on ? "next" : "now";
const page = () => ((window.__vwin && __vwin.location.pathname) || "/").slice(1) || "Home", active = () => on && !RAW.test(page());

/* ---------- the data ---------- */
let got = null; const kinds = new Map();
const load = () => got || (got = fetch("d/next.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The rules didn't load."); return r.json(); }).then(d => { d.byId = new Map(d.rules.map(r => [r.id, r])); d.gone = new Set(d.hide); d.has = {}; for (const E in d.ids) d.has[E] = new Set(d.ids[E]); d.entries = {}; d.fr = {}; OPT = d.options; return d; }).catch(e => { got = null; throw e; }));

/* the rewritten entries of one kind, fetched the first time a page needs them */
const kind = (d, E) => !d.has[E] ? Promise.resolve() : kinds.get(E) || (kinds.set(E, fetch(`d/next-${E}.json`, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The rules didn't load."); return r.json(); }).then(x => { d.entries[E] = x; }).catch(e => { kinds.delete(E); throw e; })), kinds.get(E));

/* the broad heritages and the Callings are retired: no list, search or builder offers them. They still load by id, for characters made with one and for old links */
let freshP = null; const OLD = /^(Heritage|Subclass)$/, fresh = (d, E) => !OLD.test(E) ? Promise.resolve() : freshP || (freshP = fetch("d/next-new.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("The rules didn't load."); return r.json(); }).then(x => { d.fresh = x; }).catch(e => { freshP = null; throw e; }));

/* friends-only entries have their rewritten text in the database too, for the same people */
const own = async (d, E) => { d.fr[E] = window.__stFriendsNext ? noAP(await __stFriendsNext(E)) : {}; };
/* text in the database can still have ○, the old symbol for what costs no AP: shown in words */
const noAP = x => typeof x === "string" ? !x.includes("○") ? x : x.replace(/\b(for|costs?|costs you|is) ○/gi, "$1 no AP").replace(/○ \((\w[^)]*)\)/g, "(no AP, $1)").replace(/(<strong>)○ ([^<]*?)([:.]?<\/strong>)/g, "$1$2 (no AP)$3").replace(/○/g, "(no AP)") : Array.isArray(x) ? x.map(noAP) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, noAP(v)])) : x;

/* ---------- which rules this group uses ----------
   Only what differs from the start is kept, on this device. stOptional() gives { id: true or false } for every rule, or null with classic actions. */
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
const SIGN = { 0: "(no AP)", 1: "◆", 2: "◆◆", 3: "◆◆◆", reaction: "↺" }, money = x => typeof x === "string" ? coins(x, 1) : Array.isArray(x) ? x.map(money) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, money(v)])) : x;
function one(d, E, r) {
  if (!r || !r.nxt) return show(d, E, r); const { nxt, ...x } = r; return { ...show(d, E, x), ...noAP(nxt), nx: 1 };
}
function show(d, E, r) {
  if (!r || r.nx) return r && E === "Class" && !r.power ? { ...r, power: d.power[r.id] || "none" } : r;
  const f = r.friends_only && d.fr[E] && d.fr[E][r.id];
  if (E === "MundaneEquipment") return f ? { ...r, ...f, nx: 1 } : gear(r); if (E === "MagicItem") r = { ...r, ...(r.cost ? { cost: coins(String(r.cost)) } : {}), ...(Array.isArray(r.variants) ? { variants: r.variants.map(v => v.cost ? { ...v, cost: coins(String(v.cost)) } : v) } : {}) };
  if (E === "Monster" && r.encounters && (f || !r.friends_only)) r = { ...r, encounters: money(r.encounters) };
  if (r._t && d.has[E] && d.has[E].has(r.id) && !r.friends_only) return { ...(E === "Class" ? { ...r, power: d.power[r.id] || "none" } : r), nx: 1 };
  let p = r.friends_only ? f && { ...f, nx: 1 } : d.entries[E] && d.entries[E][r.id]; if (E === "Class") r = { ...r, power: d.power[r.id] || "none" };
  if (!p) return r; p = { ...r, ...p, name: r.name }; if (E === "Monster" && Array.isArray(p.actions)) p.actions = p.actions.map(a => ({ ...a, name: a.ap === undefined || a.ap === null || /[◆↺○]|\(no AP\)/.test(a.name) ? a.name : `${a.name} ${SIGN[a.ap] || ""}`.trim() })); return p;
}
window.stNext = {
  async rows(E, a) { if (!active()) return a; const d = await load(); if (!a.every(r => r._t)) await kind(d, E); if (a.some(r => r.friends_only)) await own(d, E); a = a.map(r => one(d, E, r)); return E === "Rule" ? [...d.rules, ...a.filter(r => !d.gone.has(r.id))] : a; },
  async one(E, id, r) { if (!active()) return r; const d = await load(); if (E === "Class" && r && d.front[id]) r = { ...r, front: d.front[id] }; if (!r && OLD.test(E)) { await fresh(d, E); if (d.fresh[E][id]) return d.fresh[E][id]; } if (d.has[E] && d.has[E].has(id)) await kind(d, E); if (r && r.friends_only) await own(d, E); return E === "Rule" && d.byId.get(id) || one(d, E, r); },
  /* an edit, sorted: what the person didn't touch is left out, and a changed part that reads differently here than in the classic text goes to nxt */
  async split(E, id, r, d) {
    if (!active() || r.nx) return d; const seen = await this.one(E, id, r), eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), o = {}, nxt = { ...r.nxt };
    for (const k in d) if (k !== "nxt" && k !== "front" && !eq(d[k], seen[k])) { if (eq(seen[k], r[k])) o[k] = d[k]; else nxt[k] = d[k]; }
    return Object.keys(nxt).length ? { ...o, nxt } : o;
  },
  fresh: () => active() ? { nx: 1 } : {},          // a new entry is written in these rules already
  extra: async E => { if (!on) return []; const d = await load(); return E === "Rule" ? d.rules : /^(Spell|Feat|PsionicPower|MartialKnack)$/.test(E) && d.has[E] ? (await kind(d, E), Object.values(d.entries[E])) : []; }, noAP, hidden: async () => on ? (await load()).gone : new Set(), conv, coins,
  /* for the character pages, which show the new text beside the saved one: { Kind: { id: entry } }, plus class kinds and ready-made origins */
  async entries(E) { const d = await load(); await Promise.all(E.flatMap(k => [kind(d, k), own(d, k)])); return { entries: Object.fromEntries(E.map(k => [k, { ...d.entries[k], ...d.fr[k] }])), power: d.power, bundles: d.bundles }; },
  async broad() { const d = await load(); await fresh(d, "Heritage"); return d.fresh; },
  /* the attacks a monster has only inside its Multiattack: one of them can be made alone for 1 AP */
  lone(m) { const a = Array.isArray(m.actions) ? m.actions : [], many = x => /^multiattack/i.test(x.name || ""); return a.some(many) ? a.filter(x => !many(x) && x.ap == null && /<strong>Attack:|to hit/.test(x.description || "")).map(x => x.name.replace(/\s*\([^)]*\)\s*$/, "").trim()).filter((n, i, l) => n && l.indexOf(n) === i) : []; },
  /* role and routine at the top of a monster */
  top(m) { const e = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); if (!m.nx || !m.role) return ""; const L = this.lone(m), one = L.length ? [["One attack", `1 AP: ${e(L.length > 1 ? L.slice(0, -1).join(", ") + " or " + L[L.length - 1] : L[0])}. Once a turn, and not on a turn it uses Multiattack.`]] : [], rows = [...(Array.isArray(m.routine) ? m.routine : []), ...one]; return `<div class="nx-role"><p><b>${e(m.role)}</b>${m.guardian ? " <span>Has opportunity attacks ↺</span>" : ""}${m.initiative_score ? ` <span>Initiative score ${e(m.initiative_score)}</span>` : ""}</p>${rows.length ? "<dl>" + rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${v}</dd></div>`).join("") + "</dl>" : ""}</div>`; }
};

/* ---------- the switch ---------- */
const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
function turn(v) {
  if (v === on) return; on = v; try { localStorage.setItem(KEY, v ? "next" : "now"); } catch {}
  dispatchEvent(new CustomEvent("st_rules", { detail: stRules() })); dispatchEvent(new Event("__st_remount")); draw();
}
addEventListener("storage", e => { if (e.key === OK) { readOpt(); keep({ ...mine }); } if (e.key === KEY) turn(e.newValue !== "now"); });
/* asked for in Settings (js/reading.js) */
window.stPlay = v => { if (v) turn(v === "next"); return stRules(); };
/* the core rules pages, the broad heritages and the Callings come from next/, so the site has no editor for them */
async function draw() {
  H.toggleAttribute("data-nx", on); const E = (/^(Rule|Heritage|Subclass)Detail$/.exec(page()) || [])[1]; if (!on || !E) { H.removeAttribute("data-nxp"); return; }
  if (E === "Rule" && OPT.length) rules(); const id = new URLSearchParams(__vwin.location.search).get("id"); let d; try { d = await load(); await fresh(d, E); } catch { return; }
  H.toggleAttribute("data-nxp", on && page() === E + "Detail" && (d.byId.has(id) || !!(OLD.test(E) && d.fresh[E][id])));
}
let t = 0; const soon = () => { if (!t) t = setTimeout(() => { t = 0; draw(); }, 60); };
new MutationObserver(soon).observe(H, { subtree: true, childList: true }); addEventListener("popstate", soon); H.toggleAttribute("data-nx", on);
})();
