/* Turns the site's own pages (classes, heritages, spells, the Weapons and Armor rules…) into choices and sheet entries.
   The builder and the sheet's "Add" panels both use this. Text is copied as it is, never rewritten. */
import { b as db } from "./main.js";
import { RULES, sum } from "./rules.js";
import { AB, ABN, abKey, num, when, usesOf, settled } from "./heroCalc.js";
const box = document.createElement("template"), memo = new Map();
export const plain = s => { s = String(s ?? ""); if (!/[<&]/.test(s)) return s.replace(/\s+/g, " ").trim(); let v = memo.get(s); if (v === undefined) { box.innerHTML = s.replace(/<(\/p|br|\/li|\/div|\/h\d|\/t[dh])\b/gi, " <$1"); v = box.content.textContent.replace(/\s+/g, " ").trim(); memo.set(s, v); } return v; };
export const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
export const nth = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
const low = s => plain(s).toLowerCase().replace(/[’‘]/g, "'");
const got = {}; addEventListener("__st_remount", () => { for (const k in got) delete got[k]; });
export const load = E => got[E] || (got[E] = db.entities[E].list().then(a => a.filter(x => x && x.name).sort((x, y) => x.name.localeCompare(y.name))).catch(e => { delete got[E]; throw e; }));

/* ---------- reading "Choose two from …" ---------- */
const N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
export function parsePick(text, names) {
  const t = plain(text).split(/\.\s|\.$|; (?=you|expertise)/i)[0], has = s => names.filter(n => new RegExp("\\b" + n + "\\b", "i").test(s)).sort((a, b) => s.search(new RegExp(a, "i")) - s.search(new RegExp(b, "i")));
  const marks = [...t.matchAll(/\b(?:choose\s+)?(?:any\s+)?(one|two|three|four|five|six)\b|\beither\b|\bchoose\b|\bany (?:other )?(?:skill|ability|one)/gi)];
  if (!marks.length) return { fixed: has(t), groups: [] };
  const fixed = has(t.slice(0, marks[0].index)), groups = marks.map((m, i) => ({ n: N[(m[1] || "one").toLowerCase()] || 1, from: has(t.slice(m.index, marks[i + 1] ? marks[i + 1].index : undefined)).filter(x => !fixed.includes(x)) }));
  return { fixed, groups: groups.filter((g, i) => i === groups.length - 1 || g.from.length || /\bany\b|choice/i.test(t.slice(marks[i].index, marks[i + 1].index))) };
}
/* "Strength or Dexterity +1, any other ability score +1" */
export function parseRaise(text) {
  const t = plain(text); if (!/\d/.test(t)) return []; const two = /any two/i.test(t); if (two) return [{ v: 1, from: AB }, { v: 1, from: AB }];
  return t.split(",").map(p => ({ v: +(/\+(\d)/.exec(p) || [])[1] || 1, from: /\bany\b/i.test(p) ? AB : AB.filter(a => new RegExp(ABN[a], "i").test(p)) })).filter(x => x.from.length);
}
const SKILLS = ["Acrobatics", "Animal Handling", "Arcana", "Athletics", "Culture", "Deception", "Engineering", "History", "Insight", "Intimidation", "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Religion", "Sleight of Hand", "Stealth", "Survival"];
export { SKILLS };
/* skills a trait gives: only sentences that plainly say so */
function traitSkills(desc) {
  const out = { fixed: [], groups: [] };
  for (const s of plain(desc).split(/(?<=\.)\s+/)) { if (!/^(?:in addition, |also, |additionally, )?you (?:also )?(?:gain|have|are) proficien/i.test(s) || !/proficien\w* (?:with|in)/i.test(s)) continue; const p = parsePick(s.replace(/your choice of (?=[A-Z])/, "one of "), SKILLS); out.fixed.push(...p.fixed); out.groups.push(...p.groups.filter(g => g.from.length || /skill/i.test(s))); }
  return out;
}

/* ---------- tables ---------- */
const val = v => { const s = plain(v); return s && !/^[—–_-]+$/.test(s) ? s : ""; };
const columns = c => { const t = [...list(c.class_table && c.class_table.columns)]; for (const f of list(c.features)) for (const x of [...list(f.spell_ability_tables), f.spell_ability_table_v2]) if (x && list(x.columns)[0] && /^level$/i.test(plain(x.columns[0].name))) t.push(...x.columns); return t; };
export const cell = (c, name, lv) => { for (const k of columns(c)) if (name.test(plain(k.name))) { const v = val(list(k.values)[Math.min(lv, list(k.values).length) - 1]); if (v) return v; } return ""; };
export const slots = (c, lv) => { const o = {}; for (let i = 1; i <= 9; i++) { const n = parseInt(cell(c, new RegExp("^" + nth(i) + "$", "i"), lv)); if (n) o[i] = n; } return o; };
export const row = (c, lv) => list(c.class_table && c.class_table.columns).filter(k => !/^(level|proficiency bonus|prof bonus|features|\d(st|nd|rd|th))$/i.test(plain(k.name))).map(k => [plain(k.name), val(list(k.values)[lv - 1]), lv > 1 ? val(list(k.values)[lv - 2]) : ""]).filter(x => x[1]);
export function caster(c, lv) {
  const sl = slots(c, lv), pts = parseInt(cell(c, /^spell points$/i, lv)) || 0, cantrips = parseInt(cell(c, /^cantrips( known)?$/i, lv)) || 0, known = parseInt(cell(c, /^spells (known|prepared)$/i, lv)) || 0;
  const top = Math.max(0, ...Object.keys(sl).map(Number), parseInt(cell(c, /^(maximum )?spell level$/i, lv)) || 0); if (!top && !pts && !cantrips) return null;
  const t = list(c.features).map(f => plain(f.description)).join(" "), m = /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+is\s+(?:your|also your)\s+spellcasting ability/i.exec(t) || /spellcasting ability[^.]{0,60}?\bis (Intelligence|Wisdom|Charisma)/i.exec(t);
  return { slots: sl, points: pts, cantrips, known, top, ability: m ? abKey(m[1]) : "", prepared: !known && top > 0 };
}
export const manoeuvre = (c, lv) => ({ known: parseInt(cell(c, /maneuvers( known)?$/i, lv)) || 0, degree: parseInt(cell(c, /maneuvers? degree/i, lv)) || 0, bonus: parseInt(cell(c, /bonus exertion/i, lv)) || 0 });
export const subLevel = (c, subs) => { const l = subs.flatMap(s => list(s.features).flatMap(f => list(f.levels))).map(Number).filter(Boolean), n = {}; if (!subs.length) return 0; for (const s of subs) { const m = Math.min(99, ...list(s.features).flatMap(f => list(f.levels)).map(Number).filter(Boolean)); n[m] = (n[m] || 0) + 1; } return l.length ? +Object.keys(n).sort((a, b) => n[b] - n[a])[0] : 0; };
export const spellsFor = (all, c) => { const n = c.name.toLowerCase(); return all.filter(s => list(s.classes).some(x => x.toLowerCase() === n || x.toLowerCase().startsWith(n + " ("))); };

