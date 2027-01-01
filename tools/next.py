#!/usr/bin/env python3
"""Builds the "New rules" preview: next/ -> d/next.json (pages, class kinds, switches), d/next-<Kind>.json
(rewritten entries) and d/next-glossary.json (tooltips). Run it after changing anything in next/; tools/stamp.py also runs it for each publish.

next/rules/NN-name.md   one rules page each; "replaces:" names the older rule pages it hides while the preview is on
next/terms.txt          tooltips
next/power.json         class name -> warrior, caster, half or none
next/optional.md        every rule a group can switch on or off; fills {{switches}} and {{optional}}
next/bundles.txt        ready-made origins; fills {{bundles}}
next/spell-themes.json  signature spells per theme; fills {{themes}}. Without it that page and its rule stay out
next/entries/*.json     rewritten entries, one or a list per file: {"e": "Class", "data": {id, name and every changed field}}.
                        Several files for one entry are merged field by field. They go to d/next-<Kind>.json, one for each kind
"""
import glob, hashlib, html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import broad
HERE = os.path.dirname(os.path.abspath(__file__)); N = os.path.join(HERE, "..", "next"); D = os.path.join(HERE, "..", "d")
CAT = "New Core Rules"
COST = {"f": ("Free", "free"), "1": ("1 AP", "ap1"), "2": ("2 AP", "ap2"), "r": ("Reaction", "react")}
rid = lambda key: hashlib.md5(("silvertales-next-" + key).encode()).hexdigest()[:24]
read = lambda p: open(p, encoding="utf-8").read()

def cost(m): t, k = COST[m[1]]; return f'<span class="nx-c nx-{k}">{t}</span>'
def inline(s, links):
    s = html.escape(s, quote=False); s = re.sub(r"(\d) (sp|cp|gp|AP)\b", "\\1\u00a0\\2", s); s = re.sub(r"\{([f12r])\}", cost, s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s); s = re.sub(r"(?<!\*)\*(?!\*)(.+?)\*", r"<em>\1</em>", s)
    return re.sub(r"\b((?:[Ss]ee|in|on the) )(?:the )?(%s)\b" % "|".join(re.escape(html.escape(n, quote=False)) for n in sorted(links, key=len, reverse=True)), lambda m: f'{m[1]}<a href="#RuleDetail-{links[html.unescape(m[2])]}">{m[2]}</a>', s)
def table(rows, f):
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] if not re.search(r"\|\s*\|", r) else [c.strip() for c in r.strip()[1:-1].split("|")] for r in rows]; w = len(cells[0])
    for c in cells:
        if len(c) != w: raise SystemExit(f"Table row has {len(c)} cells, not {w}: {c}")
    one = lambda t, c: "<tr>" + (f'<td colspan="{w}">{f(c[0])}</td>' if not any(c[1:]) and c[0].startswith("**") else "".join(f"<{t}>{f(x)}</{t}>" for x in c)) + "</tr>"
    return "<table><thead>" + one("th", cells[0]) + "</thead><tbody>" + "".join(one("td", c) for c in cells[1:]) + "</tbody></table>"
def tree(title, rows, f):
    o = [f'<div class="nx-tree"><p class="nx-tt">{f(title)}</p><ol>']
    for r in rows:
        p = [x.strip() for x in r.split("|")]
        if p[0] == "End": o.append(f'<li class="nx-end">{f(p[1])}</li>'); continue
        q, note, ans, out = p; other = "Yes" if ans == "No" else "No"
        o.append(f'<li><div class="nx-q"><strong>{f(q)}</strong><span>{f(note)}</span></div><div class="nx-out"><b>{ans}</b> {f(out)}</div><div class="nx-on">{other}</div></li>')
    return "".join(o) + "</ol></div>"
