/* Works out every number on a character sheet from js/rules.js. No page code here, so it can be tested on its own.
   Characters are stored the way they always were (sheet_data). A number somebody typed stays theirs:
   only fields the sheet already filled in, or ones with their own "_auto" switch turned on, are worked out. */
import { isNext, using, RULES, sum, pieces } from "./rules.js";
export const num = v => { const n = parseFloat(String(v ?? "").replace(/^\+/, "").replace(/−/g, "-")); return isNaN(n) ? 0 : n; };
export const sign = n => (n >= 0 ? "+" : "−") + Math.abs(n);
const store = n => n >= 0 ? "+" + n : String(n);                       // how the old sheet writes a bonus
const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
export const AB = RULES.abilities.map(a => a[0]), ABN = Object.fromEntries(RULES.abilities.map(a => [a[0], a[1]]));
export const abKey = v => { const s = String(v || "").toLowerCase().slice(0, 3); return AB.includes(s) ? s : ""; };
const NAMES = { ...ABN, prof: "Proficiency bonus", "8": "Base", "10": "Base" };

/* a commoner's 8th level doesn't count against character level (Common No More) */
const freeLevel = (s, lv) => lv > 8 && list(s.classes_list).some(c => c && /^commoner$/i.test(String(c.name || "").trim()) && parseInt(c.level) >= 8) ? 1 : 0;
export const level = (s, char) => { const n = list(s.classes_list).reduce((n, c) => n + (parseInt(c.level) || 0), 0); return n - freeLevel(s, n) || num(s.total_level) || (char && num(char.level)) || 1; };
/* classes and a culture that got a new name: characters saved before still carry the old one */
const RENAMED = { runewright: "Praxist", legionnaire: "Armsman", starwright: "Starcaller", "runewright enclave": "Praxist Enclave" };
export const nameNow = n => RENAMED[String(n ?? "").trim().toLowerCase()] || n;
let POWER = {}, LITTLE = new Set();
export const powers = (classes, little) => { LITTLE = new Set(list(little).map(n => String(n).trim().toLowerCase())); POWER = Object.fromEntries(list(classes).filter(c => c.power).map(c => [String(c.name).trim().toLowerCase(), { half: "half_caster" }[c.power] || c.power])); };
export function vars(s, char) {
  const v = { level: level(s, char), prof: num(s.proficiency_bonus), warrior: 0, caster: 0, half_caster: 0, little: 0 }; for (const c of list(s.classes_list)) { const r = POWER[String(nameNow(c && c.name) || "").trim().toLowerCase()]; if (r in v) v[r] += parseInt(c.level) || 0; if (r !== "caster" && r !== "half_caster" && LITTLE.has(String(c && c.subclass || "").trim().toLowerCase())) v.little += parseInt(c.level) || 0; }
  for (const a of AB) { v[a] = num(s[a + "_mod"]); v[a + "_score"] = num(s[a + "_score"]); }
  return v;
}
const house = (campaign, k, v) => (campaign && campaign.homebrew_rules || []).reduce((n, id) => n + (RULES.house[id] && RULES.house[id][k] ? sum(RULES.house[id][k], v) : 0), 0);
export const houseBonus = (campaign, k, s, char) => house(campaign, k, vars(s, char));

/* Which ability a weapon uses: Finesse means the better of the two. */
export const weaponAb = (w, s) => { const a = String(w.attack_attr || "").toLowerCase(); return a.startsWith("fin") ? num(s.dex_mod) > num(s.str_mod) ? "dex" : "str" : abKey(a); };
export const dieOf = c => +(/d(\d+)/.exec(c && c.hit_die || "") || [])[1] || 0;