/* ---------- weapons and armor, read from the two rules pages ---------- */
let arms;
export const armory = () => arms || (arms = load("Rule").then(R => {
  const page = n => { const r = R.find(x => x.name === n), t = document.createElement("template"); t.innerHTML = r ? r.content || r.description || "" : ""; return t.content; }, W = [], A = [];
  for (const T of page("Weapons").querySelectorAll("table")) {
    const H = [...T.querySelectorAll("th")].map(x => low(x.innerHTML)), at = n => H.findIndex(x => x.startsWith(n)); if (at("weapon") < 0 || at("damage") < 0) continue; let die = ""; let far = false;
    for (let e = T.previousElementSibling; e; e = e.previousElementSibling) if (/^H\d|P$/.test(e.tagName) && e.textContent.trim()) { far = /ranged|firearm/i.test(e.textContent); break; }
    for (const r of T.querySelectorAll("tbody tr")) { const c = [...r.cells]; if (c.length === 1) { die = plain(c[0].innerHTML); continue; } const g = n => at(n) < 0 || !c[at(n)] ? "" : plain(c[at(n)].innerHTML).replace(/^—$/, ""), props = g("propert").split(/,(?![^(]*\))/).map(x => x.trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)), has = re => props.find(p => re.test(p)), rng = /\(([\d,]+(?:\/[\d,]+)?)\)/.exec(has(/^(thrown|range|ammunition|loading|firearm)/i) || "") || /\((\d+\/\d+)\)/.exec(props.join()), shot = far || !!has(/^(range\b|ammunition)/i);
      W.push({ kind: "Weapon", name: g("weapon").replace(/[*†‡]/g, "").trim(), cost: g("cost"), weight: weigh(g("weight")), damage: (/\d+d\d+|\b\d+\b/.exec(die) || [""])[0], damage_type: g("damage"), properties: props, range: rng ? rng[1] + " ft." : has(/^reach/i) ? "Reach " + ((/\d+/.exec(has(/^reach/i)) || [10])[0]) + " ft." : "5 ft.", attack_attr: has(/^finesse/i) ? "Finesse" : shot ? "DEX" : "STR", group: far ? "Ranged" : shot ? "Ranged" : "Melee" }); }
  }
  for (const T of page("Armor").querySelectorAll("table")) {
    const H = [...T.querySelectorAll("th")].map(x => low(x.innerHTML)), at = n => H.findIndex(x => x === n || x.startsWith(n + " ")); if (at("ac") < 0 || at("armor") < 0 && at("shield") < 0) continue; let grp = "";
    for (const r of T.querySelectorAll("tbody tr")) { const c = [...r.cells]; if (c.length === 1) { grp = plain(c[0].innerHTML); continue; } const g = n => at(n) < 0 || !c[at(n)] ? "" : plain(c[at(n)].innerHTML).replace(/^—$/, ""), ac = g("ac"), name = plain(c[0].innerHTML).replace(/[*†‡]/g, "").trim(), sh = /shield/i.test(name + grp) || /^\+/.test(ac);
      A.push({ kind: sh ? "Shield" : "Armor", name, cost: g("cost"), weight: weigh(g("weight")), group: sh ? "Shield" : grp, ac_text: ac, base: num((/\d+/.exec(ac) || [0])[0]), dex: /dexterity/i.test(ac), max: /maximum (\d)/i.test(ac) ? +/maximum (\d)/i.exec(ac)[1] : null, properties: g("propert").split(/,(?![^(]*\))/).map(x => x.trim()).filter(Boolean), strength: g("strength"), stealth: g("stealth") }); }
  }
  const sh = list((R.find(r => r.name === "Armor") || {}).tabs).find(t => /shield/i.test(t.title)), box2 = document.createElement("template"); box2.innerHTML = sh ? sh.content : "";
  for (const T of box2.content.querySelectorAll("table")) for (const r of T.querySelectorAll("tbody tr")) { const c = [...r.cells].map(x => plain(x.innerHTML)); if (c.length === 4 && /^\+\d$/.test(c[3])) A.push({ kind: "Shield", name: c[0] + " shield", cost: c[1], weight: weigh(c[2]), group: "Shield", ac_text: c[3], base: +c[3], properties: [] }); }
  return { weapons: W.filter(w => w.name), armor: A.filter(a => a.name && a.base) };
}).catch(e => { arms = null; throw e; }));
const weigh = s => { const h = /([\d.]*)\s*([½¼¾])/.exec(s); return h ? String(num(h[1]) + { "½": .5, "¼": .25, "¾": .75 }[h[2]]) : (/[\d.]+/.exec(s) || [""])[0]; };
export const knows = (text, w) => { const t = low(text), n = low(w.name), simple = w.properties.some(p => /^simple/i.test(p)); return simple && /simple (?:melee )?weapons/.test(t) || !simple && (/\bmartial weapons/.test(t) && (!/ranged martial weapons/.test(t) || /(^|[^d] )martial weapons/.test(t) || /range|ammunition/i.test(w.properties.join(" ")))) && !w.properties.some(p => /^rare/i.test(p)) || t.includes(n + "s") || t.includes(n); };

