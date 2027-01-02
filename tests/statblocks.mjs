// A feature that turns you into a creature, or gives you one, has to say which stat block it uses
// and link to it. Checks the text shown with Action Points. Needs no database: node tests/statblocks.mjs
import fs from "fs";
const files = fs.readdirSync("d"), read = f => JSON.parse(fs.readFileSync("d/" + f, "utf8"));
const ids = kind => new Set(files.filter(f => new RegExp(`^${kind}\\.\\d+\\.json$`).test(f)).flatMap(f => read(f).map(x => x.id)));
const known = { Monster: ids("Monster"), Summon: ids("Summon"), Rule: new Set([...ids("Rule"), ...(read("next.json").rules || []).map(r => r.id)]) };
const bad = []; let links = 0, blocks = 0;
const each = (v, f) => typeof v === "string" ? f(v) : v && typeof v === "object" && Object.values(v).forEach(x => each(x, f));
for (const kind of ["Subclass", "Class", "Heritage", "Culture", "Background", "Destiny", "Feat", "Spell", "MartialKnack", "PsionicPower"]) {
  if (!files.includes(`next-${kind}.json`)) continue;
  for (const x of Object.values(read(`next-${kind}.json`))) each(x, t => {
    for (const [, k, id] of t.matchAll(/\/(Monster|Summon|Rule)Detail\?id=([\w-]+)/g)) { links++; if (!known[k].has(id)) bad.push(`${kind} ${x.name}: link to a missing ${k} ${id}`); }
    // "uses the X stat block", "the statistics of a X": X must be a link
    for (const m of t.matchAll(/\b(?:uses?|using|has|have) the (?:(?:stat ?block|stats|statistics|numbers) of (?:an? |the )?|(?=(?:<a [^>]*>)?[\w -]{3,40}(?:<\/a>)? (?:stat ?block|statistics)\b))(<a )?([^.,;:<]{3,40})?/g)) { blocks++; if (!m[1] && !t.includes("Detail?id=") && !/same stat|in their stat/.test(m[0])) bad.push(`${kind} ${x.name}: no link in "${t.slice(m.index, m.index + 90).replace(/<[^>]+>/g, "")}"`); }
  });
}
console.log(`${links} links to creatures and rules, ${blocks} texts that use a stat block`);
if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
console.log("all good");