/* hit points: full die at 1st level of the first class, the average after that, unless rolls were written down */
export function hpParts(s, char) {
  const v = vars(s, char), out = []; let first = true, n = 0;
  for (const c of list(s.classes_list)) {
    const die = dieOf(c), lv = parseInt(c.level) || 0; if (!die || !lv) continue; const x = { ...v, die, con: 0 }; let got = 0;
    for (let i = 1; i <= lv; i++) { const r = c.hp_rolls && +c.hp_rolls[i]; got += first ? sum(RULES.hp.first, x) : r ? r : sum(RULES.hp.later, x); first = false; }
    n += lv; out.push([`${c.name || "Class"} ${lv} (d${die})`, got]);
  }
  if (n) out.push([`Constitution × ${n} level${n > 1 ? "s" : ""}`, v.con * n]);
  if (num(s.hp_bonus)) out.push(["Extra", num(s.hp_bonus)]);
  return out;
}
/* armor as damage reduction: how much it takes off a weapon hit, by the kind of armor */
export const soak = s => { const a = s.ac_armor; return !RULES.soak || !a || !a.base ? 0 : RULES.soak[a.dex === false ? "heavy" : a.max != null ? "medium" : "light"]; };
export function acParts(s) {
  const v = vars(s), a = s.ac_armor, out = [];
  if (RULES.soak) out.push(["Base", 10], ["Dexterity", v.dex]);
  else if (a && a.base) { out.push([s.armor_name || "Armor", a.base]); if (a.dex !== false) out.push([`Dexterity${a.max != null && v.dex > a.max ? ` (at most ${a.max})` : ""}`, a.max != null ? Math.min(a.max, v.dex) : v.dex]); }
  else out.push(...pieces(s.ac_base_formula || RULES.sums.unarmored_ac, v, NAMES).map(p => [p[0] === "Base" ? "No armor" : p[0], p[1]]));
  if (num(s.shield_bonus)) out.push(["Shield", num(s.shield_bonus)]); if (num(s.ac_bonus)) out.push(["Other bonus", num(s.ac_bonus)]);
  return out;
}
const saveBy = (s, a, v) => RULES.saves.level ? s[a + "_save_prof"] ? v.level : Math.floor(v.level / 2) : s[a + "_save_prof"] || RULES.saves.all ? v.prof : 0;
const total = p => p.reduce((n, x) => n + x[1], 0);

