#!/usr/bin/env python3
"""Builds the "New rules" preview: next/ -> d/next.json (pages, class kinds, rewritten entries) and
d/next-glossary.json (tooltips). Run it after changing anything in next/; tools/stamp.py also runs it for each publish.

next/rules/NN-name.md   one rules page each; "replaces:" names the older rule pages it hides while the preview is on
next/terms.txt          tooltips
next/power.json         class name -> warrior, caster, half or none
next/entries/*.json     rewritten entries: {"e": "Class", "data": {id, name and every changed field}}; converted ones carry "ap"
"""
import glob, hashlib, html, json, os, re, sys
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
        elif s.startswith(":::tree"): j = lines.index(":::", i); out.append(tree(s[8:], lines[i + 1:j], f)); i = j + 1
        else: out.append(f"<p>{f(s)}</p>"); i += 1
    return "".join(out)
def _run(lines, i, pat):
    while i < len(lines) and re.match(pat, lines[i]): yield lines[i]; i += 1

def main(out=None):
    out = out or D; old = [r for p in sorted(glob.glob(os.path.join(out, "Rule.[0-9]*.json"))) for r in json.loads(read(p))]
    pages = []; hide = []; warn = []
    for p in sorted(glob.glob(os.path.join(N, "rules", "*.md"))):
        L = read(p).rstrip().split("\n"); key = os.path.basename(p)[:2]; h = {"name": L[0][2:].strip()}; i = 1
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
    entries = {}; here_ids = {}
    for p in sorted(glob.glob(os.path.join(N, "entries", "*.json"))):
        x = json.loads(read(p)); pub = here_ids.setdefault(x["e"], {r["id"] for q in glob.glob(os.path.join(out, x["e"] + ".[0-9]*.json")) for r in json.loads(read(q))})
        if x["data"]["id"] not in pub: warn.append(f"Left out {os.path.basename(p)}: that entry isn't public (deleted, or friends-only). Take the file out of next/."); continue
        entries.setdefault(x["e"], {})[x["data"]["id"]] = {**x["data"], "nx": 1}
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
    dump("next.json", {"rules": rules, "hide": sorted(set(hide)), "power": power, "entries": entries}); dump("next-glossary.json", G)
    print(f"New rules: {len(rules)} pages, {len(set(hide))} older pages hidden, {len(G)} tooltips, {sum(map(len, entries.values()))} rewritten entries.")
    for w in warn: print("  !", w)

if __name__ == "__main__": main(*sys.argv[1:])
