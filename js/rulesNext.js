/* The new core rules, as a list of what differs from today's (js/rules.js). Same names, so the sheet and the builder follow either one. */
export const NEXT = {
  maxLevel: 12,
  /* pips for a level: up to 3rd, then after it, in rows of 7 */
  pips: { low: 14, high: 21, row: 7 }, drives: true,
  last: [["Second Wind for Everything", "<p>When you roll Initiative, you regain 4 Exertion, 4 psionic points or 4 Mana.</p>"], ["Blade and Word", "<p>Once per Short Rest, after you Strike, cast a spell that costs 2 AP or less for no AP.</p>"], ["Ready for Anything", "<p>Two more saves of your choice gain an Expertise Die.</p>"]],
  sums: { exertion: "3 + half(warrior)", carry: "max(10, str_score)" },
  saves: { all: true, trained: "1d4" },
  mana: { n: "Mana", full: "caster", half: "half(half_caster)", little: "floor(little / 3)", kinds: 2 },
  carry: { slots: true, n: "Item Slots" },
  ap: { max: 3, n: "Action Points", one: "They come back at the start of your turn." },
  turn: [
    { k: "action", n: "2 AP", ap: 2, one: "Most spells, magic items and big moves." }, { k: "bonus", n: "1 AP", ap: 1, one: "Strike up to twice a turn. The second has Disadvantage." },
    { k: "reaction", n: "Reaction", one: "One each round, when its trigger happens." }, { k: "free", n: "Free", ap: 0, one: "Costs nothing." },
  ],
  weaponTurn: "bonus", everyone: { action: [], bonus: [], reaction: [], free: [] },
  common: { action: [["Full Defense", "Attacks against you have Disadvantage until your next turn."], ["Drink a potion fully", "Its full effect, with no roll."]], bonus: [["Move", "Go up to your Speed."], ["Guard", "+2 to AC and Dexterity saves until your next turn. In heavy armor, also reduce each hit's damage by your Proficiency Bonus."], ["Aid", "An ally's next D20 Test before your next turn gains an Expertise Die."], ["Study", "Learn one useful fact about a foe, and the next attack against it gains an Expertise Die."], ["Influence, Search or Hide", "Make the check that fits."], ["Use an object", "A lever, a rope or a potion. A potion this quick heals what its dice roll."]], reaction: [["What you held ready", "Pay the AP on your turn, name the trigger, and use your Reaction when it happens."]], free: [["Speak, open a door, draw a weapon", "Part of your turn. No AP."]] },
  rests: {
    short: { n: "Short Rest", time: "10 minutes", spendHitDice: true, exertion: "all", points: "half", uses: ["short"] },
    camp: { n: "Camp", time: "A night, 1 Supply", spendHitDice: true, exertion: "all", points: "half", hitDice: "prof", supply: 1, uses: ["short"] },
    long: { n: "Long Rest", time: "8 hours, safe haven", hp: "all", temp: "clear", hitDice: "all", exertion: "all", slots: "all", points: "all", uses: ["short", "long"], tracks: true, haven: true, death: true },
  },
};

/* The rules a group can switch (next/optional.md, window.stOptional()). Each one here gets a copy of the rules in use and changes only its own part.
   "on" runs when the rule is on, "off" when it's off. The ones that don't touch a sheet aren't listed. */
const say = (r, k, t) => { r.common = { ...r.common, [k]: [...r.common[k], t] }; }, turn = (r, k, one) => { r.turn = r.turn.map(t => t.k === k ? { ...t, one } : t); }, sums = (r, o) => { r.sums = { ...r.sums, ...o }; }, rests = (r, f) => { r.rests = { ...r.rests }; f(r.rests); };
export const OPTIONAL = {
  high: { on: r => { r.maxLevel = 20; } },
  cap: { on: r => { r.cap = r.maxLevel / 2; } },
  dr: { on: r => { r.soak = { light: 1, medium: 2, heavy: 4 }; r.common = { ...r.common, bonus: r.common.bonus.map(x => x[0] === "Guard" ? ["Guard", "+2 to AC and Dexterity saves until your next turn."] : x) }; } },
  map: { on: r => turn(r, "bonus", "Strike up to three times a turn. The second is at −4 and the third at −8, or −2 and −6 with Extra Attack.") },
  lvsave: { on: r => { r.saves = { all: true, level: true }; } },
  mana27: { on: r => { r.mana = { ...r.mana, extra: [7, 5], costs: [0, 2, 3, 5, 6, 7, 9, 10, 11, 13] }; } },
  wounds: { on: r => { r.tracks = [...r.tracks, { k: "wounds", n: "Wounds", max: 10, rest: 2, haven: true, one: "Each Wound fills 1 Item Slot." }]; } },
  usage: { on: r => { r.usage = ["d12", "d10", "d8", "d6", "d4"]; } },
  supply: { off: r => { r.noSupply = true; rests(r, x => { x.camp = { ...x.camp, time: "A night", supply: 0 }; }); } },
  slots: { off: r => { r.noLoad = true; } },
  xp: { off: r => { r.pips = null; } },
  drives: { off: r => { r.drives = false; if (r.pips) r.pips = { low: 8, high: 12, row: 4 }; } },
  destiny: { off: r => { r.noDestiny = true; } },
  haven: { off: r => rests(r, x => { x.long = { ...x.long, time: "8 hours", haven: true }; delete x.camp; }) },
  weekrest: { on: r => rests(r, x => { x.short = { ...x.short, time: "A night" }; x.long = { ...x.long, time: "A week, safe haven" }; delete x.camp; }) },
  corruption: { on: r => { r.tracks = r.tracks.map(t => t.k === "corruption" ? { ...t, flag: undefined } : t); } },
  deed: { on: r => say(r, "free", ["Deed Die", "Warriors: roll it with a Strike, once a turn. On a hit and 3 or more: push 1 Space, trip, stop its Reaction, slip 2 Spaces past, or Disadvantage on its next attack. d4, d6 from 5th level, d8 from 11th."]) },
  escalation: { on: r => say(r, "free", ["Escalation die", "Add it to attack rolls and to your spell and maneuver DCs: +1 in round 2, +2 in round 3, +3 from round 4."]) },
  backlash: { on: r => say(r, "action", ["Spell backlash", "Pay less Mana for a spell: 1 less, or 2 less with Bigger Mana costs. Then roll a d20 + your spellcasting modifier against DC 12 + the spell's level. If you fail, you take 1d6 Psychic damage for each level of the spell."]) },
  popcorn: { on: r => say(r, "free", ["Pass the turn", "When your turn ends, you choose who acts next: anyone who hasn't acted this round."]) },
};