/* Everything the sheet fills in by itself. Returns only what is different, so a sheet nobody touched stays as it was. */
export function settle(s, campaign, char, locked) {
  const p = {}, put = (k, v) => { if (locked && locked.has(k)) return; if (String(s[k] ?? "") !== String(v)) p[k] = v; }, now = k => k in p ? p[k] : s[k];
  const lv = list(s.classes_list).reduce((n, c) => n + (parseInt(c.level) || 0), 0); put("total_level", lv ? String(lv) : s.total_level ?? "");
  if (s.prof_auto && lv) put("proficiency_bonus", store(sum(RULES.prof, { level: lv - freeLevel(s, lv) })));
  if (s.auto_calculate_modifiers) for (const a of AB) { const n = parseInt(s[a + "_score"]); put(a + "_mod", isNaN(n) ? "" : store(sum(RULES.mod, { score: n }))); }
  const w = { ...s, ...p }, v = vars(w, char), save = house(campaign, "save", v), skill = house(campaign, "skill", v);
  if (s.auto_calculate_saves) for (const a of AB) put(a + "_save", store(v[a] + saveBy(s, a, v) + save));
  if (s.auto_calculate_modifiers) put("initiative", store(v[abKey(s.initiative_attr) || "dex"]));
  if (s.auto_calculate_skills) {
    const fix = extra => k => { const n = (v[abKey(k.attr)] ?? v.str) + (k.proficient ? v.prof : s.jack_of_all_trades ? Math.floor(v.prof / 2) : 0) + extra, m = store(n); return k.mod === m ? k : { ...k, mod: m }; };
    for (const [k, x] of [["skills", skill], ["custom_skills", 0], ["custom_tools", 0]]) if (Array.isArray(s[k])) { const n = s[k].map(y => y ? fix(x)(y) : y); if (n.some((y, i) => y !== s[k][i])) p[k] = n; }
    for (const n of ["Perception", "Insight", "Stealth"]) { const k = list(now("skills")).find(x => x.name === n); put("passive_" + n.toLowerCase(), String(10 + (k ? num(k.mod) : skill))); }
  }
  if (Array.isArray(s.weapons)) {
    const n = s.weapons.map(x => {
      if (!x) return x; const m = v[weaponAb(x, w)] || 0, hit = store((x.proficient ? v.prof : 0) + m + num(x.magic_bonus)), dmg = store(m + num(x.magic_bonus)), o = {};
      if (x.auto_hit === true && String(x.hit_bonus ?? "") !== hit) o.hit_bonus = hit; if (x.auto_dmg === true && String(x.damage_bonus ?? "") !== dmg) o.damage_bonus = dmg;
      return Object.keys(o).length ? { ...x, ...o } : x;
    });
    if (n.some((x, i) => x !== s.weapons[i])) p.weapons = n;
  }
  if (s.hp_max_auto) { const h = hpParts(w, char); if (h.length) put("hp_max", String(Math.max(RULES.hp.least, total(h)))); }
  if (s.ac_auto) put("ac", String(total(acParts(w))));
  if (s.auto_carry_limits) {
    const q = v.str_score; put("max_weight", q ? String(sum(RULES.sums.carry, v)) : ""); put("max_bulky", String(sum(RULES.sums.bulky, v))); put("supply_max", q ? String(sum(RULES.sums.supply, v)) : ""); put("current_weight", String(weight(s)));
  }
  if (list(s.man_list).length || /warrior/.test(RULES.sums.exertion) && v.warrior || num(s.man_exertion_max) || s.man_exertion_auto) {
    if (s.man_save_dc_auto !== false) put("man_save_dc", String(sum(RULES.sums.maneuver_dc, v) + (v[abKey(s.man_save_dc_ability) || "str"]) + num(s.man_save_dc_bonus)));
    if (s.man_exertion_auto !== false) put("man_exertion_max", String(sum(RULES.sums.exertion, v) + num(s.man_exertion_bonus) + house(campaign, "exertion", v)));
  }
  const cast = (ab, x, dcB, atB) => ab ? [String(sum(RULES.sums.spell_dc, v) + v[ab] + num(dcB)), store(sum(RULES.sums.spell_attack, v) + v[ab] + num(atB))] : null;
  const c = cast(abKey(s.spell_casting_ability), s, s.spell_save_dc_bonus, s.spell_attack_bonus);
  if (c) { if (s.spell_save_dc_auto !== false) put("spell_save_dc", c[0]); if (s.spell_attack_auto !== false) put("spell_attack_mod", c[1]); }
  if (Array.isArray(s.spellcasting_sources)) {
    const n = s.spellcasting_sources.map(x => { const y = x && cast(abKey(x.ability), x, x.save_dc_bonus, x.attack_bonus), o = {}; if (!y) return x; if (x.save_dc_auto !== false && String(x.save_dc ?? "") !== y[0]) o.save_dc = y[0]; if (x.attack_auto !== false && String(x.attack_mod ?? "") !== y[1]) o.attack_mod = y[1]; return Object.keys(o).length ? { ...x, ...o } : x; });
    if (n.some((x, i) => x !== s.spellcasting_sources[i])) p.spellcasting_sources = n;
  }
  if (Array.isArray(s.features_tabs)) {
    const n = s.features_tabs.map(t => { if (!t || !Array.isArray(t.items)) return t; const items = t.items.map(i => { if (!i || !i.max_f) return i; const m = String(Math.max(1, sum(i.max_f, v))); return String(i.max ?? "") === m ? i : { ...i, max: m }; }); return items.some((x, i) => x !== t.items[i]) ? { ...t, items } : t; });
    if (n.some((x, i) => x !== s.features_tabs[i])) p.features_tabs = n;
  }
  return p;
}
export const settled = (s, campaign, char, locked) => { const p = settle(s, campaign, char, locked); return Object.keys(p).length ? { ...s, ...p } : s; };