/* ---------- content to sheet entries ---------- */
const cleanDesc = d => String(d ?? "");
export const toWeapon = (w, prof) => ({ name: w.name, hit_bonus: "", damage: w.damage, damage_bonus: "", damage_bonus_operator: "+", damage_type: w.damage_type, range: w.range, notes: "", note_description: "", properties: w.properties, custom_properties: [], proficient: !!prof, attack_attr: w.attack_attr, auto_hit: true, auto_dmg: true, attuned: false, weight: w.weight, cost: w.cost, ...(/\((\d*d\d+)\)/.test(w.properties.find(p => /^versatile/i.test(p)) || "") ? { versatile_damage: /\((\d*d\d+)\)/.exec(w.properties.find(p => /^versatile/i.test(p)))[1].replace(/^d/, "1d") } : {}) });
export const wear = a => a.kind === "Shield" ? { shield_bonus: String(a.base) } : { armor_name: a.name, ac_armor: { base: a.base, dex: a.dex, max: a.max }, ac_auto: true };
export const toItem = (x, qty = 1) => ({ name: x.name, qty: String(qty), weight: String(x.weight ?? ""), notes: "", category: x.kind || x.type || "", cost: plain(x.cost), rarity: x.rarity && plain(Array.isArray(x.rarity) ? x.rarity[0] : x.rarity) || "", ...(x.description ? { notes_list: [{ title: "", content: cleanDesc(x.description) }] } : {}), ...(x.requires_attunement || /attune/i.test(plain(x.attunement)) ? { attuneable: true } : {}) });
export function toSpell(s) {
  const comp = ["v", "s", "m"].filter(c => s["components_" + c]).map(c => c.toUpperCase()).join(", ") + (s.components_m && plain(s.material_component) ? ` (${plain(s.material_component)})` : ""), dur = plain(s.duration) || plain(s.concentration_duration);
  return { name: s.name, level: +s.level || 0, prepared: !+s.level, info: [s.school && "School: " + s.school, s.casting_time && "Cast: " + plain(s.casting_time) + (s.ritual ? " (Ritual)" : ""), s.range && "Range: " + plain(s.range), comp && "Components: " + comp, dur && "Duration: " + (s.concentration && !/concentration/i.test(dur) ? "Concentration, " : "") + dur].filter(Boolean).join(" | "),
    school: s.school || "", casting_time: plain(s.casting_time), range: plain(s.range), components: comp, duration: dur, concentration: !!s.concentration, ritual: !!s.ritual, target: plain(s.target), saving_throw: plain(s.saving_throw), description: cleanDesc(s.description), at_higher_levels: cleanDesc(s.at_higher_levels), level_scaling: cleanDesc(s.level_scaling), rare_variants: list(s.rare_variants), unlocked_variants: [], source: "", source_id: "primary", master_spell_id: s.id };
}
export const toManeuver = (m, trad) => ({ name: m.name, exertion: num(m.exertion_cost), tradition: trad || m.tradition || "", activation: m.action_type || "", degree: num(m.degree) || 1, mastered: false, prerequisites: m.prerequisites || "", activation_notes: "", stance: !!m.is_stance, description: (m.description ? `<p>${m.description}</p>` : "") + cleanDesc(m.mechanics) });
export const toFeat = f => ({ name: f.name, source: f.content_type || "", prerequisites: list(f.structured_prerequisites).map(p => plain(p.description)).filter(Boolean).join(", ") || list(f.prerequisites_array).map(plain).join(", ") || plain(f.prerequisites), benefits: plain(f.ability_score_increase), description: cleanDesc(f.description || f.feature), tags: "", master_feat_id: f.id });
export const toPower = d => ({ name: d.name, discipline: list(d.disciplines).join(", ") || d.discipline || "", power_level: d.power_level ?? 0, source: d.content_type || "Official", manifestation_time: d.manifestation_time || "", range: d.range || "", duration: d.duration || plain(d.concentration_duration), target: d.target || "", area: d.area || "", components: d.components || "", saving_throw: d.saving_throw || "", concentration: !!d.concentration, surge: d.surge || "", description: d.description || d.summary || "", notes: "", master_power_id: d.id });
export function toFeature(f, source, extra) { const u = usesOf(plain(f.description)); return { name: plain(f.name), source: source || "", description: cleanDesc(f.description || f.feature), ...(u ? { is_resource: true, max: String(u.max_f === "1" ? 1 : ""), current: "", tracker_label: "Uses", ...u } : {}), ...extra }; }

/* ---------- the builder's plan ----------
   build = { v, level, class, sub, more:[{class,sub,level}], scores:{how,base}, heritage, variant, culture, background, destiny, picks:{id:[…]}, gear:{how,pack}, done:{…} } */
