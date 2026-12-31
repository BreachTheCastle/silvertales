/* The numbers behind the character sheet and the builder. Change a rule here and both follow: nothing else has to be rebuilt.
   Formulas are plain text. They can use: the six abilities (str), their scores (str_score), prof, level, half(x), min(a,b), max(a,b). */
export const RULES = {
  maxLevel: 20,
  abilities: [["str", "Strength", "Climb, lift, break, hit hard up close."], ["dex", "Dexterity", "Dodge, sneak, aim, move with care."], ["con", "Constitution", "Stay healthy. Adds hit points at every level."],
    ["int", "Intelligence", "Know, reason, remember, investigate."], ["wis", "Wisdom", "Notice things, read people, sense danger."], ["cha", "Charisma", "Charm, scare, lead, perform."]],
  mod: "floor((score - 10) / 2)",
  prof: "2 + floor((level - 1) / 4)",
  scores: { max: 20, array: [15, 14, 13, 12, 10, 8], budget: 27, from: 8, to: 15, cost: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }, dice: { roll: 4, keep: 3, sides: 6 } },

  /* what each number on the sheet is made of */
  sums: {
    initiative: "dex", passive: "10", maneuver_dc: "8 + prof", spell_dc: "8 + prof", spell_attack: "prof", exertion: "2 * prof",
    unarmored_ac: "10 + dex", carry: "15 * str_score", bulky: "max(1, 1 + str)", supply: "str_score", coins_per_pound: 50, attunement: 3,
  },
  saves: { all: false },
  hp: { first: "die + con", later: "half(die) + 1 + con", least: 1 },

  /* when you use a thing. The symbols come from js/theme.js. */
  turn: [
    { k: "action", n: "Action", one: "Your main move each turn." },
    { k: "bonus", n: "Bonus action", one: "One quick extra each turn, if something gives you one." },
    { k: "reaction", n: "Reaction", one: "One per round, when its trigger happens. It comes back at the start of your turn." },
    { k: "free", n: "Other", one: "Costs nothing on your turn, or takes longer than a turn." },
  ],
  everyone: { action: ["Dash", "Disengage", "Dodge", "Help", "Hide", "Ready", "Search", "Knockdown", "Overrun", "Sprint"], bonus: ["Press the Attack"], reaction: ["Opportunity attack", "Fall Back"], free: [] },

  dice: ["1d4", "1d6", "1d8", "1d10", "1d12"], expertise: ["1d4", "1d6", "1d8"], crit: 20,

  /* long-running harm: each level adds its line. "rest" is what a long rest takes away. */
  tracks: [
    { k: "fatigue", n: "Fatigue", max: 7, rest: 1, haven: true, list: "F" }, { k: "strife", n: "Strife", max: 7, rest: 1, haven: true, list: "S" }, { k: "corruption", n: "Corruption", max: 7, rest: 0, list: "C", flag: "enable_corruption" },
  ],
  death: { passes: 3, fails: 3, dc: 10 },

  /* what a rest gives back. "all", "half" (at least one) or a number. */
  rests: {
    short: { n: "Short rest", time: "1 hour", spendHitDice: true, exertion: "all", uses: ["short"] },
    long: { n: "Long rest", time: "8 hours", hp: "all", temp: "clear", hitDice: "half", exertion: "all", slots: "all", points: "all", uses: ["short", "long"], tracks: true, death: true },
  },

  /* switches a Narrator can turn on for a campaign (their names are kept in the campaign's homebrew_rules) */
  house: { tough_heroes: { hp: "2 * level" }, agile_heroes: { speed: "5" }, heroic_defenses: { ac: "1", save: "1" }, skillful_party: { skill: "1" }, high_magic: { slot: "1" }, stamina_surge: { exertion: "2" } },

  /* the builder: any order, any step can be left for later */
  steps: [
    { k: "class", n: "Class", ask: "What do you do?", help: "Your class is your job on the adventure. It decides most of what you can do in a fight." },
    { k: "scores", n: "Ability scores", ask: "What are you good at?", help: "Six numbers. Put your best ones where your class needs them." },
    { k: "heritage", n: "Heritage", ask: "Who are your people?", help: "What you were born as: your body, your senses, your gifts." },
    { k: "culture", n: "Culture", ask: "How were you raised?", help: "It doesn't have to match your heritage." },
    { k: "background", n: "Background", ask: "What did you do before?", help: "It gives you skills, a feature and +1 to two ability scores." },
    { k: "destiny", n: "Destiny", ask: "What drives you?", help: "It tells you how you earn and spend inspiration." },
    { k: "picks", n: "Choices", ask: "Fill in the details", help: "Everything your picks let you choose, in one list." },
    { k: "gear", n: "Gear", ask: "What do you carry?", help: "Take a ready-made set, or take gold and shop." },
    { k: "done", n: "Finish", ask: "Meet your hero", help: "Check it over, give it a name, and play." },
  ],
  /* more than one class: how much of a class's level counts for the shared spell slots, and whose table those come from */
  multi: { table: "wizard", slots: { arcanist: 1, bard: 1, cleric: 1, druid: 1, sorcerer: 1, spiritualist: 1, witch: 1, wizard: 1, dirgesinger: 1, "leyline master": 1, herald: 1 / 2, magus: 1 / 2, shamanist: 1 / 2, "pious protector": 3 / 4, spellslinger: 3 / 4, inquisitor: 2 / 3, artificer: 0 } },
  specialties: 2, giftLevel: 1, paragonLevel: 10, raise: { points: 2, feat: true },
  languages: ["Common", "Dwarvish", "Elvish", "Giant", "Gnomish", "Goblin", "Halfling", "Orc", "Abyssal", "Celestial", "Draconic", "Infernal", "Primordial", "Sylvan", "Undercommon", "Deep Speech", "Thieves' Cant", "Sign language"],
};