/* Numbers somebody typed over before there was a switch for it: they stay as typed until the player asks for ours. */
const TYPED = { man_save_dc: "man_save_dc_auto", man_exertion_max: "man_exertion_auto", spell_save_dc: "spell_save_dc_auto", spell_attack_mod: "spell_attack_auto" };
export function typed(s, campaign, char) {
  const p = settle(s, campaign, char), out = new Set();
  for (const k in TYPED) if (k in p && s[TYPED[k]] !== true && !(k === "man_save_dc" && s[k] === "10") && String(s[k] ?? "").trim() && (num(s[k]) !== num(p[k]) || !/^[+−-]?\d+$/.test(String(s[k]).trim()))) out.add(k);
  return out;
}

export function weight(s) {
  let w = list(s.inventory).reduce((n, i) => i.not_carried ? n : n + num(i.weight) * num(i.qty), 0);
  if (s.coin_weight !== false) { const per = num(s.coins_per_pound) || RULES.sums.coins_per_pound; w += ["copper", "silver", "electrum", "gold", "platinum"].reduce((n, k) => n + num(s[k]), 0) / per; for (const c of list(s.custom_currencies)) w += num(c.amount) / (num(c.coins_per_pound) || per); }
  return Math.round(w * 100) / 100;
}

/* Item Slots, from the weight in pounds. Small things that count as nothing one by one still add up. */
export function slotsUsed(s) {
  const each = w => w < 1 ? 0 : w <= 10 ? 1 : w <= 30 ? 2 : Math.ceil(w / 10); let n = num(s.wounds) + (RULES.noSupply || RULES.usage ? 0 : Math.ceil(num(s.supply_current) / 5));
  for (const i of list(s.inventory)) { if (i.not_carried) continue; const w = num(i.weight), q = String(i.qty ?? "") === "" ? 1 : num(i.qty); n += w >= 1 ? each(w) * q : each(w * q); } return n;
}

/* "Where does this number come from?" for the sheet's little sums */
export function why(s, k, campaign, char) {
  const v = vars(s, char), P = "Proficiency bonus";
  if (k === "ac") return acParts(s); if (k === "hp") return hpParts(s, char);
  if (k === "initiative") { const a = abKey(s.initiative_attr) || "dex"; return [[ABN[a], v[a]], ...(num(s.initiative_bonus) ? [["Bonus", num(s.initiative_bonus)]] : [])]; }
  if (k === "prof") return [["Level " + v.level, sum(RULES.prof, v)]];
  if (k.startsWith("save:")) { const a = k.slice(5), h = house(campaign, "save", v); return [[ABN[a], v[a]], ...(saveBy(s, a, v) ? [[RULES.saves.level ? s[a + "_save_prof"] ? "Your level" : "Half your level" : P, saveBy(s, a, v)]] : []), ...(h ? [["Campaign rule", h]] : [])]; }
  if (k.startsWith("skill:")) { const x = [...list(s.skills), ...list(s.custom_skills), ...list(s.custom_tools)].find(y => y.name === k.slice(6)); if (!x) return []; const a = abKey(x.attr) || "str", h = list(s.skills).includes(x) ? house(campaign, "skill", v) : 0; return [[ABN[a], v[a]], ...(x.proficient ? [[P, v.prof]] : s.jack_of_all_trades ? [["Half proficiency", Math.floor(v.prof / 2)]] : []), ...(h ? [["Campaign rule", h]] : [])]; }
  if (k === "man_dc") { const a = abKey(s.man_save_dc_ability) || "str"; return [["Base", 8], [P, v.prof], [ABN[a], v[a]], ...(num(s.man_save_dc_bonus) ? [["Bonus", num(s.man_save_dc_bonus)]] : [])]; }
  if (k === "exertion") return [[RULES.sums.exertion === "2 * prof" ? "Twice your proficiency bonus" : RULES.sums.exertion.replace("warrior", "warrior level"), sum(RULES.sums.exertion, v)], ...(num(s.man_exertion_bonus) ? [["Bonus", num(s.man_exertion_bonus)]] : []), ...(house(campaign, "exertion", v) ? [["Campaign rule", house(campaign, "exertion", v)]] : [])];
  if (k === "spell_dc" || k === "spell_attack") { const a = abKey(s.spell_casting_ability); return a ? [...(k === "spell_dc" ? [["Base", 8]] : []), [P, v.prof], [ABN[a], v[a]], ...(num(s[k === "spell_dc" ? "spell_save_dc_bonus" : "spell_attack_bonus"]) ? [["Bonus", num(s[k === "spell_dc" ? "spell_save_dc_bonus" : "spell_attack_bonus"])]] : [])] : []; }
  return [];
}

