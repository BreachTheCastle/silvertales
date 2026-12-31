/* The new core rules, as a list of what differs from today's (js/rules.js). Same names, so the sheet and the builder follow either one. */
export const NEXT = {
  maxLevel: 12,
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