def body(lines, links):
    f = lambda s: inline(s, links); out = []; i = 0
    while i < len(lines):
        s = lines[i]
        if not s.strip(): i += 1; continue
        take = lambda pat: [m for m in _run(lines, i, pat)]
        if s.startswith("## "): out.append(f"<h2>{f(s[3:])}</h2>"); i += 1
        elif s.startswith("|"): r = take(r"\|"); out.append(table(r, f)); i += len(r)
        elif s.startswith("- "): r = take(r"- "); out.append("<ul>" + "".join(f"<li>{f(x[2:])}</li>" for x in r) + "</ul>"); i += len(r)
        elif re.match(r"\d+\. ", s): r = take(r"\d+\. "); n = int(s.split(".")[0]); out.append(f'<ol{"" if n == 1 else f" start={chr(34)}{n}{chr(34)}"}>' + "".join("<li>" + f(re.sub(r"^\d+\. ", "", x)) + "</li>" for x in r) + "</ol>"); i += len(r)
        elif s.startswith("?> "): out.append(f'<details class="nx-why"><summary>Why it works this way</summary><p>{f(s[3:])}</p></details>'); i += 1
        elif s.startswith("> "): out.append(f'<blockquote class="nx-story"><p>{f(s[2:])}</p></blockquote><hr>'); i += 1
        elif s.startswith("<"): out.append(s); i += 1
        elif s.startswith(":::tree"): j = lines.index(":::", i); out.append(tree(s[8:], lines[i + 1:j], f)); i = j + 1
        else: out.append(f"<p>{f(s)}</p>"); i += 1
    return "".join(out)
def _run(lines, i, pat):
    while i < len(lines) and re.match(pat, lines[i]): yield lines[i]; i += 1

def options():
    """next/optional.md as a list: every rule with its switch."""
    O = []
    for part in read(os.path.join(N, "optional.md")).split("\n## ")[1:]:
        L = part.strip().split("\n"); o = {"n": L[0].strip()}; o["id"], o["b"], on = (x.strip() for x in L[1][4:].split("|")); o["on"] = on == "on"; i = 2
        while i < len(L) and (m := re.match(r"(short|pages|house|replaces|not|needs): (.*)", L[i])): o[m[1]] = [x.strip() for x in m[2].split(",")] if m[1] in ("pages", "replaces", "not", "needs") else m[2]; i += 1
        o["body"] = L[i:]; O.append(o)
    know = {o["id"]: o for o in O}
    for o in O:
        for k in ("replaces", "not", "needs"):
            for x in o.get(k, []):
                if x not in know: raise SystemExit(f"{o['n']}: no rule called {x}")
        for x in o.get("not", []):
            if o["id"] not in know[x].get("not", []): raise SystemExit(f"{o['n']} rules out {know[x]['n']}, but not the other way round")
    return O
def switches(O):
    row = lambda o: f'<li class="nx-sw nx-o-{o["id"]}"><strong>{o["n"]}</strong> <span class="nx-swb nx-{o["b"].lower()}">{o["b"]}</span><br>{o["short"]}</li>'
    return ["## On when you start", "<ul class=\"nx-sws\">" + "".join(map(row, (o for o in O if o["on"]))) + "</ul>", "## Off until you want it", "What each one does is on Optional Rules.", "<ul class=\"nx-sws\">" + "".join(map(row, (o for o in O if not o["on"]))) + "</ul>"]
def optional(O):
    know = {o["id"]: o["n"] for o in O}; out = []; say = lambda o, k: ", ".join(know[x] for x in o.get(k, []))
    for b, t in (("Core", "Rolling, magic and levels"), ("Tactical", "Fighting"), ("Survival", "Danger, gear and rest"), ("Story", "Fame and story")):
        out.append(f"<p class=\"nx-badge nx-{b.lower()}\">{b}: {t}</p>")
        for o in O:
            if o["on"] or o["b"] != b: continue
            out += [f"## {o['n']}", f"*{o['short']}*"]
            f = [f"**{n}:** {say(o, k)}" for k, n in (("replaces", "Takes the place of"), ("not", "Can't be used with"), ("needs", "Needs")) if o.get(k)]
            out += ["- " + x for x in f] + [""] + o["body"]
    return out