export const blank = () => ({ v: 1, level: 1, class: "", scores: { how: "array", base: {} }, heritage: "", culture: "", background: "", destiny: "", picks: {}, gear: { how: "pack" }, done: {} });
const by = (a, id) => list(a).find(x => x.id === id);
const hasGift = o => /gift/i.test(o.name), isPara = o => /paragon/i.test(o.name);
/* every choice the build still offers. kinds: list (tick n), text (type it), raise (ability points or a feat) */
export function choices(b, C) {
  const out = [], c = by(C.classes, b.class), h = by(C.heritages, b.heritage), cu = by(C.cultures, b.culture), bg = by(C.backgrounds, b.background), d = by(C.destinies, b.destiny), add = x => { if (x.kind !== "list" || x.opts.length > 0) out.push(x); };
  const skill = (id, p, from, note) => p.groups.forEach((g, i) => add({ id: id + i, kind: "list", group: "Skills", t: `${from} skills`, note, n: g.n, opts: (g.from.length ? g.from : SKILLS.filter(s => !p.fixed.includes(s))).map(s => ({ v: s })), what: "skill" }));
  const traits = (id, a, from) => list(a).forEach((t, i) => { const p = traitSkills(t.description); p.groups.forEach((g, j) => add({ id: `${id}${i}.${j}`, kind: "list", group: "Skills", t: `${from}: ${plain(t.name)}`, n: g.n, opts: (g.from.length ? g.from : SKILLS).map(s => ({ v: s })), what: "skill" })); const ch = list(t.choices); if (ch.length && num(ch[0].count) !== 0) add({ id: `${id}${i}.c`, kind: "list", group: from, t: plain(t.name), html: t.description, n: num(ch[0].count) || 1, opts: ch.map(x => ({ v: plain(x.name), html: x.description })) }); });
  if (c) {
    const lv = b.level, sv = parsePick(c.saving_throws, Object.values(ABN)); sv.groups.forEach((g, i) => add({ id: "save" + i, kind: "list", group: "Skills", t: "Saving throw", note: plain(c.saving_throws), n: 1, opts: g.from.map(v => ({ v })), what: "save" }));
    skill("csk", parsePick(c.skills, SKILLS), c.name, plain(c.skills));
    const subs = list(C.subs).filter(s => s.class_id === c.id), sl = subLevel(c, subs); if (subs.length && lv >= sl) add({ id: "sub", kind: "list", group: c.name, t: plain((list(c.features).find(f => /archetype|subclass|domain|oath|circle|college|tradition|patron|origin|path/i.test(f.name) && list(f.levels).includes(sl)) || {}).name) || "Archetype", level: sl, n: 1, big: true, opts: subs.map(s => ({ v: s.id, l: s.name, one: plain(s.summary) || plain(s.description), html: s.description, more: s })) });
    const feats = (fs, tag, name) => list(fs).forEach((f, i) => { const at = list(f.levels).map(Number), n = at.filter(x => x <= lv); if (!n.length) return;
      if (/ability score (improvement|increase)/i.test(f.name)) return n.forEach(l => add({ id: `asi${l}`, kind: "raise", group: name, t: `Ability scores or a feat`, level: l, n: 1 }));
      const ch = list(f.choices), k = ch.length ? ch[0].count === 0 ? 0 : num(ch[0].count) || 1 : 0; if (k) add({ id: `${tag}${i}`, kind: "list", group: name, t: plain(f.name), level: n[0], html: f.description, n: Math.min(ch.length, k * (n.length || 1)), opts: ch.map(x => ({ v: plain(x.name), html: x.description, need: plain(x.prerequisites) })) }); });
    feats(c.features, "f", c.name); const s = by(C.subs, (b.picks.sub || [])[0]); if (s) { feats(s.features, "s:" + s.id + ":", s.name); list(s.options).forEach((o, i) => { const n = known(s, o.name, lv); if (n) add({ id: `so:${s.id}:${i}`, kind: "list", group: s.name, t: o.name, n, html: o.description, opts: list(o.traits).map(t => ({ v: plain(t.name), html: t.description, need: plain(t.prerequisites) })) }); }); }
    list(c.options).forEach((o, i) => { const n = known(c, o.name, lv); if (n) add({ id: "o" + i, kind: "list", group: c.name, t: o.name, n, html: o.description, opts: list(o.traits).map(t => ({ v: plain(t.name), html: t.description, need: plain(t.prerequisites) })) }); });
    const kn = parseInt(cell(c, /knacks known/i, lv)); if (kn && !list(c.options).some(o => /knack/i.test(o.name))) add({ id: "knack", kind: "list", group: c.name, t: "Knacks", n: kn, opts: list(C.knacks).map(k => ({ v: k.name, html: k.feature || k.description, need: plain(k.prerequisites) })) });
    const m = manoeuvre(c, lv); if (m.known && C.traditions) { const t = plain((list(c.features).find(f => /maneuver/i.test(f.name)) || {}).description); add({ id: "man", kind: "list", group: "Maneuvers", t: "Combat maneuvers", n: m.known, note: `Up to ${nth(m.degree)} degree`, by: "tradition", opts: C.traditions.flatMap(T => list(T.maneuvers).filter(x => num(x.degree) <= m.degree).map(x => ({ v: x.name, g: T.name, first: t.includes(T.name), l: x.name, tag: `${nth(num(x.degree))} · ${num(x.exertion_cost)} exertion`, act: x.action_type, one: plain(x.description), html: x.mechanics }))) }); }
    const k = caster(c, lv); if (k && C.spells) { const mine = spellsFor(C.spells, c), o = s => ({ v: s.id, l: s.name, g: +s.level ? nth(+s.level) + " level" : "Cantrips", act: s.casting_time, tag: s.school, one: plain(s.summary) || plain(s.description), html: s.description, spell: s });
      if (k.cantrips) add({ id: "can", kind: "list", group: "Spells", t: "Cantrips", note: "Cast these as often as you like.", n: k.cantrips, opts: mine.filter(s => !+s.level).map(o) });
      if (k.top) add({ id: "spl", kind: "list", group: "Spells", t: k.prepared ? "Spells in your book or on your list" : "Spells", note: k.prepared ? "You can change what you prepare later, so pick a few good ones to start." : "", n: k.known || Math.max(1, (b.level + 3)), soft: k.prepared, by: "level", opts: mine.filter(s => +s.level && +s.level <= k.top).map(o) }); }
    tools("ctool", c.tool_proficiencies, c.name);
  }
  function tools(id, text, from) { const t = plain(text); if (/choose|choice|\bone\b|\btwo\b|\bany\b|type of/i.test(t)) add({ id, kind: "text", group: "Skills", t: `${from} tools`, note: t, n: 1, sugg: C.tools }); }
  if (h) {
    if (h.is_compound && list(h.compound_variants).length) add({ id: "var", kind: "list", group: h.name, t: `Which ${h.name}?`, n: 1, opts: list(h.compound_variants).map(v => ({ v: plain(v.variant_name), html: list(v.variant_traits).map(t => `<p><strong>${plain(t.name)}.</strong> ${t.description || ""}</p>`).join("") })) });
    const g = list(h.options), pack = (id, t, os, n) => os.length && add({ id, kind: "list", group: h.name, t, n, html: os.length === 1 ? os[0].description : "", opts: os.flatMap(o => list(o.traits).map(x => ({ v: plain(x.name), g: os.length > 1 ? plain(o.name) : "", html: x.description, need: plain(x.prerequisites) }))) });
    pack("gift", "Heritage gift", g.filter(o => hasGift(o) && !isPara(o)), 1); if (b.level >= RULES.paragonLevel) pack("para", "Paragon gift", g.filter(isPara), 1); traits("ht", heritageTraits(b, h), h.name);
  }
  if (cu) { traits("ct", cu.traits, cu.name); langs("clang", cu.languages, cu.name); }
  if (bg) {
    skill("bsk", parsePick(bg.skill_proficiencies, SKILLS), bg.name, plain(bg.skill_proficiencies)); parseRaise(bg.ability_score_increases).forEach((r, i) => { if (r.from.length > 1) add({ id: "bup" + i, kind: "list", group: "Ability scores", t: `${bg.name}: +${r.v}`, note: plain(bg.ability_score_increases), n: 1, opts: r.from.map(a => ({ v: a, l: ABN[a] })), what: "raise", by: r.v }); });
    langs("blang", bg.languages, bg.name); tools("btool", bg.tool_proficiencies, bg.name); const num1 = (id, t, a, field) => { const o = list(a).map(x => ({ v: plain(x.text || x) })).filter(x => x.v); if (o.length) add({ id, kind: "list", group: "Story", t, n: 1, free: true, soft: true, opts: o, dice: o.length }); };
    num1("conn", "Connection", bg.connections); num1("mem", "Memento", bg.mementos);
  }
  function langs(id, text, from) { const t = plain(text), p = parsePick(t.replace(/\bothers?\b/, ""), RULES.languages); if (/choice|others?\b|any|either|chosen/i.test(t)) add({ id, kind: "text", group: "Skills", t: `${from} languages`, note: t, n: Math.max(1, ...p.groups.map(g => g.n)), sugg: RULES.languages.filter(l => !p.fixed.includes(l)) }); }
  if (d && list(d.motivations).length) add({ id: "mot", kind: "list", group: "Story", t: "Motivation", n: 1, free: true, soft: true, opts: list(d.motivations).map(x => ({ v: plain(x.text || x) })).filter(x => x.v), dice: list(d.motivations).length });
  add({ id: "spec", kind: "spec", group: "Skills", t: "Skill specialties", note: "Something narrow you're really good at. You roll an extra d4 when it fits.", n: RULES.specialties, soft: true });
  return out;
}
/* "Tricks Known" in the class table tells how many of the "Skill Tricks" you get */
function known(c, name, lv) { const w = low(name).split(/[^a-z]+/).filter(x => x.length > 3).map(x => x.replace(/(ies|s)$/, "")); for (const k of list(c.class_table && c.class_table.columns)) { const n = low(k.name); if (/known|^[a-z' ]+$/.test(n) && w.some(x => n.includes(x)) && !/maneuver|spell|cantrip/.test(n)) { const v = val(list(k.values)[Math.min(lv, list(k.values).length) - 1]); if (/^\d+$/.test(v)) return +v; } } return 0; }
const heritageTraits = (b, h) => [...list(h.traits), ...list((list(h.compound_variants).find(v => plain(v.variant_name) === (b.picks.var || [])[0]) || {}).variant_traits)];
export const left = (b, x) => { const p = list(b.picks[x.id]); return x.soft ? 0 : Math.max(0, x.n - (x.kind === "raise" ? (p[0] && (p[0] !== "feat" ? p.length > 1 : p[1]) ? 1 : 0) : p.length)); };

/* final ability scores and where each point came from */
export function scoresOf(b, C) {
  const o = {}; for (const a of AB) o[a] = [["Start", num(b.scores.base[a])]]; if (b.scores.how === "own") return o;
  const bg = by(C.backgrounds, b.background); if (bg) parseRaise(bg.ability_score_increases).forEach((r, i) => { const a = r.from.length === 1 ? r.from[0] : (b.picks["bup" + i] || [])[0]; if (a && o[a]) o[a].push([bg.name, r.v]); });
  for (const k in b.picks) if (/^asi\d+$/.test(k)) { const p = b.picks[k]; if (+k.slice(3) > b.level) continue; if (p[0] !== "feat") for (const a of p.slice(0, 2)) o[a] && o[a].push([`Level ${k.slice(3)}`, 1]); else { const f = list(C.feats).find(x => x.id === p[1]); const w = f && AB.filter(a => new RegExp(ABN[a], "i").test(plain(f.ability_score_increase))); if (w && w.length && /increase/i.test(plain(f.ability_score_increase))) { const a = p[2] && w.includes(p[2]) ? p[2] : w[0]; o[a].push([f.name, 1]); } } }
  return o;
}
export const pointCost = base => AB.reduce((n, a) => n + (RULES.scores.cost[num(base[a]) || RULES.scores.from] ?? 99), 0);

/* ---------- write the build on a sheet ----------
   Entries made here carry "_b", so building again swaps only those. What a player typed, added or changed is left alone. */
export function apply(sheet, b, C) {
  const s = { ...sheet }, was = b.done || {}, done = { set: {}, text: {}, skills: [], saves: [], langs: "" }, c = by(C.classes, b.class), h = by(C.heritages, b.heritage), cu = by(C.cultures, b.culture), bg = by(C.backgrounds, b.background), d = by(C.destinies, b.destiny), sub = by(C.subs, (b.picks.sub || [])[0]), P = id => list(b.picks[id]);
  const set = (k, v) => { if (v == null || v === "") { if (was.set && k in was.set && String(s[k] ?? "") === String(was.set[k])) s[k] = ""; return; } done.set[k] = v; const cur = s[k]; if (cur == null || cur === "" || b.fresh || was.set && String(was.set[k]) === String(cur)) s[k] = v; };
  const text = (k, v) => { const old = was.text && was.text[k], cur = String(s[k] || ""); done.text[k] = v; if (old && cur.includes(old)) s[k] = cur.replace(old, v).replace(/^[,;\s]+|[,;\s]+$/g, ""); else if (v && !cur.toLowerCase().includes(v.toLowerCase())) s[k] = cur ? cur.replace(/\s+$/, "") + (/[\n<]/.test(cur) ? "\n" : ", ") + v : v; };
  const merge = (cur, mine) => { const a = list(cur), keys = new Set(mine.map(x => x._b)), names = new Set(a.filter(x => !x._b).map(x => low(x.name))), had = new Set(a.map(x => x._b).filter(Boolean)); return [...a.filter(x => !x._b || keys.has(x._b) || x._mine), ...mine.filter(x => !had.has(x._b) && !names.has(low(x.name)))]; };
  const uid = k => k.replace(/[^a-z0-9]+/gi, "-");
  const all = choices(b, C), ch = Object.fromEntries(all.map(x => [x.id, x]));
  if (c) {
    const old = list(s.classes_list), i = Math.max(0, old.findIndex(x => x._b === "class" || low(x.name) === low(c.name))), cur = old[i] && (old[i]._b === "class" || low(old[i].name) === low(c.name)) ? old[i] : null, me = { ...(cur || { hit_dice_used: "0" }), _b: "class", name: c.name, level: String(b.level), subclass: sub ? sub.name : cur && !b.fresh ? cur.subclass || "" : "", hit_die: "d" + ((/d(\d+)/.exec(plain(c.hit_die)) || [])[1] || 8), hp_rolls: b.hp || {}, class_id: c.id };
    const dMax = b.level, left0 = cur && String(cur.hit_dice_remaining ?? "") !== "" ? num(cur.hit_dice_remaining) + Math.max(0, dMax - (num(cur.hit_dice_max) || parseInt(cur.level) || 0)) : dMax; me.hit_dice_max = String(dMax); me.hit_dice_remaining = String(Math.min(dMax, left0)); me.hit_dice_used = String(dMax - Math.min(dMax, left0));
    s.classes_list = cur ? old.map(x => x === cur ? me : x) : [me, ...old.filter(x => x._b !== "class")];
    if (b.fresh || was.set) { s.prof_auto = true; s.hp_max_auto = s.hp_max_auto ?? true; }
    if (!num(s.proficiency_bonus) || s.prof_auto || true) set("proficiency_bonus", "+" + sum(RULES.prof, { level: b.level }));
    const sv = parsePick(c.saving_throws, Object.values(ABN)); done.saves = [...sv.fixed, ...all.filter(x => x.what === "save").flatMap(x => P(x.id))].map(abKey);
    
    const ct = plain(c.tool_proficiencies); text("prof_tools", [ch.ctool ? P("ctool").join(", ") : /^none$/i.test(ct) ? "" : ct, bg ? ch.btool ? P("btool").join(", ") : plain(bg.tool_proficiencies) : ""].filter(Boolean).join(", "));
  }
  for (const a of done.saves) s[a + "_save_prof"] = true; for (const a of list(was.saves)) if (!done.saves.includes(a)) s[a + "_save_prof"] = false;
  if (b.scores.how !== "own") { const o = scoresOf(b, C); for (const a of AB) if (num(o[a][0][1])) set(a + "_score", String(Math.min(RULES.scores.max, o[a].reduce((n, x) => n + x[1], 0)))); }
  const fixed = [...(c ? parsePick(c.skills, SKILLS).fixed : []), ...(bg ? parsePick(bg.skill_proficiencies, SKILLS).fixed : []), ...[...(h ? heritageTraits(b, h) : []), ...list(cu && cu.traits)].flatMap(t => traitSkills(t.description).fixed)];
  done.skills = [...new Set([...fixed, ...all.filter(x => x.what === "skill").flatMap(x => P(x.id))])]; const specs = P("spec").filter(x => x && x.name);
  s.skills = list(s.skills).map(k => { const on = done.skills.includes(k.name), off = !on && list(was.skills).includes(k.name), sp = specs.filter(x => x.skill === k.name), own = list(k.specialties).filter(x => !x._b); if (!on && !off && !sp.length && own.length === list(k.specialties).length) return k; return { ...k, proficient: on ? true : off ? false : k.proficient, specialties: [...own, ...sp.map(x => ({ name: x.name, exp_die: RULES.expertise[0], _b: "spec" }))] }; });
  const abil = (a, tag) => list(a).map((t, i) => ({ _uid: uid(tag + i), _b: tag + i, name: plain(t.name), description: cleanDesc(t.description) + picked(tag.replace(/:$/, "") + i + ".c") }));
  const picked = id => { const x = ch[id], p = P(id); return x && p.length ? p.map(v => { const o = x.opts.find(y => y.v === v); return `<p><strong>${v}.</strong> ${o && o.html ? String(o.html).replace(/^<p>/, "").replace(/<\/p>$/, "") : ""}</p>`; }).join("") : ""; };
  if (h) {
    const v = P("var")[0]; set("heritage_text", v || h.name); s.heritage_abilities = merge(s.heritage_abilities, abil(heritageTraits(b, h), "ht").map(x => ({ ...x, _b: h.id + x._b })));
    const gift = (id, k) => { const x = ch[id]; s[k] = merge(s[k], x ? P(id).map(n => x.opts.find(o => o.v === n)).filter(Boolean).map(o => ({ _uid: uid(id + o.v), _b: id + o.v, name: o.v, description: cleanDesc(o.html) })) : []); }; gift("gift", "heritage_gifts"); gift("para", "heritage_paragons");
    const vv = list(h.compound_variants).find(x => plain(x.variant_name) === v) || {}, sp = plain(vv.speed || h.speed), sz = plain(vv.size || h.size), m = /(\d+)\s*(?:feet|ft)/i.exec(sp); if (m) set("speed_walk", m[1] + " ft."); for (const [k, r] of [["swim", "swim\\w*"], ["climb", "climb\\w*"], ["fly", "fly\\w*"], ["burrow", "burrow\\w*"]]) { const q = new RegExp(r + "[^.]{0,20}speed (?:of|is) (\\d+)", "i").exec(sp); if (q) set("speed_" + k, q[1] + " ft."); }
    const z = ["Tiny", "Small", "Medium", "Large"].filter(x => new RegExp("\\b" + x + "\\b").test(sz)); if (z.length) set("size", P("size")[0] || (z.includes("Medium") ? "Medium" : z[0]));
    const dv = heritageTraits(b, h).concat(list(s.heritage_gifts)).find(t => /darkvision/i.test(t.name)); if (dv) { set("sense_darkvision", true); set("sense_darkvision_range", ((/within (\d+) feet/i.exec(plain(dv.description)) || /(\d+) feet/.exec(plain(dv.description)) || [])[1] || "60") + " ft."); }
  }
  if (cu) { set("culture_text", cu.name); s.culture_abilities_list = merge(s.culture_abilities_list, abil(cu.traits, "ct").map(x => ({ ...x, _b: cu.id + x._b }))); }
  if (cu || bg) { const f = x => parsePick(plain(x).replace(/\bothers?\b/, ""), RULES.languages); text("prof_languages", [...new Set([...(cu ? f(cu.languages).fixed : []), ...P("clang"), ...(bg && plain(bg.languages) ? f(bg.languages).fixed : []), ...P("blang")].filter(Boolean))].join(", ")); }
  if (bg) { set("background_text", bg.name); set("bg_feature_name", plain(bg.feature_name)); set("bg_features", bg.feature_description || ""); set("bg_connection", P("conn")[0] ? `<p>${esc(P("conn")[0])}</p>` : ""); set("bg_memento", P("mem")[0] ? `<p>${esc(P("mem")[0])}</p>` : ""); if (bg.adventures_and_advancement) set("bg_adventures_and_advancement", bg.adventures_and_advancement); }
  if (d) { set("destiny_name", d.name); set("motivation", P("mot")[0] || ""); set("dest_source_inspiration", d.source_of_inspiration || ""); set("dest_inspiration_feature", d.inspiration_feature || ""); set("dest_fulfilling", d.fulfilling_your_destiny || ""); set("dest_fulfillment_feature", d.fulfillment_feature || ""); if (plain(d.special_feature)) { set("dest_special_feature", d.special_feature); set("dest_special_feature_enabled", true); } }
  if (c) {
    const items = (src, tag, name) => list(src.features).flatMap((f, i) => { const at = list(f.levels).map(Number).filter(x => x <= b.level); if (!at.length || /ability score (improvement|increase)/i.test(f.name)) return []; const id = tag + i; return [toFeature({ ...f, description: cleanDesc(f.description) + (ch[id] ? "" : list(f.choices).map(x => `<p><strong>${plain(x.name)}.</strong> ${x.description || ""}</p>`).join("")) }, `${name} ${at[0]}`, { _b: id, lv: at[0] }), ...(ch[id] ? P(id).map(v => ch[id].opts.find(o => o.v === v)).filter(Boolean).map(o => toFeature({ name: o.v, description: o.html }, plain(f.name), { _b: id + "=" + o.v, lv: at[0] + .5 })) : [])]; });
    const opt = (id, name) => ch[id] ? P(id).map(v => ch[id].opts.find(o => o.v === v)).filter(Boolean).map(o => toFeature({ name: o.l || o.v, description: o.html }, name, { _b: id + "=" + o.v, lv: 50 })) : [];
    const mine = [...items(c, "f", c.name), ...(sub ? items(sub, "s:" + sub.id + ":", sub.name) : []), ...list(c.options).flatMap((o, i) => opt("o" + i, o.name)), ...(sub ? list(sub.options).flatMap((o, i) => opt(`so:${sub.id}:${i}`, o.name)) : []), ...opt("knack", "Knack")].sort((x, y) => x.lv - y.lv);
    let tabs = list(s.features_tabs); const at = tabs.findIndex(t => t._b === "class"), blankTabs = tabs.every(t => !plain(t.content) && !list(t.items).length), others = new Set(tabs.filter(t => t._b !== "class").flatMap(t => list(t.items)).map(x => low(x.name)));
    if (at >= 0) tabs = tabs.map((t, i) => i === at ? { ...t, title: t.title === (was.set && was.set.tab) || !t.title ? c.name : t.title, items: merge(t.items, mine).sort((x, y) => (x.lv ?? 99) - (y.lv ?? 99)) } : t);
    else tabs = [...(blankTabs && b.fresh ? [] : tabs), { id: "tab-class", _b: "class", title: c.name, content: "", items: mine.filter(x => !others.has(low(x.name))) }];
    done.set.tab = c.name; s.features_tabs = tabs; if (!tabs.some(t => t.id === s.features_active_tab_id)) s.features_active_tab_id = tabs[0].id;
    const fe = Object.keys(b.picks).filter(k => /^asi/.test(k) && P(k)[0] === "feat" && +k.slice(3) <= b.level).map(k => [k, list(C.feats).find(f => f.id === P(k)[1])]).filter(x => x[1]); s.feats_list = merge(s.feats_list, fe.map(([k, f]) => ({ ...toFeat(f), _b: k + f.id })));
    const m = manoeuvre(c, b.level); if (m.known || m.bonus) { set("man_class", c.name); set("man_level", String(b.level)); set("man_known", String(m.known)); set("man_degree", String(m.degree)); if (m.bonus) set("man_exertion_bonus", String(m.bonus)); if (b.fresh) set("man_save_dc_ability", num(s.dex_score) > num(s.str_score) ? "DEX" : "STR"); s.man_exertion_auto = s.man_exertion_auto ?? true; const M = list(C.traditions).flatMap(T => list(T.maneuvers).map(x => [x, T.name])), my = P("man").map(n => M.find(x => x[0].name === n)).filter(Boolean); s.man_list = merge(s.man_list, my.map(([x, t]) => ({ ...toManeuver(x, t), _b: "man" + x.name }))); set("man_traditions", [...new Set(my.map(x => x[1]))].join(", ")); }
    const k = caster(c, b.level); if (k) {
      set("spell_casting_class", c.name); set("spell_caster_level", String(b.level)); const ab = k.ability || abKey((P("cast")[0])) || abKey(plain(c.primary_ability)); if (ab) set("spell_casting_ability", ab.toUpperCase());
      if (Object.keys(k.slots).length) { set("spell_resource_mode", "slots"); const cur = s.spell_slots || {}; s.spell_slots = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [i, { ...(cur[i] || { used: 0 }), max: k.slots[i] || (was.slots || b.fresh ? 0 : (cur[i] || {}).max || 0) }])); done.slots = true; } else if (k.points) { set("spell_resource_mode", "points"); set("spell_points_max", String(k.points)); if (b.fresh) set("spell_points_current", String(k.points)); }
      if (k.known) set("spells_known_count", String(k.known)); s.spell_list = merge(s.spell_list, [...P("can"), ...P("spl")].map(id => by(C.spells, id)).filter(Boolean).map(x => ({ ...toSpell(x), prepared: true, _b: "sp" + x.id })));
    }
    for (const [name, v] of row(c, b.level)) if (/points|charges|\brages?$|grit$|infusion limit|risk dice|challenges$/i.test(name) && !/spell points/i.test(name) && /^\d+$/.test(v)) { const cur = list(s.custom_resources), i = cur.findIndex(x => x._b === "r" + name); if (i < 0) { if (!cur.some(x => low(x.name) === low(name))) s.custom_resources = [...cur, { name, current: v, max: v, _b: "r" + name, reset_on: new RegExp("regain[^.]*(short rest|short or long)", "i").test(list(c.features).map(f => plain(f.description)).join(" ")) ? "short" : "long" }]; } else if (String(cur[i].max) !== v) s.custom_resources = cur.map((x, j) => j === i ? { ...x, max: v } : x); }
  }
  { const T = [...list(s.features_tabs).flatMap(t => list(t.items)), ...list(s.heritage_abilities), ...list(s.heritage_gifts), ...list(s.culture_abilities_list), ...list(s.feats_list)].filter(x => x && x._b).map(x => plain(x.description)), all2 = re => T.flatMap(t => [...t.matchAll(re)].map(m => m[1])), G = all2(/(?:^|\. )You (?:gain|are|become) proficien(?:cy|t) (?:with|in) ([^.;]+)/gi).filter(t => !/your choice|choose|until|while/i.test(t)).flatMap(t => t.split(/,\s*(?:and\s+)?|\s+and\s+/)).map(t => t.trim());
    text("prof_armor", [c && !(/^none$/i.test(plain(c.armor_proficiencies)) && G.some(g => /armor|shield/i.test(g))) ? plain(c.armor_proficiencies) : "", ...G.filter(g => /\barmor$|\bshields?$/i.test(g))].filter(Boolean).join(", ")); text("prof_weapons", [plain(c && c.weapon_proficiencies), ...G.filter(g => /\bweapons?$/i.test(g))].filter(Boolean).join(", "));
    const more = SKILLS.filter(k => G.some(g => new RegExp("^(the )?" + k + "( skill)?$", "i").test(g)) && !done.skills.includes(k)); if (more.length) { done.skills.push(...more); s.skills = s.skills.map(k => more.includes(k.name) ? { ...k, proficient: true, specialties: list(k.specialties) } : k); }
    const fast = all2(/(?:^|\. )Your (?:base )?(?:walking )?speed increases by (\d+) feet\.?(?=$| [A-Z])/gi).reduce((n, x) => n + +x, 0); if (fast && done.set.speed_walk) { const v = parseInt(done.set.speed_walk) + fast + " ft."; if (s.speed_walk === done.set.speed_walk) s.speed_walk = v; done.set.speed_walk = v; } }
  if (b.gear && !b.gear.kept) gear(s, b, C, c, bg);
  s.build = { ...b, done, fresh: undefined }; const r = settled(s, null, null); if (b.fresh) { r.hp_current = r.hp_max; if (num(r.man_exertion_max)) r.man_exertion_current = r.man_exertion_max; } else for (const [m, c] of [["hp_max", "hp_current"], ["man_exertion_max", "man_exertion_current"], ["spell_points_max", "spell_points_current"]]) { const d = num(r[m]) - num(sheet[m]); if (d > 0 && String(sheet[m] ?? "") !== String(r[m]) && (num(sheet[m]) || !num(sheet[c]))) r[c] = String(Math.min(num(r[m]), num(sheet[c]) + d)); } return r;
}
const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* "2 daggers, shortbow and 20 arrows, padded leather, explorer's pack" */
export function parseGear(text, C) {
  const one = [...C.armory.weapons, ...C.armory.armor, ...list(C.gear)], norm = s => low(s).replace(/\(.*?\)|†|\*/g, "").replace(/ armor$/, "").replace(/^(a|an|the|vials? of|flasks? of|sheets? of|pieces? of) /, "").replace(/^short sword$/, "shortsword").replace(/ and quiver$/, "").replace(/^(sling bullet|arrow|crossbow bolt|needle|bolt)s?$/, "$1").trim(), flat = s => s.replace(/'s\b/g, "").replace(/\b(\w{3,}?)(?:es|s|e)\b/g, "$1"), map = new Map(); for (const x of one) { const k = flat(norm(x.name)); if (!map.has(k)) map.set(k, x); }
  return plain(text).replace(/\.$/, "").split(/,(?![^(]*\))|\band\b(?= an? | \d)|\bwith\b(?= \d)|, and /i).map(p => p.replace(/^\s*(and|or)\s+/i, "").trim()).filter(Boolean).map(p => { const m = /^(\d+|two|three|a|an)\s+(.*)$/i.exec(p), q = m ? /^\d/.test(m[1]) ? +m[1] : N[m[1].toLowerCase()] || 1 : 1, name = m ? m[2] : p, k = flat(norm(name)); return { q, name, x: map.get(k) || map.get(k.replace(/^steel /, "")) || map.get(k.split(" ").reverse().join(" ")) || null }; });
}
function gear(s, b, C, c, bg) {
  if (!C.armory) return; const pk = list(c && c.equipment_packages)[b.gear.pack], parts = [...(b.gear.how === "pack" && pk ? parseGear(pk.items, C) : []), ...(b.gear.how === "pack" && b.gear.bg !== false && bg && list(bg.suggested_equipment)[0] ? parseGear(list(bg.suggested_equipment)[0].items, C) : []), ...list(b.gear.extra).map(n => ({ q: n.q || 1, name: n.name, x: [...C.armory.weapons, ...C.armory.armor, ...list(C.gear)].find(y => y.name === n.name) }))];
  const prof = String(s.prof_weapons || ""), W = [], I = []; for (const p of parts) { const nm = p.name[0].toUpperCase() + p.name.slice(1); if (p.x && p.x.kind === "Weapon") { W.push({ ...toWeapon(p.x, knows(prof, p.x)), _b: "g" + p.x.name }); I.push({ ...toItem(p.x, p.q), _b: "g" + p.x.name, weapon_link: p.x.name }); } else if (p.x && /Armor|Shield/.test(p.x.kind || "")) { Object.assign(s, wear(p.x)); I.push({ ...toItem(p.x, p.q), _b: "g" + p.x.name, worn: true }); } else I.push({ ...(p.x ? toItem(p.x, p.q) : { name: nm, qty: String(p.q), weight: "", notes: "" }), name: nm, _b: "g" + nm }); }
  const mg = (cur, mine) => { const a = list(cur).filter(x => !(x._b && x._b[0] === "g")), seen = new Set(); return [...a, ...mine.filter(x => !seen.has(x._b) && seen.add(x._b))]; }; s.weapons = mg(s.weapons, W); s.inventory = mg(s.inventory, I); if (s.ac_auto == null) s.ac_auto = true; const g = b.gear.how === "gold" ? b.gear.gold : 0; if (b.fresh || g) s.gold = String(g || s.gold || ""); b.gear.kept = !b.fresh;
}
export const startGold = c => +(/(\d+)\s*(?:<\/strong>)?\s*gold/i.exec(plain(c && c.starting_equipment)) || [])[1] || 0;

/* everything the builder needs. Big lists load only when a step needs them. */
export async function content() { const [classes, subs, heritages, cultures, backgrounds, destinies] = await Promise.all(["Class", "Subclass", "Heritage", "Culture", "Background", "Destiny"].map(load)); return { classes: classes.filter(c => !c.is_locked).map(c => ({ ...c, features: list(c.features).map(f => { const t = plain(f.description).slice(0, 220), m = /^(?:also |starting |beginning )?(?:at|when you reach|once you reach) (\d+)(?:st|nd|rd|th)/i.exec(t); return m && list(f.levels).length === 1 && +f.levels[0] < +m[1] ? { ...f, levels: [...t.matchAll(/\b(\d+)(?:st|nd|rd|th)\b/g)].map(x => +x[1]) } : f; }) })), subs, heritages, cultures, backgrounds, destinies }; }
export async function deep() { const [spells, traditions, feats, knacks, gear, a] = await Promise.all([load("Spell"), load("Tradition"), load("Feat"), load("MartialKnack"), load("MundaneEquipment"), armory()]); return { spells, traditions, feats, knacks, gear, armory: a, tools: [...new Set(gear.filter(g => /tool|instrument|gaming/i.test(plain(g.type))).map(g => plain(g.name)))] }; }
