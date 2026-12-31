/* Saves a character without ever undoing someone else's change. Before each save the newest copy is read,
   and only the parts changed on this screen are put over it. Both sheets use this. */
import { b as db, a as resolve } from "./main.js";

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const copy = o => o === undefined ? o : JSON.parse(JSON.stringify(o));

export const baseline = (char, sheet) => ({ char: copy({ ...char, sheet_data: undefined }), sheet: copy(sheet || {}) });

/* base: what was last loaded or saved. Returns { base, sheet, char, wrote }: the character as it now stands in the database. */
export async function saveHero(id, base, char, sheet) {
  const mine = {}, top = {};
  for (const k of new Set([...Object.keys(sheet), ...Object.keys(base.sheet)])) if (!same(sheet[k], base.sheet[k])) mine[k] = copy(sheet[k]);
  for (const k of Object.keys(char)) if (k !== "sheet_data" && !/^(id|created_|updated_)/.test(k) && !same(char[k], base.char[k])) top[k] = copy(char[k]);
  if (!Object.keys(mine).length && !Object.keys(top).length) return { base, char, sheet, wrote: false };
  const now = (await db.entities.Character.filter({ id }))[0];
  if (!now) throw new Error("This character is no longer there.");
  const next = { ...((await resolve(now.sheet_data)) || {}), ...mine };
  for (const k in mine) if (mine[k] === undefined) delete next[k];
  const saved = await db.entities.Character.update(id, { ...top, sheet_data: next });
  const c = { ...char, ...saved, sheet_data: undefined };
  const seen = { ...base.sheet, ...next }; for (const k in mine) if (mine[k] === undefined) delete seen[k];   // empty fields the sheet filled in itself aren't changes
  return { base: baseline(c, seen), char: c, sheet: next, wrote: true };
}

/* Put what came back from the database into the open sheet, leaving alone whatever was typed while it was saving. */
export function catchUp(open, sent, saved) {
  let out = open;
  for (const k of Object.keys(saved)) if (same(open[k], sent[k]) && !same(open[k], saved[k])) { if (out === open) out = { ...open }; out[k] = saved[k]; }
  return out;
}