/* Which rules are in use: today's, or the new ones from rulesNext.js when the site's switch is on. RULES itself changes, so everything follows. */
import { NEXT, OPTIONAL } from "./rulesNext.js";
const NOW = { ...RULES };
export function useSet(k) { const on = k || (globalThis.stRules && globalThis.stRules() === "next" ? "next" : "now"); for (const x in RULES) if (!(x in NOW)) delete RULES[x]; Object.assign(RULES, NOW); if (on === "next") { const { sums, ...rest } = NEXT; Object.assign(RULES, rest, { sums: { ...NOW.sums, ...sums } }); const o = globalThis.stOptional && globalThis.stOptional() || {}; for (const k in OPTIONAL) { const f = k in o && OPTIONAL[k][o[k] ? "on" : "off"]; if (f) f(RULES); } } return on; }

export const isNext = () => RULES.ap !== undefined;
export function using(k, f) { const was = isNext() ? "next" : "now"; if (was === k) return f(); useSet(k); try { return f(); } finally { useSet(was); } }

/* A small calculator for the formulas above. It never runs code: only numbers, names, + - * / and the four functions. */
const FN = { min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, half: x => Math.floor(x / 2) };
export function sum(text, vars) {
  const t = String(text).match(/\d+(?:\.\d+)?|[a-z_]+|[-+*/(),]/gi) || []; let i = 0;
  const add = () => { let v = mul(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + mul() : v - mul(); return v; };
  const mul = () => { let v = one(); while (t[i] === "*" || t[i] === "/") v = t[i++] === "*" ? v * one() : v / one(); return v; };
  const one = () => {
    const x = t[i++]; if (x === "-") return -one(); if (x === "(") { const v = add(); i++; return v; }
    if (/^\d/.test(x)) return +x; if (FN[x] && t[i] === "(") { const a = []; do { i++; a.push(add()); } while (t[i] === ","); i++; return FN[x](...a); }
    return +(vars || {})[x] || 0;
  };
  return t.length ? add() : 0;
}
/* the same formula as a list of its pieces, for "where does this number come from" */
export const pieces = (text, vars, names) => String(text).split(/\s\+\s/).map(p => [names && names[p.trim()] || (/^\d+$/.test(p.trim()) ? "Base" : p.trim()), sum(p, vars)]);