def bundles(out, new):
    ids = {E: {r["name"]: r["id"] for p in glob.glob(os.path.join(out, E + ".[0-9]*.json")) for r in json.loads(read(p))} for E in ("Heritage", "Culture", "Background")}; was = dict(ids["Heritage"]); ids["Heritage"].update({r["name"]: i for i, r in new["Heritage"].items()}); B = []; warn = []
    for l in read(os.path.join(N, "bundles.txt")).split("\n"):
        if not l.strip() or l.startswith("#"): continue
        n, h, c, b, good, who = (x.strip() for x in l.split("|")); miss = [x for x, E in ((h, "Heritage"), (c, "Culture"), (b, "Background")) if x not in ids[E]]
        if miss: warn.append(f"Origin {n} left out: no public {', '.join(miss)}"); continue
        B.append({"name": n, "heritage": ids["Heritage"][h], "was": next((was[x] for x in [h] + new["Heritage"].get(ids["Heritage"][h], {}).get("was", "").split(", ") if x in was), ""), "culture": ids["Culture"][c], "background": ids["Background"][b], "names": [h, c, b], "good": good.split(", "), "who": who})
    a = lambda E, i, n: f'<a href="#{E}Detail-{i}">{html.escape(n)}</a>'
    t = "<table><thead><tr><th>Origin</th><th>Heritage</th><th>Culture</th><th>Background</th><th>Good for</th></tr></thead><tbody>" + "".join(f"<tr><td><strong>{x['name']}</strong><br>{html.escape(x['who'])}</td><td>{a('Heritage', x['heritage'], x['names'][0])}</td><td>{a('Culture', x['culture'], x['names'][1])}</td><td>{a('Background', x['background'], x['names'][2])}</td><td>{', '.join(x['good'])}</td></tr>" for x in B) + "</tbody></table>"
    return B, [t], warn
def themes(out, T, done):
    sp = {r["id"]: r for p in glob.glob(os.path.join(out, "Spell.[0-9]*.json")) for r in json.loads(read(p))}; sp = {i: {**r, **done.get(i, {})} for i, r in sp.items()}; o = []
    for n, t in T.items():
        rows = "".join(f'<tr><td>{"Cantrip" if int(l) == 0 else "Level " + str(l)}</td><td><a href="#SpellDetail-{i}">{html.escape(sp[i]["name"])}</a></td><td>{html.escape(re.sub("<[^>]+>", "", sp[i].get("summary") or ""))}</td></tr>' for l, i in sorted(((l, i) for l, i in ((l, x["id"]) for l, x in t["signature"].items()) if i in sp), key=lambda x: int(x[0])))
        o += ["## " + n, t["about"], f"<table><thead><tr><th>Level</th><th>Signature spell</th><th>What it does</th></tr></thead><tbody>{rows}</tbody></table>"]
    return o
READY = (("Class", "Classes"), ("Subclass", "Archetypes"), ("Tradition", "Combat traditions"), ("Spell", "Spells"), ("PsionicPower", "Psionic powers"), ("Feat", "Feats"), ("MartialKnack", "Martial knacks"), ("Heritage", "Heritages"), ("Culture", "Cultures"), ("Background", "Backgrounds"), ("Destiny", "Destinies"), ("Monster", "Monsters"), ("MagicItem", "Magic items"), ("ExplorationChallenge", "Exploration challenges"))

