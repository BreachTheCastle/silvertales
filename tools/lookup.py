#!/usr/bin/env python3
"""Builds the files behind the search at the top: every name on the site, every named part of an entry (features,
knacks, traits, maneuvers, headings…) and all the text, so a word is found wherever it stands.

tools/stamp.py makes them fresh for each publish, after tools/next.py, so they are never committed. Text is lifted from
the entries as it is. Each comes twice, lookup*.json for classic actions and lookup*-next.json for the rules in play:
lookup.json       {"k": kinds, "e": [[name, kind number, id, line, short answer]], "p": [[row in e, name, what it's under]]}
lookup-text.json  {"e": [all the text that is in no part, by row of e], "p": [the text of each part]}, fetched once someone searches
"parts" below and "parts" in js/lookup.js (for entries newer than these files) do the same: change them together.
"""
import glob, html, json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "d")
KINDS = ["Rule", "Class", "Subclass", "Heritage", "Culture", "Background", "Destiny", "Feat", "Spell", "PsionicPower", "MartialKnack", "Tradition", "Monster", "Summon", "MagicItem", "MundaneEquipment", "ExplorationChallenge", "Tool"]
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
# what is no text to read: links, pictures, settings, and where something came from
SKIP = re.compile(r"(?:^|_)(?:ids?|refs|date|image|position|color|icon|url|by|status|separator|html)$|^(?:is|has|nxt?|extra)_?|image|content_type|source_book|^(?:power|count|scale|sort_order|parent_category|category_order|monster_tab|action_type|entity_type|type_label|cost|weight|front|guardian|ap|points|mana|structured_prerequisites|connected_feats|variant)$")
NAME = ("name", "title", "variant_name", "label", "table_name", "feature_name")
FLAT = {"columns", "rows", "entries", "reminders", "equipment_packages", "suggested_equipment", "regions", "linked_entities", "connections", "mementos", "motivations", "damage", "effect", "feature_connections"}
def parts(r, E):
    """[text of the entry itself, [[name, what it's under, text], …]]"""
    out = []
    def text(s, box, name, under):
        """text goes to its box; a heading in it starts a part of its own"""
        p = re.split(r"<h[2-4]\b[^>]*>(.*?)</h[2-4]>", s, flags=re.S | re.I); box.append(plain(p[0]))
        for h, b in zip(p[1::2], p[2::2]):
            h, b = plain(h), plain(b)
            if len(h) > 2 and h != name: out.append([h, under, [b]])
            else: box.append((h + " " + b).strip())
    def walk(o, key, box, name, under, flat):
        if isinstance(o, str): text(o, box, name, under)
        elif isinstance(o, (int, float)) or o is None: pass
        elif isinstance(o, list):
            for x in o:
                n = not flat and key not in FLAT and isinstance(x, dict) and next((plain(x[k]) for k in NAME if isinstance(x.get(k), str) and plain(x[k])), "")
                if n and len(re.findall(r"[^\W\d_]", n)) < 2: box.append(n); n = ""; x = {k: v for k, v in x.items() if k not in NAME}   # "+2" is no name
                if n: me = [n, under, []]; out.append(me); walk({k: v for k, v in x.items() if k not in NAME}, "", me[2], n, n, flat)
                else: walk(x, "", box, name, under, flat or key in FLAT)
        else:
            for k, v in o.items():
                if not SKIP.search(k): walk(v, k, box, name, under, flat or k in FLAT)
    own = []; r = {k: v for k, v in r.items() if k != "name"}
    if isinstance(r.get("feature_name"), str) and plain(r["feature_name"]): out.append([plain(r["feature_name"]), "", [plain(r.get("feature_description"))]]); r.pop("feature_name"); r.pop("feature_description", None)
    walk(r, "", own, "", "", False); j = lambda b: " ".join(x for x in b if x)
    return j(own), [[n, u, j(b)] for n, u, b in out]
def entries(E, D, new):
    """every entry of a kind, as the site shows it under the chosen rules"""
    read = lambda n: json.load(open(os.path.join(D, n), encoding="utf-8")) if os.path.exists(os.path.join(D, n)) else {}
    N = read("next.json") if new else {}; over = read(f"next-{E}.json") if new else {}; gone = set(N.get("hide", []))
    if E == "Rule": yield from N.get("rules", [])
    for f in sorted(glob.glob(os.path.join(D, E + ".[0-9]*.json"))):
        for r in json.load(open(f, encoding="utf-8")):
            if r.get("name") and not r.get("is_locked") and r["id"] not in gone: yield {**r, **over.get(r["id"], {}), **((r.get("nxt") or {}) if new else {}), "name": r["name"]}
def build(D, new):
    e, p, te, tp = [], [], [], []
    for i, E in enumerate(KINDS):
        for r in entries(E, D, new):
            d = plain(r.get("description")) or plain(r.get("feature")); s = d if E in ("Spell", "Feat", "PsionicPower", "MagicItem", "Rule", "MartialKnack") and d and not (E == "Rule" and r.get("nx")) else plain(r.get("summary")) or d
            own, P = parts(r, E); n = len(e); e.append([plain(r["name"]), i, r["id"], line(E, r), short(s)]); te.append(own)
            for a, u, t in P: p.append([n, a, u] if u else [n, a]); tp.append(t)
    return {"k": KINDS, "e": e, "p": p}, {"e": te, "p": tp}
def main(out=None):
    out = out or D; src = out if os.path.exists(os.path.join(out, "Rule.0.json")) else D
    for new in (False, True):
        if new and not os.path.exists(os.path.join(src, "next.json")): continue
        for n, o in zip(("lookup", "lookup-text"), build(src, new)):
            f = os.path.join(out, n + ("-next" if new else "") + ".json"); open(f, "w", encoding="utf-8").write(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
            print(f"{os.path.basename(f)}: {len(o['e'])} entries, {len(o['p'])} parts, {os.path.getsize(f) // 1024} KB")
if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else None)
