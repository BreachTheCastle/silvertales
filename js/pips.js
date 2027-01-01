/* Pips: small circles that fill up to the next level, in place of experience points. How many a level costs is "pips" in rulesNext.js.
   The sheet keeps { at: the level they were marked at, n: how many }, so going up a level uses them by itself. "experience" is never changed. */
import { RULES } from "./rules.js";
import { NEXT } from "./rulesNext.js";
import { num, level } from "./heroCalc.js";
const cost = () => RULES.pips || NEXT.pips;
export const need = l => l < 3 ? cost().low : cost().high, row = () => cost().row;
/* what each level cost in the old tables, and in the older questions (10 XP, then 15) */
const XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
/* experience already on a sheet, as the same share of a level: up to 15 it came from the questions, more is from the old table */
export function fromXp(x, l) { x = num(String(x ?? "").replace(/,/g, "")); if (x <= 0 || l > 19) return 0; if (x <= 15) return Math.min(need(l), Math.round(x * need(l) / (l < 3 ? 10 : 15))); return Math.floor(need(l) * Math.min(1, Math.max(0, (x - XP[l - 1]) / (XP[l] - XP[l - 1])))); }
export function pips(s, char) { const l = level(s, char), p = s.pips; if (!p) return { at: l, n: fromXp(s.experience, l) }; let n = Math.max(0, num(p.n)); for (let i = num(p.at) || l; i < l; i++) n = Math.max(0, n - need(i)); return { at: l, n }; }
export const mark = (s, char, k) => { const p = pips(s, char); return { at: p.at, n: Math.max(0, p.n + k) }; };