def main(out=None):
    out = out or D; old = [r for p in sorted(glob.glob(os.path.join(out, "Rule.[0-9]*.json"))) for r in json.loads(read(p))]
    pages = []; hide = []; warn = []
    entries = {}; pub = {}
    for p in sorted(glob.glob(os.path.join(N, "entries", "*.json"))):
        x = json.loads(read(p)); left = 0
        for x in x if isinstance(x, list) else [x]:
            E, d = x["e"], x["data"]
            if E not in pub: pub[E] = {r["id"]: r for q in glob.glob(os.path.join(out, E + ".[0-9]*.json")) for r in json.loads(read(q))}
            live = pub[E].get(d["id"])
            if not live: left += 1; continue
            for k, v in d.items():
                if live.get(k) and v and type(v) is not type(live[k]) and {type(v), type(live[k])} & {list, dict}: raise SystemExit(f"{os.path.basename(p)}: {k} of {live['name']} is a {type(v).__name__}, but the site has a {type(live[k]).__name__}")
            entries.setdefault(E, {}).setdefault(d["id"], {}).update({**d, "name": live["name"], "nx": 1})   # the name on the site always wins
        if left: warn.append(f"Left out {left} in {os.path.basename(p)}: not public (deleted, or friends-only). Take them out of next/.")
    half = [i for i, x in entries.get("Class", {}).items() if "features" not in x]     # only a knack list so far: not a converted class yet
    for i in half: del entries["Class"][i]
    if half: print(f"  {len(half)} classes have only their knacks converted, so they still show today's text.")
    O = options(); tp = os.path.join(N, "spell-themes.json"); T = json.loads(read(tp)) if os.path.exists(tp) else None
    if not T: O = [o for o in O if o["id"] != "themes"]   # until the spells have their themes
    new, lib, w = broad.build(os.path.join(N, "broad"), out, rid); warn += w
    front = {}; classes_ = {c["name"].strip(): c["id"] for p in sorted(glob.glob(os.path.join(out, "Class.json")) + glob.glob(os.path.join(out, "Class.[0-9]*.json"))) for c in json.loads(read(p))}
    for l in open(os.path.join(N, "broad", "classes.txt"), encoding="utf-8"):
        if l.startswith("#") or not l.strip(): continue
        n, *t = [x.strip() for x in l.split(" | ")]
        if n in classes_ and len(t) == 3: front[classes_[n]] = t
        else: warn.append(f"classes.txt: no class called {n}")
    warn += [f"{n} has no short introduction" for n, i in classes_.items() if i not in front]
    B, table_, w = bundles(out, new); warn += w
    ready = ["| What | Converted | Of all |", "| Core rules, weapons, armor, equipment | All | |"] + [f"| {n} | {len(entries[E]) if len(entries.get(E, ())) < len(pub[E]) else 'All'} | {len(pub[E])} |" for E, n in READY if E in entries]
    todo = [n.lower() for E, n in READY if E not in entries]
    if todo: ready += ["", "Not started yet: " + ", ".join(todo) + "."]
    fill = {"switches": switches(O), "optional": optional(O), "bundles": table_, "themes": themes(out, T, entries.get("Spell", {})) if T else [], "ready": ready}
    for p in sorted(glob.glob(os.path.join(N, "rules", "*.md"))):
        if not T and "themes" in p: continue
        L = [y for x in read(p).rstrip().split("\n") for y in (fill[x[2:-2]] if re.fullmatch(r"\{\{\w+\}\}", x) else [x if T else x.replace(", Spell themes", "")])]; key = os.path.basename(p)[:2]; h = {"name": L[0][2:].strip()}; i = 1
        while (m := re.match(r"(summary|badge|replaces): (.*)", L[i])): h[m[1]] = m[2]; i += 1
        pages.append((key, h, L[i:]))
        for n in filter(None, (x.strip() for x in h.get("replaces", "").split(";"))):
            got = [r["id"] for r in old if (r.get("name") or "").strip().lower() == n.lower()]
            if got: hide += got
            else: warn.append(f"{h['name']} replaces a page that isn't there: {n}")
    ids = {k: rid(k) for k, _, _ in pages}; links = {}
    for r in old:
        if r["id"] not in hide and len(r["name"]) > 5: links.setdefault(r["name"].strip(), r["id"])
    links.update({h["name"]: ids[k] for k, h, _ in pages}); links.update({"Damage and Healing": ids["07"], "Supply": ids["13"]})
    rules = []
    for n, (k, h, L) in enumerate(pages):
        here = {a: b for a, b in links.items() if b != ids[k]}
        rules.append({"id": ids[k], "name": h["name"], "summary": h["summary"], "description": f'<p class="nx-badge nx-{h["badge"].lower()}">{h["badge"]} rule</p>' + body(L, here), "nx": 1, "is_pinned": n == 0,
            "parent_category": CAT, "rule_category": h["badge"], "parent_category_pinned": True, "parent_category_sort_order": -1, "sort_order": n, "category": "", "content_type": "Official", "tabs": [], "pages": [], "optional_rules": [],
            "icon": "", "cover_image": "", "created_date": "2026-12-31T20:00:00.000000", "updated_date": "2026-12-31T20:00:00.000000", "is_sample": False})
    classes = [c for p in sorted(glob.glob(os.path.join(out, "Class.[0-9]*.json"))) for c in json.loads(read(p))]
    kind = json.loads(read(os.path.join(N, "power.json"))); power = {c["id"]: kind.get(c["name"], "none") for c in classes}
    warn += [f"No kind for the class {c['name']} in next/power.json" for c in classes if c["name"] not in kind and not c.get("is_prestige")]
    # tooltips: ours first, then the older ones that still hold
    G = []; cond = next(L for k, _, L in pages if k == "06")
    for r in cond:
        c = [x.strip() for x in r.strip("|").split("|")]
        if r.startswith("|") and len(c) == 2 and re.fullmatch(r"[A-Z][a-z]+", c[0]) and c[0] not in ("Condition", "Level"):
            t = [x for x in re.split(r"(?<=\.)\s+", re.sub(r"\{(.)\}", lambda m: COST[m[1]][0], c[1])) if x]; low = c[0].lower()
            pat = {"Prone": "prone(?! to)", "Invisible": "invisible(?! (?:ink|wall|force))", "Hidden": "Hidden", "Manic": "manic", "Placid": "placid"}.get(c[0], low)
            G.append({"n": c[0], "k": "Condition", "m": pat, "t": t, "r": ids["06"], **({"c": 1} if c[0] == "Hidden" else {})})
    G.append({"n": "Incapacitated", "k": "Condition", "m": "incapacitated", "t": ["You have no AP and no Reaction."], "r": ids["06"]})
    for l in read(os.path.join(N, "terms.txt")).split("\n"):
        if not l.strip() or l.startswith("# "): continue
        n, rest = l.split(" | ", 1); pat, k, t = rest.rsplit(" | ", 2); c = n.endswith("*"); n = n.rstrip("*"); re.compile(pat)
        G.append({"n": n, "k": "Rule", "m": pat.strip(), "t": [x.strip() for x in t.split(" ~ ")], "r": ids[k.strip()], **({"c": 1} if c else {})})
    have = {g["n"].lower() for g in G}; gone = set(hide) | {None}
    G += [g for g in json.loads(read(os.path.join(out, "glossary.json"))) if g["n"].lower() not in have and g["r"] not in gone]
    dump = lambda p, x: open(os.path.join(out, p), "w", encoding="utf-8").write(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n")
    for p in glob.glob(os.path.join(out, "next-[A-Z]*.json")): os.remove(p)
    for E in entries: dump(f"next-{E}.json", entries[E])
    sw = [{"id": o["id"], "n": o["n"], "on": o["on"], "short": o["short"], "house": o["house"], "pages": [ids[k] for k in o["pages"]], "rep": o.get("replaces", []), "not": o.get("not", []), "needs": o.get("needs", [])} for o in O]
    dump("next.json", {"rules": rules, "hide": sorted(set(hide)), "power": power, "options": sw, "bundles": B, "library": lib, "front": front, "ids": {E: sorted(entries[E]) for E in entries}}); dump("next-glossary.json", G); dump("next-new.json", new)
    print(f"New rules: {len(rules)} pages, {len(set(hide))} older pages hidden, {len(G)} tooltips, {sum(map(len, entries.values()))} rewritten entries, {len(new['Heritage'])} broad heritages, {len(new['Subclass'])} Callings.")
    for w in warn: print("  !", w)

def check(*files):
    """python3 tools/next.py check FILE...: what to look at before a batch goes into next/entries. Changes nothing."""
    OLD = r"\b(?:bonus action|as an action|spell slots?|\d+(?: feet|-foot| ft\.)|long rest|short rest|\d+ gp|gold pieces|the GM|the DM)\b"
    pub = {}; n = 0; seen = {}
    for p in files:
        x = json.loads(read(p))
        for x in x if isinstance(x, list) else [x]:
            n += 1; E, d = x["e"], x["data"]; live = pub.setdefault(E, {r["id"]: r for q in glob.glob(os.path.join(D, E + ".[0-9]*.json")) for r in json.loads(read(q))}).get(d["id"]); say = lambda t: print(f"{os.path.basename(p)}: {d.get('name')}: {t}")
            if not live: say("not public"); continue
            for k, v in d.items():
                if live.get(k) and v and type(v) is not type(live[k]) and {type(v), type(live[k])} & {list, dict}: say(f"{k} is a {type(v).__name__}, the site has a {type(live[k]).__name__}")
                if k not in live and k not in ("ap", "mana", "theme", "points", "role", "guardian", "routine", "initiative_score"): say(f"new field {k}")
                for f, t in ((k, v),): seen.setdefault((E, d["id"], f), []).append(p)
            old = re.findall(OLD, json.dumps({k: v for k, v in d.items() if k not in ("name", "id")}, ensure_ascii=False)); 
            if old: say("old words: " + ", ".join(sorted(set(old))[:8]))
            for f in ("features", "traits"):
                if isinstance(live.get(f), list) and isinstance(d.get(f), list):
                    gone = {a.get("name") for a in live[f]} - {re.sub(r"\s*[◆↺○]+$", "", a.get("name") or "") for a in d[f]}
                    if gone: say(f"{f} no longer there: " + ", ".join(map(str, sorted(gone, key=str))))
    for (E, i, f), ps in seen.items():
        if len(ps) > 1 and f not in ("id", "name"): print(f"{E} {i}: {f} is in {len(ps)} files: {', '.join(map(os.path.basename, ps))}")
    print(n, "entries checked")

if __name__ == "__main__": check(*sys.argv[2:]) if sys.argv[1:2] == ["check"] else main(*sys.argv[1:])