/* When is it used? Read from the text, unless the player said so themselves. */
export function when(text, set) {
  if (set) return set; const t = String(text || "").toLowerCase(), at = re => { const m = re.exec(t); return m ? m.index : Infinity; };
  const b = at(/\b(as|use|using|take|spend|with) (a|your|one) bonus action\b|^1 bonus action|^bonus action/), r = at(/\b(as|use|using|take|spend|with) (a|your|one) reaction\b|^1 reaction|^reaction/), a = at(/\b(as|use|using|take|spend) (an|your|one) action\b|^1 action|^action\b|\bmagic action\b/);
  const m = Math.min(a, b, r); return m === Infinity ? "" : m === b ? "bonus" : m === r ? "reaction" : "action";
}
/* How often can it be used? Returns { max_f, reset_on, act } for the tracker, or null. */
const COUNT = { one: 1, once: 1, two: 2, twice: 2, three: 3, "three times": 3, four: 4, five: 5, six: 6 };
export function usesOf(text) {
  const t = String(text || "").replace(/\s+/g, " ").toLowerCase(), rest = /(short or long rest|long or short rest|short rest)/.test(t) ? "short" : /long rest/.test(t) ? "long" : ""; if (!rest) return null;
  const eq = /number of times equal to (?:your )?(twice your )?(proficiency bonus|(\w+) modifier)/.exec(t);
  if (eq) { const a = eq[3] && abKey(eq[3]); if (eq[3] && !a) return null; return { max_f: (eq[1] ? "2 * " : "") + (a || "prof"), reset_on: rest }; }
  const n = /(once|twice|three times|four times)(?: per| between| before you finish| each| every)[^.]{0,20}(?:short|long) rest/.exec(t) || /used this (?:feature|trait|ability|gift) (twice|three times|four times)/.exec(t); if (n) return { max_f: String(COUNT[n[1]] || 1), reset_on: rest };
  if (/once you(?:'ve| have)? (?:use|used|do|done|cast|activate|successfully)[^.]*(?:can't|cannot|can not|must finish)[^.]*rest/.test(t) || /(?:can't|cannot) (?:use|do so)[^.]*again until[^.]*rest/.test(t)) return { max_f: "1", reset_on: rest };
  return null;
}

/* Resting. Gives back { patch, notes }: what changes, and one line for each thing, so the player can read it first. */
export function rest(s, kind, opt = {}) {
  const R = RULES.rests[kind], p = {}, notes = [], back = (how, cur, max) => how === "all" ? max : how === "half" ? Math.min(max, cur + Math.max(1, Math.floor(max / 2))) : Math.min(max, cur + sum(how, vars(s)));
  const hpMax = num(s.hp_max), hp = num(s.hp_current);
  if (R.hp && hpMax && hp < hpMax) { p.hp_current = String(hpMax); notes.push(["Hit points", `${hp} to ${hpMax}`]); }
  if (R.temp === "clear" && num(s.hp_temp)) { p.hp_temp = ""; notes.push(["Temporary hit points", "gone"]); }
  if (R.exertion && num(s.man_exertion_max) && num(s.man_exertion_current) < num(s.man_exertion_max)) { p.man_exertion_current = String(num(s.man_exertion_max)); notes.push(["Exertion", "all back"]); }
  if (R.hitDice) {
    const all = list(s.classes_list).reduce((n, c) => n + diceMax(c), 0); let left = back(R.hitDice, 0, all), got = 0;
    const cs = list(s.classes_list).map(c => { const used = diceMax(c) - diceLeft(c), g = Math.min(used, left); if (!g) return c; left -= g; got += g; return { ...c, ...setDice(c, diceLeft(c) + g) }; });
    if (got) { p.classes_list = cs; notes.push(["Hit Dice", `${got} back`]); }
  }
  if (R.slots) {
    const sl = s.spell_slots || {}, any = Object.values(sl).some(x => x && num(x.used)); if (any) { p.spell_slots = Object.fromEntries(Object.entries(sl).map(([k, x]) => [k, x && num(x.used) ? { ...x, used: 0 } : x])); notes.push(["Spell slots", "all back"]); }
  }
  if (R.supply && num(s.supply_current)) { p.supply_current = String(Math.max(0, num(s.supply_current) - R.supply)); notes.push(["Supply", `${num(s.supply_current)} to ${p.supply_current}`]); }
  if (R.points) { const most = x => back(R.points, num(x[0]), num(x[1])), say = R.points === "all" ? "all back" : "half back";
    if (num(s.spell_points_max) && num(s.spell_points_current) < num(s.spell_points_max)) { p.spell_points_current = String(most([s.spell_points_current, s.spell_points_max])); notes.push([RULES.mana ? RULES.mana.n : "Spell points", say]); }
    const src = list(s.spellcasting_sources); if (src.some(x => Object.values(x.slots || {}).some(y => y && num(y.used)) || num(x.points_max) && num(x.points_current) < num(x.points_max))) { p.spellcasting_sources = src.map(x => ({ ...x, slots: R.slots ? Object.fromEntries(Object.entries(x.slots || {}).map(([k, y]) => [k, y ? { ...y, used: 0 } : y])) : x.slots, ...(num(x.points_max) ? { points_current: String(most([x.points_current, x.points_max])) } : {}) })); notes.push(["Other spellcasting", say]); }
  }
  const full = x => x && num(x.max) && R.uses.includes(x.reset_on) && String(x.current ?? "") !== "" && num(x.current) < num(x.max), refill = (k, name) => { const a = s[k]; if (!Array.isArray(a) || !a.some(full)) return; p[k] = a.map(x => full(x) ? (notes.push([x.name || name, "all uses back"]), { ...x, current: String(num(x.max)) }) : x); };
  const F = s.feats_list, fr = { short_rest: "short", long_rest: "long", dawn: "long" }, out = x => x && num(x.uses_max) && R.uses.includes(fr[x.uses_reset]) && num(x.uses_current) < num(x.uses_max); if (Array.isArray(F) && F.some(out)) p.feats_list = F.map(x => out(x) ? (notes.push([x.name || "Feat", "all uses back"]), { ...x, uses_current: String(num(x.uses_max)) }) : x);
  refill("custom_resources", "Resource"); refill("inventory", "Item");
  if (Array.isArray(s.features_tabs) && s.features_tabs.some(t => t && list(t.items).some(full))) p.features_tabs = s.features_tabs.map(t => t && Array.isArray(t.items) ? { ...t, items: t.items.map(x => full(x) ? (notes.push([x.name || "Feature", "all uses back"]), { ...x, current: String(num(x.max)) }) : x) } : t);
  if (R.tracks) for (const t of RULES.tracks) if (t.rest && num(s[t.k]) && (!t.haven || opt.haven || R.haven)) { p[t.k] = Math.max(0, num(s[t.k]) - t.rest); notes.push([t.n, `${num(s[t.k])} to ${p[t.k]}`]); }
  if (R.death && (num(s.death_passes) || num(s.death_fails))) { p.death_passes = 0; p.death_fails = 0; notes.push(["Death saves", "cleared"]); }
  return { patch: p, notes };
}
/* Hit Dice: older sheets keep them as left/most, or as how many are used */
export const diceMax = c => num(c.hit_dice_max) || parseInt(c.level) || 0;
export const diceLeft = c => String(c.hit_dice_remaining ?? "") !== "" ? Math.min(num(c.hit_dice_remaining), diceMax(c)) : Math.max(0, diceMax(c) - (/^\d+$/.test(String(c.hit_dice_used ?? "")) ? +c.hit_dice_used : 0));
export const setDice = (c, left) => { const l = Math.max(0, Math.min(diceMax(c), left)); return { hit_dice_remaining: String(l), hit_dice_used: String(diceMax(c) - l) }; };

/* Damage takes temporary hit points first; healing stops at the most. */
export function hurt(s, n) { const t = num(s.hp_temp), a = Math.min(t, n), p = { hp_current: String(Math.max(0, num(s.hp_current) - (n - a))) }; if (a) p.hp_temp = t - a ? String(t - a) : ""; return p; }
export function heal(s, n) { const m = num(s.hp_max), h = num(s.hp_current) + n, p = { hp_current: String(m ? Math.min(m, h) : h) }; if (num(s.hp_current) <= 0 && n > 0 && (s.death_passes || s.death_fails)) { p.death_passes = 0; p.death_fails = 0; } if (RULES.ap && num(s.hp_current) <= 0 && n > 0) p.just_up = true; return p; }
/* a new amount never adds to the old one: the bigger one stays */
export const shield = (s, n) => ({ hp_temp: String(Math.max(num(s.hp_temp), n)) });

export const roll = n => 1 + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * n);
/* "2d6+1d4+3" to [{n,sides}], and what is left over as a number */
export function parseDice(t) { const dice = []; let plus = 0; for (const m of String(t || "").replace(/−/g, "-").replace(/\s/g, "").matchAll(/([+-]?)(\d*)d(\d+)|([+-]?\d+)/gi)) if (m[3]) dice.push({ n: +(m[2] || 1), sides: +m[3], neg: m[1] === "-" }); else plus += +m[4]; return { dice, plus }; }

/* The new rules never touch the saved numbers: what they work out differently, and what is spent under them, is kept apart in sheet.next. */
const APART = [...AB.map(a => a + "_save"), "man_exertion_max", "man_exertion_current", "spell_points_max", "spell_points_current", "spell_slots", "spell_resource_mode", "just_up", "max_weight", "wounds", "usage"];
export function view(s, campaign, char) {
  if (!isNext() || !s) return s; const n = s.next || {}, v = vars(s, char), known = v.warrior || v.caster || v.half_caster || v.little, w = { ...s, ...n }, p = settle(w, campaign, char); for (const k of APART) if (k in p && (k !== "man_exertion_max" || v.warrior)) w[k] = p[k];
  if (v.warrior && n.man_exertion_current === undefined) w.man_exertion_current = w.man_exertion_max;
  const mana = (v.caster || v.half_caster || v.little ? sum(RULES.mana.full, v) + sum(RULES.mana.half, v) + sum(RULES.mana.little, v) + (RULES.mana.extra || [3, 2])[v.caster ? 0 : 1] : 0); if (known && mana) { w.spell_points_max = String(mana); w.spell_points_current = n.spell_points_current ?? String(mana); w.spell_resource_mode = "points"; w.spell_slots = Object.fromEntries(Object.keys(s.spell_slots || {}).map(k => [k, { ...s.spell_slots[k], max: 0, used: 0 }])); }
  if (RULES.soak && s.ac_auto) w.ac = String(total(acParts(w)));
  const x = list(((s.build || {}).picks || {}).nextra)[0]; if (x && !`${s.prof_languages}, ${s.prof_tools}`.toLowerCase().includes(String(x).toLowerCase())) w.new_extra = x;
  return w;
}
export function apart(s, p) { if (!isNext()) return p; const out = {}, n = {}; for (const k in p) (APART.includes(k) ? n : out)[k] = p[k]; return Object.keys(n).length ? { ...out, next: { ...(s.next || {}), ...n } } : out; }
export const settledNow = (...a) => using("now", () => settled(...a));
export const turnAp = s => { if (s.just_up) return 1; const c = list(s.active_conditions).map(x => String(x && x.name || x).toLowerCase()).join(" "), m = RULES.ap.max; return /stunned|paralyzed/.test(c) ? 1 : /slowed/.test(c) ? m - 1 : m; };
/* Constitution already gives Hit Points, so under the new rules its weapons add half of it to damage. */
export const nextWeapon = (w, s) => { if (!isNext() || w.auto_dmg !== true || weaponAb(w, s) !== "con") return w; const c = num(s.con_mod), n = num(w.damage_bonus) - c + Math.floor(c / 2); return { ...w, damage_bonus: n >= 0 ? "+" + n : String(n) }; };
