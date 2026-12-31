#!/usr/bin/env python3
"""Builds lookup.json for the quick lookup: every name on the site, one line about it and a short answer.

tools/stamp.py makes it fresh for each publish, so it is never committed. Text is lifted from the entries as it is.
Rows: [name, kind number, id, line, short answer, heading (only for a part of a rule)]
"""
import glob, html, json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "d")
KINDS = ["Rule", "Class", "Subclass", "Heritage", "Culture", "Background", "Destiny", "Feat", "Spell", "PsionicPower", "MartialKnack", "Tradition", "Monster", "Summon", "MagicItem", "MundaneEquipment", "ExplorationChallenge"]
nth = lambda n: f"{n}{ {1:'st',2:'nd',3:'rd'}.get(int(n), 'th') }"
def plain(h): return re.sub(r"\s+([.,;:)])", r"\1", re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<(?=/?(?:p|br|li|div|h\d|td|tr)\b)", " <", h or ""))))).strip()
def short(t, n=230):
    out = ""
    for s in re.split(r"(?<=[.!?])\s+(?=[A-Z“\"(])", t):
        if out and len(out) + len(s) > n: break
        out = (out + " " + s).strip()
    return out if len(out) <= n + 60 else re.sub(r"\s\S*$", "", out[:n + 50]) + "…"
def line(E, r):
    g = lambda k: plain(str(r.get(k) or "")) if not isinstance(r.get(k), (list, dict)) else ", ".join(map(str, r[k]))
    if E == "Spell": l = r.get("level"); return (f"{nth(l)}-level spell" if str(l or 0) != "0" else "Cantrip") + (", " + g("school").lower() if g("school") else "")
    if E == "Monster": return (f"CR {g('challenge_rating')} " if g("challenge_rating") else "") + (" ".join(x for x in (g("size"), g("type").lower()) if x) or "monster")
    if E == "Subclass": return f"{g('class_name')} archetype" if g("class_name") else "Archetype"
    if E == "MagicItem": return ", ".join(x for x in (g("rarity"), g("category").lower() or "magic item") if x)
    if E == "MundaneEquipment": return ", ".join(x for x in (g("type") or "Equipment", g("cost")) if x)
    if E == "PsionicPower": return f"Level {r['power_level']} psionic power" if r.get("power_level") else "Psionic reflex"
    if E == "Rule": return "Rule"
    return {"MartialKnack": "Knack", "Tradition": "Combat tradition", "ExplorationChallenge": "Exploration challenge", "Class": "Prestige class" if r.get("is_prestige") else "Class"}.get(E, E)
def rows():
    out, seen = [], set()
    for i, E in enumerate(KINDS):
        for f in sorted(glob.glob(os.path.join(D, E + ".[0-9]*.json"))):
            for r in json.load(open(f, encoding="utf-8")):
                if not r.get("name") or r.get("is_locked"): continue
                d = plain(r.get("description")) or plain(r.get("feature")); s = d if E in ("Spell", "Feat", "PsionicPower", "MagicItem", "Rule", "MartialKnack") and d else plain(r.get("summary")) or d
                out.append([plain(r["name"]), i, r["id"], line(E, r), short(s)])
                if E != "Rule": continue
                p = re.split(r"<h[2-4]\b[^>]*>(.*?)</h[2-4]>", r.get("description") or "", flags=re.S | re.I)
                for h, b in zip(p[1::2], p[2::2]):
                    h, b = plain(h), short(plain(re.sub(r"<table.*?</table>", " ", b, flags=re.S | re.I)))
                    if len(h) > 2 and b and h != r["name"] and not re.match(r"(?i)table\b|cost:|tier \d|example", h) and (h, r["name"]) not in seen: seen.add((h, r["name"])); out.append([h, i, r["id"], r["name"], b, h])
    return out
def main(out=None):
    o = {"k": KINDS, "e": rows()}; p = os.path.join(out or D, "lookup.json")
    open(p, "w", encoding="utf-8").write(json.dumps(o, ensure_ascii=False, separators=(",", ":"))); print(len(o["e"]), "names in the quick lookup,", os.path.getsize(p) // 1024, "KB")
if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else None)
