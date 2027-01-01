/* What each kind of entry shows: one description per kind, used by every list page and by the reader.
   Text always comes from the entry as it is; nothing here is saved. */
import { r as React, E as Link, c as url, b as db } from "./main.js";
import { Pic } from "./cover.js";
import { F as Favorite } from "./FavoriteButton.js";
import { R as Related } from "./RelatedEntities.js";
export const h = React.createElement;
const box = document.createElement("template");
const plains = new Map();
export const plain = s => {
  if (s == null || s === "") return ""; s = String(s); if (!/[<&]/.test(s)) return s.replace(/\s+/g, " ").trim();
  let v = plains.get(s); if (v === undefined) { box.innerHTML = s.replace(/<(\/p|br|\/li|\/div|\/h\d|\/td)\b/gi, " <$1"); v = box.content.textContent.replace(/\s+/g, " ").trim(); plains.set(s, v); } return v;
};
const has = v => Array.isArray(v) ? v.length > 0 : plain(v) !== "";
const list = v => v == null || v === "" ? [] : Array.isArray(v) ? v.filter(x => x != null && x !== "") : [v];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const nth = n => n + (["th", "st", "nd", "rd"][n] || "th");
const dot = s => plain(s).replace(/\.$/, "");
export const frac = v => { const m = /^(\d+)\/(\d+)$/.exec(v); return m ? m[1] / m[2] : v == null || v === "" || isNaN(v) ? Infinity : +v; };
const coin = { cp: .01, sp: .1, ep: .5, gp: 1, pp: 10 };
const cost = v => { const m = /([\d,.]+)\s*(cp|sp|ep|gp|pp)/i.exec(plain(v)); return m ? parseFloat(m[1].replace(/,/g, "")) * coin[m[2].toLowerCase()] : Infinity; };
const PRICES = [["Under 10 gp", 10], ["10 to 99 gp", 100], ["100 to 999 gp", 1000], ["1,000 to 9,999 gp", 10000], ["10,000 gp or more", Infinity]];
const silver = () => !!window.stRules && stRules() === "next", SILVER = PRICES.map(p => p[0].replace(/gp/g, "sp"));   // the new rules count in silver
const price = v => { const c = cost(v) * (silver() ? 10 : 1); return c === Infinity ? "No set price" : (silver() ? SILVER : PRICES.map(p => p[0]))[PRICES.findIndex(p => c < p[1] || p[1] === Infinity)]; };
const load = r => r.slots === null ? "" : r.slots !== undefined ? r.slots + (r.slots === 1 ? " slot" : " slots") : r.weight > 0 ? r.weight + " lb." : "";
const short = s => plain(s).split(/,| \(|;/)[0];
const RARITY = ["Common", "Uncommon", "Rare", "Very Rare", "Legendary", "Artifact", "Varies"], SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan", "Titanic"];
const ABIL = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const from = (words, s) => words.filter(w => new RegExp("\\b" + w + "\\b").test(s));
const ROMAN = ["Reflex", "I", "II", "III", "IV", "V", "VI", "VII"], psi = r => ROMAN[r.power_level || 0] || String(r.power_level);
const die = r => (/d(\d+)/.exec(plain(r.hit_die)) || [])[1];
/* pieces of an entry that hold smaller pieces: traits with choices, options with traits, tables to roll on */
const trait = t => ({ name: t.name || t.title, star: t.is_prominent, pre: t.prerequisites, html: t.description, pick: list(t.choices).length ? t.choices[0].count === 0 ? 0 : t.choices[0].count || 1 : 0, items: list(t.choices).map(c => ({ name: c.name, pre: c.prerequisites, html: c.description })) });
const option = o => ({ t: o.name, src: o.content_type, pre: o.prerequisites, html: o.description, more: o.notes, items: list(o.traits).map(trait) });
const rules = r => list(r.optional_rules).map((o, i) => ["Optional rule: " + (o.title || i + 1), o.content]);
const nums = a => list(a).slice().sort((x, y) => x.number - y.number).map(x => [x.number, x.text]);

/* filters and sorts that several kinds share */
const label = c => c === "Voidrunner" ? "Skyfarer" : c || "Official";
const source = { k: "source", l: "Source", get: r => [label(r.content_type)] };
const byName = { k: "name", l: "Name, A to Z", cmp: (a, b) => (a.name || "").localeCompare(b.name || "") };
const newest = { k: "new", l: "Newest first", cmp: (a, b) => (b.created_date || "").localeCompare(a.created_date || "") };
const up = (k, l, get, head) => ({ k, l, cmp: (a, b) => { const x = get(a), y = get(b); return x < y ? -1 : x > y ? 1 : 0; }, head });
const down = (k, l, get, head) => ({ k, l, cmp: (a, b) => { const x = get(a), y = get(b), p = x === Infinity, q = y === Infinity; return p || q ? p - q : x < y ? 1 : x > y ? -1 : 0; }, head });
const bySource = up("source", "Source", r => (r.content_type || "Official") === "Official" ? "" : label(r.content_type), r => label(r.content_type));
const needs = r => (has(r.structured_prerequisites) ? r.structured_prerequisites.map(p => plain(p.description)) : list(r.prerequisites_array).map(plain)).filter(Boolean);
const lvl = r => +r.level || 0, spellHead = r => lvl(r) ? nth(lvl(r)) + "-level spells" : "Cantrips";
const crHead = r => r.challenge_rating ? "Challenge " + r.challenge_rating : "No challenge rating";
const rar = r => list(r.rarities).length ? r.rarities : list(r.rarity), cats = r => list(r.categories).length ? r.categories : list(r.category);
const rarN = r => { const i = RARITY.indexOf(rar(r)[0]); return i < 0 ? 99 : i; };
const parts = r => ["v", "s", "m"].filter(c => r["components_" + c]).map(c => c.toUpperCase()).join(", ") + (r.components_m && has(r.material_component) ? ` (${plain(r.material_component)})` : "");
const more = r => r.concentration ? has(r.concentration_duration) ? "Concentration, " + plain(r.concentration_duration).replace(/^Up/, "up") : "Concentration" : "";
const lasts = r => { const d = plain(r.duration), c = more(r); return c && (!d || /concentration/i.test(d) || plain(r.concentration_duration).toLowerCase() === d.toLowerCase()) ? c : [d, c].filter(Boolean).join("; "); };
const crea = { art: r => null, line: r => [r.size, r.type].filter(Boolean).join(" "), chips: r => [r.challenge_rating && "CR " + r.challenge_rating, r.armor_class && "AC " + (/\d+/.exec(plain(r.armor_class)) || [""])[0], r.hit_points && /^\d/.test(plain(r.hit_points)) && "HP " + /\d+/.exec(plain(r.hit_points))[0]] };

/* tab(r): which tab an entry sits in. line: the one fact line under the name. chips: short facts. facts and body: what the reader shows. */
export const KINDS = {
  Spell: {
    title: "Spells", one: "spell", many: "spells", art: r => r.cover_image, sub: "Arcane knowledge and divine miracles", edit: "SpellEdit", page: "SpellDetail", read: true, hint: "Search by name, text or class",
    tabs: ["Standard", "Multiclass"], tab: r => list(r.schools).includes("Multiclass") ? "Multiclass" : "Standard",
    line: r => lvl(r) ? `${nth(lvl(r))}-level ${(r.school || "").toLowerCase()}` : `${r.school || ""} cantrip`.trim(),
    chips: r => [short(r.casting_time), plain(r.range), r.concentration && "Concentration", r.ritual && "Ritual"], also: r => list(r.classes).join(" "),
    sorts: [up("level", "Level, low to high", lvl, spellHead), down("leveld", "Level, high to low", lvl, spellHead), byName, up("school", "School", r => r.school || "~", r => r.school || "No school"), newest],
    facets: [{ k: "theme", l: "Theme", get: r => list(r.theme) }, 
      { k: "level", l: "Level", grid: 1, get: r => [lvl(r) ? String(lvl(r)) : "Cantrip"], ord: ["Cantrip", "1", "2", "3", "4", "5", "6", "7", "8", "9"] },
      { k: "class", l: "Class", get: r => list(r.classes).map(c => c.trim()) },
      { k: "school", l: "School", get: r => list(r.school) },
      { k: "time", l: "Casting time", get: r => { const s = plain(r.casting_time).toLowerCase(), ap = /^[0-3] ap/.exec(s); return ap ? [ap[0].toUpperCase()] : s ? [/bonus/.test(s) ? "Bonus action" : /reaction/.test(s) ? "Reaction" : /\baction/.test(s) ? "Action" : "Longer"] : []; }, ord: ["1 AP", "2 AP", "3 AP", "Action", "Bonus action", "Reaction", "Longer"] },
      { k: "traits", l: "Details", all: 1, get: r => [r.concentration ? "Concentration" : "No concentration", r.ritual && "Ritual", has(r.rare_variants) && "Has rare variants", !r.components_m && "No materials"].filter(Boolean), ord: ["Concentration", "No concentration", "Ritual", "No materials", "Has rare variants"] },
      { k: "tags", l: "Tags", all: 1, get: r => list(r.schools).filter(t => t !== "Multiclass") }, source],
    facts: r => [["Theme", r.theme], ["Casting time", plain(r.casting_time) + (r.ritual ? " (ritual)" : "")], ["Mana", r.mana > 0 ? String(r.mana) : ""], ["Range", r.range], ["Target", r.target], ["Area", plain(r.area) && /\b(sphere|circle|cube|cone|line|cylinder|square|hemisphere|emanation|wall|radius|special|building)\b/i.test(plain(r.area)) ? r.area : [plain(r.area), plain(r.area_shape)].filter(Boolean).join(", ")], ["Components", parts(r)], ["Duration", lasts(r)], ["Saving throw", /^none$/i.test(plain(r.saving_throw)) ? "" : r.saving_throw], ["Classes", list(r.classes).slice().sort((a, b) => a.localeCompare(b)).join(", ")], ["Tags", list(r.schools).join(", ")], ["Association", r.association], ["Prerequisites", r.prerequisites]],
    body: r => [["", r.flavor_text, "lead"], ["", r.description], [r.mana === undefined ? "At higher levels" : "With more Mana", r.at_higher_levels], ["Level scaling", r.level_scaling], ...list(r.optional_rules).map(o => [o.title || "Optional rule", o.content]), ...list(r.rare_variants).map(v => ["Rare variant: " + (v.name || ""), v.description]), ["Lore", r.lore]],
    quick: [["level", "Level", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]], ["school", "Classical School", ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"]], ["addClass", "Add Class"], ["content_type", "Content Type", ["Official", "Voidrunner", "Veranthea", "Planestrider", "Pets & Sidekicks", "Homebrew", "Ecology of Gravitas", "Martial Artistry", "Mike Mylers Modules"]], ["ritual", "Ritual", ["true", "false"]], ["concentration", "Concentration", ["true", "false"]], ["is_public", "Public", ["true", "false"]]]
  },
  Feat: {
    title: "Feats", one: "feat", many: "feats", sub: "Special abilities to customize your character", edit: "FeatEdit", page: "FeatDetail", read: true, hint: "Search by name, text or prerequisite",
    line: r => r.level > 0 ? "Stage " + r.level + " feat" : "Feat", chips: r => [needs(r).length ? "Needs " + needs(r).join("; ").replace(/^(An?|Any|The|Must|One|Two|Have) /, w => w.toLowerCase()) : "No prerequisites", r.has_synergy && "Synergy"], also: r => needs(r).join(" "),
    sorts: [byName, up("stage", "Stage, low to high", lvl, r => lvl(r) ? "Stage " + lvl(r) : "No stage"), down("staged", "Stage, high to low", lvl, r => lvl(r) ? "Stage " + lvl(r) : "No stage"), bySource, newest],
    facets: [
      { k: "stage", l: "Stage", grid: 1, get: r => [lvl(r) ? String(lvl(r)) : "None"], ord: ["1", "2", "3", "4", "None"] },
      { k: "pre", l: "Prerequisites", get: r => [needs(r).length ? "Has a prerequisite" : "No prerequisites"], ord: ["No prerequisites", "Has a prerequisite"] },
      { k: "kind", l: "What it needs", get: r => [...new Set(list(r.structured_prerequisites).map(p => p.type).filter(t => t && t !== "None"))] },
      { k: "asi", l: "Ability score", get: r => from(ABIL, plain(r.ability_score_increase)), ord: ABIL },
      { k: "syn", l: "Synergy", get: r => [r.has_synergy ? "Has synergy" : "No synergy"], ord: ["Has synergy", "No synergy"] }, source],
    facts: r => [["Prerequisites", needs(r).join("; ")], ["Ability score increase", r.ability_score_increase]],
    body: r => [["", r.description], ...list(r.notes).map(n => [n.title || "Note", n.content])],
    quick: [["level", "Stage (Level)", ["0", "1", "2", "3", "4"]], ["content_type", "Content Type", ["Official", "Voidrunner", "Veranthea", "Planestrider", "Pets & Sidekicks", "Homebrew", "Ecology of Gravitas", "Martial Artistry", "Mike Mylers Modules"]], ["is_public", "Public", ["true", "false"]]]
  },
  PsionicPower: {
    title: "Powers", one: "power", many: "powers", sub: "Reflexes are free. Every other power costs psionic points equal to its level.", edit: "PowerEdit", page: "PowerDetail", read: true,
    line: r => r.power_level ? `Level ${psi(r)} ${list(r.disciplines).join(", ").toLowerCase()} power` : `${list(r.disciplines).join(", ")} reflex`.trim(), chips: r => [short(r.manifestation_time), plain(r.range), r.concentration && "Concentration"], also: r => list(r.disciplines).join(" "),
    sorts: [up("level", "Level, low to high", r => r.power_level || 0, r => r.power_level ? "Level " + psi(r) : "Reflexes"), down("leveld", "Level, high to low", r => r.power_level || 0, r => r.power_level ? "Level " + psi(r) : "Reflexes"), byName, up("disc", "Discipline", r => list(r.disciplines)[0] || "~", r => list(r.disciplines)[0] || "No discipline")],
    facets: [{ k: "level", l: "Level", grid: 1, get: r => [psi(r)], ord: ROMAN }, { k: "disc", l: "Discipline", get: r => list(r.disciplines) },
      { k: "time", l: "Time", get: r => { const s = plain(r.manifestation_time).toLowerCase(); return s ? [/bonus/.test(s) ? "Bonus action" : /reaction/.test(s) ? "Reaction" : /\baction/.test(s) ? "Action" : "Longer"] : []; }, ord: ["Action", "Bonus action", "Reaction", "Longer"] },
      { k: "conc", l: "Concentration", get: r => [r.concentration ? "Concentration" : "No concentration"], ord: ["Concentration", "No concentration"] }, source],
    facts: r => [["Psionic points", r.points ? String(r.points) : ""], ["Manifestation time", r.manifestation_time], ["Range", r.range], ["Target", r.target], ["Area", r.area], ["Duration", lasts(r)], ["Components", r.components], ["Saving throw", r.saving_throw], ["Prerequisites", r.prerequisites]],
    body: r => [["", r.description], ["Surge", r.surge], ["At higher power levels", r.at_higher_levels], ["Level scaling", r.level_scaling]]
  },
  MartialKnack: {
    title: "Knacks", one: "knack", many: "knacks", sub: "A shared pool of additional options. Martial Knacks are for martial characters; Wanderer Knacks are available only to certain characters with knacks.", edit: "MartialKnackEdit", page: "MartialKnackDetail", read: true,
    line: r => (r.knack_type || "martial") === "wanderer" ? "Wanderer Knack" : "Martial Knack", chips: r => [has(r.prerequisites) && "Needs " + plain(r.prerequisites).replace(/^(An?|Any|You've) /, w => w.toLowerCase())], sorts: [byName, newest],
    facets: [{ k: "type", l: "Type", get: r => [(r.knack_type || "martial") === "wanderer" ? "Wanderer" : "Martial"] }, { k: "pre", l: "Prerequisites", get: r => [has(r.prerequisites) ? "Has a prerequisite" : "No prerequisites"], ord: ["No prerequisites", "Has a prerequisite"] }],
    facts: r => [["Prerequisites", r.prerequisites]], body: r => [["", r.no_description ? "" : r.description, "lead"], ["", r.feature]]
  },
  MagicItem: {
    title: "Magic Items", one: "magic item", many: "magic items", sub: "Enchanted artifacts and wondrous items", edit: "MagicItemEdit", page: "MagicItemDetail", read: true, art: r => r.banner_image,
    line: r => `${rar(r).join(", ").replace(/, ([^,]+)$/, " or $1").toLowerCase()} ${cats(r).join(", ").toLowerCase()}`.trim().replace(/^./, c => c.toUpperCase()), chips: r => [plain(r.cost), ...list(r.tags)],
    sorts: [byName, up("rar", "Rarity, common first", rarN, r => rar(r)[0] || "No rarity"), down("rard", "Rarity, rarest first", rarN, r => rar(r)[0] || "No rarity"), up("cost", "Cost, low to high", r => cost(r.cost)), down("costd", "Cost, high to low", r => cost(r.cost)), up("cat", "Type", r => cats(r)[0] || "~", r => cats(r)[0] || "Other"), newest],
    facets: [{ k: "rar", l: "Rarity", get: rar, ord: RARITY }, { k: "cat", l: "Type", get: cats }, { k: "tag", l: "Details", all: 1, get: r => [...list(r.tags), !list(r.tags).includes("Attunement") && "No attunement"].filter(Boolean), ord: ["Attunement", "No attunement"] }, { k: "cost", l: "Cost", get: r => [price(r.cost)], ord: [...PRICES.map(p => p[0]), ...SILVER] }, source],
    facts: r => [["Cost", r.cost], ["Weight", r.weight > 0 ? r.weight + (r.weight == 1 ? " lb." : " lbs.") : ""], ["Details", list(r.tags).map(t => t + (r.tag_contexts && r.tag_contexts[t] ? ` (${plain(r.tag_contexts[t])})` : "")).join(", ")], ["Kind", r.subcategory]],
    body: r => [["", r.description], ...list(r.variants).map(v => [[v.variant_name, [v.rarity, v.cost].filter(Boolean).join(", ")].filter(Boolean).join(" · "), v.description]), ["Crafting components", r.crafting_components]]
  },
  MundaneEquipment: {
    title: "Equipment", one: "item", many: "items", sub: "Everyday tools, gear, and supplies", edit: "MundaneEquipmentEdit", page: "MundaneEquipmentDetail", read: true, art: r => r.banner_image,
    line: r => r.type || "", chips: r => [plain(r.cost), load(r)],
    sorts: [byName, up("type", "Type", r => r.type || "~", r => r.type || "Other"), up("cost", "Cost, low to high", r => cost(r.cost)), down("costd", "Cost, high to low", r => cost(r.cost)), up("wt", "Weight, light to heavy", r => r.weight > 0 ? +r.weight : Infinity), newest],
    facets: [{ k: "type", l: "Type", get: r => list(r.type) }, { k: "cost", l: "Cost", get: r => [price(r.cost)], ord: [...PRICES.map(p => p[0]), ...SILVER] }, source],
    facts: r => [["Cost", r.cost], r.slots !== undefined ? ["Item Slots", r.slots === null ? "" : String(r.slots)] : ["Weight", r.weight > 0 ? r.weight + (r.weight == 1 ? " lb." : " lbs.") : ""]],
    body: r => [["", r.description], ...list(r.variants).map(v => [[v.variant_name, [v.cost, v.slots !== undefined ? v.slots !== null && load(v) : v.weight > 0 && v.weight + " lbs."].filter(Boolean).join(", ")].filter(Boolean).join(" · "), v.description])]
  },
  ExplorationChallenge: {
    title: "Exploration Challenges", one: "challenge", many: "challenges", sub: "Environmental hazards, obstacles, and encounters for your adventures", edit: "ExplorationChallengeEdit", page: "ExplorationChallengeDetail", read: true,
    line: r => [r.tier && "Tier " + r.tier, r.type].filter(Boolean).join(" ").replace(/^./, c => c.toUpperCase()), chips: r => [r.challenge_rating && "CR " + r.challenge_rating, r.dc && "DC " + r.dc, cap(r.area)],
    sorts: [byName, up("cr", "Challenge, low to high", r => frac(r.challenge_rating), crHead), down("crd", "Challenge, high to low", r => frac(r.challenge_rating), crHead), up("tier", "Tier", r => frac(r.tier), r => r.tier ? "Tier " + r.tier : "No tier")],
    facets: [{ k: "tier", l: "Tier", grid: 1, get: r => list(r.tier).map(String) }, { k: "type", l: "Type", get: r => list(cap(r.type)) }, { k: "area", l: "Area", get: r => list(cap(r.area)), ord: ["Immediate", "Local", "Intermediate", "Greater", "Region"] }, { k: "region", l: "Region", get: r => list(r.regions) }, { k: "cr", l: "Challenge rating", grid: 1, get: r => list(r.challenge_rating), num: 1 }, source],
    facts: r => [["Challenge rating", r.challenge_rating], ["Experience", r.xp && r.xp + " XP"], ["DC", r.dc], ["Area", [cap(r.area), plain(r.area_time).replace(/^\(|\)$/g, "")].filter(Boolean).join(", ")], ["Regions", list(r.regions).join(", ")]],
    body: r => [["", r.description], ...list(r.custom_sections).map(s => [s.title, s.content])]
  },
  Monster: {
    title: "Monsters", one: "creature", many: "creatures", sub: "Creatures and adversaries for your adventures", edit: "MonsterEdit", page: "MonsterDetail", ...crea, art: r => r.banner_image,
    tabs: ["Monsters", "Plants", "Endemic Life"], tab: r => ({ plants: "Plants", endemic: "Endemic Life" })[r.monster_tab] || "Monsters",
    sorts: [byName, up("cr", "Challenge, low to high", r => frac(r.challenge_rating), crHead), down("crd", "Challenge, high to low", r => frac(r.challenge_rating), crHead), up("type", "Type", r => r.type || "~", r => r.type || "No type"), up("size", "Size, small to large", r => SIZES.indexOf(r.size), r => r.size || "No size"), bySource, newest],
    facets: [{ k: "cr", l: "Challenge rating", grid: 1, num: 1, get: r => list(r.challenge_rating) }, { k: "type", l: "Type", get: r => list(r.type) }, { k: "role", l: "Role", get: r => String(r.role || "").split(" / ").filter(Boolean) }, { k: "size", l: "Size", get: r => list(r.size), ord: SIZES }, { k: "terrain", l: "Terrain", get: r => list(r.terrains) }, { k: "tags", l: "Kind", get: r => list(r.tags) }, source]
  },
  Summon: {
    title: "Summons", one: "summon", many: "summons", sub: "Summoned creatures and companions", edit: "SummonEdit", page: "SummonDetail", ...crea, art: r => r.banner_image || r.cover_image, also: r => list(r.variants).map(v => v.variant_name).join(" "),
    sorts: [byName, up("type", "Type", r => r.type || "~", r => r.type || "No type")], facets: [{ k: "type", l: "Type", get: r => list(r.type) }, { k: "size", l: "Size", get: r => list(r.size), ord: SIZES }, source]
  },
  Class: {
    title: "Classes", one: "class", many: "classes", sub: "Classes define your core abilities and combat role in the world.", edit: "ClassEdit", page: "ClassDetail", art: r => r.cover_image, tint: r => r.class_color,
    tabs: ["Standard", "Motif", "Prestige"], tab: r => r.is_prestige ? "Prestige" : r.is_motif ? "Motif" : "Standard",
    notes: { Motif: ["About Motif Classes", "Motif classes typically only go up to 8th level and are intentionally very strong — granting powerful abilities early on. Always consult your Narrator before taking a motif class, and verify the source material."], Prestige: ["About Prestige Classes", "Prestige classes are short, specialised paths that you add to another class. They typically only go up to 3 levels and require specific prerequisites (feats, class levels, skills, etc.). Always consult your Narrator before taking a prestige class."] },
    line: r => r.tagline, chips: r => [die(r) && "d" + die(r) + " Hit Die", dot(r.primary_ability)],
    sorts: [byName, up("die", "Hit Die, small to large", r => +die(r) || 0, r => die(r) ? "d" + die(r) : "No Hit Die"), down("died", "Hit Die, large to small", r => +die(r) || 0, r => die(r) ? "d" + die(r) : "No Hit Die"), bySource, newest],
    facets: [{ k: "abil", l: "Primary ability", get: r => from(ABIL, plain(r.primary_ability)), ord: ABIL }, { k: "die", l: "Hit Die", grid: 1, get: r => die(r) ? ["d" + die(r)] : [], ord: ["d6", "d8", "d10", "d12"] }, { k: "save", l: "Saving throws", get: r => from(ABIL, plain(r.saving_throws)), ord: ABIL }, { k: "armor", l: "Armor", get: r => { const s = plain(r.armor_proficiencies).toLowerCase(); return s ? /all armor/.test(s) ? ["Light", "Medium", "Heavy"] : [["light", "Light"], ["medium", "Medium"], ["heavy", "Heavy"], ["shield", "Shields"]].filter(a => s.includes(a[0])).map(a => a[1]) : []; }, ord: ["Light", "Medium", "Heavy", "Shields"] }, source]
  },
  Subclass: {
    title: "Subclasses", one: "subclass", many: "subclasses", sub: "Specialized paths and archetypes", edit: "SubclassEdit", page: "SubclassDetail", art: r => r.cover_image, line: r => r.calling ? "Calling for any class" : r.class_name ? r.class_name + " subclass" : "", chips: r => [r.is_extra && "Alt: " + (r.extra_original || "Original")], also: r => [r.class_name, r.was].filter(Boolean).join(" "),
    tabs: ["Callings", "One class", "Library"], tab: r => r.calling ? "Callings" : r.library ? "Library" : "One class", notes: { Callings: ["Callings", "A theme that any class can take in place of its archetype."], Library: ["The Library", "These are the longer pages from before. Everything here still works and can still be played. Each one is also gathered in a shorter, broader page."] },
    sorts: [byName, up("class", "Class", r => r.class_name || "~", r => r.class_name || "No class"), bySource, newest], facets: [{ k: "class", l: "Class", get: r => list(r.class_name) }, source]
  },
  Heritage: {
    title: "Heritages", one: "heritage", many: "heritages", sub: "Unique species and reimagined ancestries", edit: "HeritageEdit", page: "HeritageDetail", art: r => r.cover_image, line: r => "", chips: r => [from(SIZES, plain(r.size)).join(" or "), /(\d+) Spaces/.test(plain(r.speed)) && "Speed " + /(\d+) Spaces/.exec(plain(r.speed))[1], (/(\d+) (?:feet|ft)/.exec(plain(r.speed)) || [])[1] && "Speed " + /(\d+) (?:feet|ft)/.exec(plain(r.speed))[1] + " ft.", r.is_extra && "Alt: " + (r.extra_original || "Original")],
    tabs: ["Standard", "Library"], tab: r => r.library ? "Library" : "Standard", also: r => r.was || "", notes: { Library: ["The Library", "These are the longer pages from before. Everything here still works and can still be played. Each one is also gathered in a shorter, broader page."] },
    sorts: [byName, bySource, newest], read: true,
    facts: r => [["Prerequisites", r.prerequisites]],
    body: r => [["", r.description], ...[[has(r.creature_type_label) ? r.creature_type_label : "Creature Type", r.creature_type], ["Size", r.size], ["Speed", r.speed], ["Ability Score Increase", r.ability_score_increase], ["Languages", r.bonus_language], ["Age", r.age], ["Alignment", r.alignment], ["Society", r.race_culture], ["Suggested Cultures", r.suggested_cultures], ["Variant Cultures", r.variant_cultures], ...list(r.named_variant_cultures).map(v => [v.name, v.content]), ...list(r.custom_fields).map(v => [v.label, v.content])],
      ...(r.is_compound && list(r.compound_variants).length ? [{ t: "Heritage Variants", items: r.compound_variants.map(v => ({ name: v.variant_name, facts: [["Creature Type", v.creature_type], ["Size", v.size], ["Speed", v.speed], ["Age", v.age], ["Alignment", v.alignment], ["Ability Score Increase", v.ability_score_increase], ["Languages", v.bonus_language]], items: list(v.variant_traits).map(trait) })) }] : [{ t: "Heritage Traits", html: r.traits_intro, items: list(r.traits).map(trait) }]),
      ...rules(r), ...list(r.options).map(option)],
    facets: [{ k: "size", l: "Size", get: r => from(SIZES, plain(r.size)), ord: SIZES }, { k: "speed", l: "Speed", get: r => { const m = /(\d+) (?:feet|ft)/.exec(plain(r.speed)); return m ? [m[1] + " ft."] : (/(\d+) Spaces/.exec(plain(r.speed)) || []).slice(0, 1); }, num: 1 }, source]
  },
  Culture: { title: "Cultures", one: "culture", many: "cultures", sub: "Unique societies and traditions", edit: "CultureEdit", page: "CultureDetail", art: r => r.cover_image, line: r => "", chips: r => list(r.traits).slice(0, 3).map(t => dot(t.name || t.title)), sorts: [byName, bySource, newest], read: true, light: true, body: r => [["", r.description], ["Languages", r.languages], { t: "Cultural Traits", items: list(r.traits).map(trait) }, ...list(r.options).map(option)], facets: [source] },
  Background: {
    title: "Backgrounds", one: "background", many: "backgrounds", sub: "Shape your character's past and skills", edit: "BackgroundEdit", page: "BackgroundDetail", art: r => r.cover_image, line: r => r.feature_name ? "Feature: " + dot(r.feature_name) : "", chips: r => [has(r.ability_score_increases) && from(ABIL, plain(r.ability_score_increases)).map(a => "+1 " + a).join(", "), dot(r.skill_proficiencies)], also: r => plain(r.skill_proficiencies),
    sorts: [byName, bySource, newest],
    read: true,
    facts: r => [["Prerequisites", r.prerequisites], ["Ability scores", r.ability_score_increases], ["Skills", r.skill_proficiencies], ["Tools", r.tool_proficiencies], ["Weapons", r.weapon_proficiencies], ["Specialties", r.bonus_specialties], ["Languages", r.languages], ["Also", r.nx ? "One more language or tool of your choice" : ""]],
    body: r => [["", r.description], ...list(r.custom_proficiency_tables).map(t => ({ t: t.table_name, roll: t.dice_notation, rows: list(t.entries).map(x => [x.roll_result, x.description]) })), ["Equipment", r.equipment], { t: "Suggested equipment", items: list(r.suggested_equipment).map(e => ({ facts: [["Cost", e.cost], ["Items", e.items]] })) },
      ["Feature: " + r.feature_name, r.feature_description], ["Adventures and advancement", r.adventures_and_advancement], { t: "Connections", roll: "d10", rows: nums(r.connections) }, { t: "Mementos", roll: "d10", rows: nums(r.mementos) }, ...(list(r.connections).length || list(r.mementos).length ? [] : [["Connection", r.connection], ["Memento", r.memento]]), ...rules(r)],
    facets: [{ k: "abil", l: "Ability score", get: r => from(ABIL, plain(r.ability_score_increases)), ord: ABIL }, { k: "skill", l: "Skill", get: r => from(["Acrobatics", "Animal Handling", "Arcana", "Athletics", "Culture", "Deception", "Engineering", "History", "Insight", "Intimidation", "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Religion", "Science", "Sleight of Hand", "Stealth", "Survival"], plain(r.skill_proficiencies)) }, source]
  },
  Destiny: { title: "Destinies", one: "destiny", many: "destinies", sub: "Define your character's driving purpose", edit: "DestinyEdit", page: "DestinyDetail", art: r => r.cover_image, line: r => "", chips: r => [], sorts: [byName, bySource], read: true, light: true, body: r => [["", r.description], ["Special feature", r.special_feature], ["Source of inspiration", r.source_of_inspiration], ["Inspiration feature", r.inspiration_feature], ["Fulfilling your destiny", r.fulfilling_your_destiny], ["Fulfillment feature", r.fulfillment_feature], { t: "Motivations", roll: "d6", rows: nums(r.motivations) }], facets: [source] },
  Tradition: { title: "Traditions", one: "tradition", many: "traditions", sub: "Master combat maneuvers and martial techniques", edit: "TraditionEdit", page: "TraditionDetail", art: r => r.cover_image, line: r => plain(r.summary), noSum: 1, chips: r => [list(r.maneuvers).length && list(r.maneuvers).length + " maneuvers", has(r.prerequisites) && "Needs " + dot(r.prerequisites)], also: r => list(r.maneuvers).map(m => m.name).join(" "), sorts: [byName, bySource], read: true, light: true, facts: r => [["Available to", r.available_to_classes], ["Prerequisites", r.prerequisites]],
    body: r => [["", r.description], ...[...new Set(list(r.maneuvers).map(m => m.degree || 1))].sort((a, b) => a - b).map(n => ({ t: nth(n) + "-degree maneuvers", items: r.maneuvers.filter(m => (m.degree || 1) === n).sort((a, b) => a.name.localeCompare(b.name)).map(m => ({ name: m.name, chips: [m.exertion_cost && m.exertion_cost + " exertion", m.action_type, m.is_stance && "Stance"], pre: m.prerequisites, html: [m.description, m.mechanics].filter(has).join("\n") })) }))], facets: [{ k: "pre", l: "Prerequisites", get: r => [has(r.prerequisites) ? "Has a prerequisite" : "No prerequisites"], ord: ["No prerequisites", "Has a prerequisite"] }, source] },
  Rule: {
    title: "Rules", one: "rule", many: "rules", sub: "Game rules and mechanics", edit: "RuleEdit", page: "RuleDetail", line: r => r.rule_category && r.rule_category !== r.parent_category ? r.rule_category : r.parent_category || "", chips: r => [r.is_pinned && "Start here"],
    tabs: ["Rules", "Custom Rules"], tab: r => r.category === "Custom" ? "Custom Rules" : "Rules",
    sorts: [{ k: "topic", l: "Topic", ctx: 1, head: r => r.parent_category || "General" }, byName, newest], facets: [{ k: "topic", l: "Topic", get: r => [r.parent_category || "General"] }, { k: "sec", l: "Section", get: r => r.rule_category && r.rule_category !== r.parent_category ? [r.rule_category] : [] }, source]
  },
  Tool: { title: "Tools & Resources", one: "tool", many: "tools", sub: "Helpful links and external resources", edit: "ToolEdit", href: r => r.url, line: r => { try { return new URL(r.url).hostname; } catch { return ""; } }, chips: r => [], sorts: [byName, newest], facets: [] },
  Condition: { title: "Conditions", one: "condition", many: "conditions", sub: "Status effects, tracked conditions, and mental stress effects", edit: "ConditionEdit", page: "ConditionDetail", line: r => r.category || r.type || "", chips: r => [], sorts: [byName], facets: [source] }
};
for (const k in KINDS) { const d = KINDS[k]; d.E = k; d.tabs = d.tabs || ["Standard"]; d.tab = d.tab || (() => "Standard"); d.notes = { ...d.notes }; }
export const summary = (d, r) => { if (d.noSum) return ""; const s = plain(r.summary) || plain(r.description) || plain(r.feature); return s.length > 260 ? s.slice(0, 260).replace(/\s\S*$/, "") + "…" : s; };

export const Rich = ({ html, className }) => h("div", { className: "prose prose-sm max-w-none " + (className || ""), dangerouslySetInnerHTML: { __html: html } });
const small = /^(a|an|and|at|by|for|from|in|of|on|or|the|to|with|where|not|this|than)$/;
const title = t => typeof t !== "string" ? t : t.split(" ").map((w, i) => i && (small.test(w) || /^[gsc]p$/.test(w)) ? w : w.replace(/^\(?[a-z]/, c => c.toUpperCase())).join(" ");
const Needs = ({ t }) => h("span", { key: t, "data-needs": "" }, t);
const Facts = ({ facts }) => { const f = facts.map(([k, v]) => [k, plain(v)]).filter(x => x[1]); return f.length ? h("dl", { className: "stl-facts" }, f.map(([k, v]) => h("div", { key: k }, h("dt", null, title(k)), h("dd", null, /^(Prerequisites|Available to|Requires|Classes)$/i.test(k) ? h(Needs, { t: v, key: v }) : [/\btime$/i.test(k) && window.stSym && window.stSym(v) ? h("span", { key: "y", className: "st-syms", dangerouslySetInnerHTML: { __html: window.stSym(v) } }) : null, v])))) : null; };
const Item = ({ i, sub }) => h("div", { className: sub ? "stl-sub" : "stl-item" },
  has(i.name) && h(sub ? "h5" : "h4", null, plain(i.name), i.star && h("span", { className: "stl-star" }, "Prominent")),
  list(i.chips).some(Boolean) && h("p", { className: "stl-c" }, i.chips.filter(Boolean).map((c, k) => { const y = window.stSym && window.stSym(c); return y ? h("span", { key: k, className: "st-syms", dangerouslySetInnerHTML: { __html: y } }) : h("span", { key: k }, c); })),
  has(i.pre) && h("p", { className: "stl-pre" }, h("b", null, "Prerequisites: "), h(Needs, { t: plain(i.pre), key: plain(i.pre) })),
  i.facts && h(Facts, { facts: i.facts }), has(i.html) && h(Rich, { html: i.html }),
  i.pick > 0 && h("p", { className: "stl-pick" }, `Choose ${i.pick}:`), list(i.items).map((x, k) => h(Item, { key: k, i: x, sub: true })));
function Table({ b }) {
  const [got, setGot] = React.useState(null), n = +(/^\d*d(\d+)$/i.exec(b.roll || "") || [])[1];
  return h(React.Fragment, null, n > 1 && h("button", { type: "button", className: "stl-btn", onClick: () => setGot(1 + Math.floor(Math.random() * n)) }, got ? "Roll again" : "Roll " + b.roll),
    h("p", { role: "status", className: "sr-only" }, got ? `Rolled ${got}: ${plain((b.rows.find(x => +x[0] === got) || [])[1])}` : ""),
    h("ol", { className: "stl-roll" }, b.rows.map((x, i) => h("li", { key: i, className: got === +x[0] ? "on" : undefined }, h("b", null, x[0]), h("span", null, plain(x[1]))))));
}
const Section = ({ b }) => { if (Array.isArray(b)) b = { t: b[0], html: b[1], cls: b[2] }; return h("section", null,
  b.t && h("h3", null, title(plain(b.t)), b.src && b.src !== "Official" && h("span", { className: "stl-src" }, label(b.src))), has(b.pre) && h("p", { className: "stl-pre" }, h("b", null, "Prerequisites: "), h(Needs, { t: plain(b.pre), key: plain(b.pre) })),
  has(b.html) && h(Rich, { html: b.html, className: b.cls === "lead" ? "stl-lead" : "" }), has(b.more) && h(Rich, { html: b.more }), b.rows && h(Table, { b }), list(b.items).map((x, i) => h(Item, { key: i, i: x }))); };
const filled = b => Array.isArray(b) ? has(b[1]) : has(b.html) || list(b.items).length > 0 || list(b.rows).length > 0;

/* the reader: the same order for every kind: picture, name, one line, facts, text */
export function Entry({ d, r, owner, top, onDeleted }) { if (r.broad) owner = false;
  const [full, setFull] = React.useState(!d.light || top ? r : null), [near, setNear] = React.useState([]), pos = r.detail_image_position || r.image_position;
  React.useEffect(() => { let on = true; if (d.light && !top) db.entities[d.E].filter({ id: r.id }).then(a => on && setFull(a[0] || r)).catch(() => on && setFull(r)); if (list(r.connected_feats).length) db.entities.Feat.list().then(a => on && setNear(a.filter(f => r.connected_feats.includes(f.id)))).catch(() => {}); return () => { on = false; }; }, [r]);
  const drop = async () => { if (!await window.__confirm(`Delete "${r.name}"?`)) return; try { await db.entities[d.E].delete(r.id); onDeleted && onDeleted(r); } catch (e) { window.__alert("Delete failed: " + e.message); } };
  const path = url(d.page) + "?id=" + r.id, line = d.line(r), sum = plain(r.summary), first = full ? plain(full.description) : "";
  return h("article", { className: "stl-entry" + (top ? " full" : ""), "data-entry": d.page },
    d.art && d.art(r) && h(Pic, { className: "stl-hero " + (top ? "page" : "side"), src: d.art(r), pos, eager: true }),
    h(top || "h2", { className: "stl-name", tabIndex: -1 }, r.name),
    h("p", { className: "stl-line" }, line, r.content_type && r.content_type !== "Official" && h("span", { className: "stl-src" }, label(r.content_type)), r.is_extra && h("span", { className: "stl-src" }, "Alternative version of " + (r.extra_original || "the original"))),
    d.facts && h(Facts, { facts: d.facts(r) }),
    sum && first && !first.startsWith(sum.slice(0, 40)) && sum !== line && h("p", { className: "stl-sum" }, sum),
    full ? (d.body ? d.body(full) : [["", full.description]]).filter(filled).map((b, i) => h(Section, { key: i, b })) : h("p", { role: "status" }, "Loading…"),
    near.length > 0 && h("section", null, h("h3", null, "Connected Feats"), h("ul", { className: "stl-near" }, near.map(f => h("li", { key: f.id }, h(Link, { to: url("FeatDetail") + "?id=" + f.id }, f.name))))),
    ["Feat", "Spell"].includes(d.E) && has(r.description) && h(Related, { description: r.description, excludeId: r.id, excludeType: d.E }),
    h("div", { className: "stl-acts" },
      !top && h(Link, { to: path, className: "stl-btn" }, "Open full page"),
      h(Favorite, { entityId: r.id, entityType: d.E, entityName: r.name, url: path }),
      owner && h(Link, { to: url(d.edit) + "?id=" + r.id, className: "stl-btn" }, "Edit"),
      owner && d.E === "Spell" && h("button", { type: "button", className: "stl-btn", onClick: () => { const { id, created_date, updated_date, created_by, ...c } = r; localStorage.setItem("spellTemplate", JSON.stringify({ ...c, name: c.name + " (Copy)" })); __vwin.location.href = url("SpellEdit") + "?fromTemplate=true"; } }, "Duplicate"),
      owner && h("button", { type: "button", className: "stl-btn warn", onClick: drop }, "Delete")));
}

/* the entry's own page */
export function entryPage(E, back) {
  const d = KINDS[E];
  return function EntryPage() {
    const id = new URLSearchParams(__vwin.location.search).get("id"), [r, setR] = React.useState(undefined), [owner, setOwner] = React.useState(false), [err, setErr] = React.useState("");
    const load = React.useCallback(() => { setErr(""); Promise.all([id ? db.entities[E].filter({ id }) : [], db.auth.me().catch(() => null)]).then(([a, m]) => { setR(a[0] || null); setOwner(!!m && m.role === "admin"); if (a[0]) document.title = a[0].name + " · Silver Tales"; }).catch(e => setErr(e.message)); }, [id]);
    React.useEffect(() => { load(); return () => { document.title = "Silver Tales Compendium"; }; }, [load]);
    const go = h(Link, { to: url(back), className: "stl-back" }, "‹ All " + d.many);
    return h("div", { className: "stl stl-page" }, h("nav", { "aria-label": "Breadcrumb" }, go),
      r ? h(Entry, { d, r, owner, top: "h1", onDeleted: () => { __vwin.location.href = url(back); } })
        : h("div", { className: "stl-empty" }, r === undefined && !err ? h("p", { role: "status" }, "Loading…") : h(React.Fragment, null, h("strong", null, err ? "This page didn't load." : `This ${d.one} wasn't found.`), h("p", null, err || "It may have been deleted or renamed."), err && h("button", { type: "button", className: "stl-btn main", onClick: load }, "Try again"), h(Link, { to: url(back), className: "stl-btn" }, "See all " + d.many))));
  };
}
