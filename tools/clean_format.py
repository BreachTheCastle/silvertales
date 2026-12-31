#!/usr/bin/env python3
"""Writes a changes file that takes broken formatting out of the entries, words untouched.

  python3 tools/clean_format.py /tmp/clean.json      then load it with tools/apply_changes.py

Kept: paragraphs, headings, lists, tables, bold, italics, pictures, the editor's ability boxes and
working links. Gone: pasted fonts, sizes, colours, ids, comments and links to pages that don't exist.
Every field is checked: if anything but spacing would differ in what a reader sees, it is left alone
and listed. The look itself comes from js/theme.css.
"""
import glob, html, json, os, re, sys, collections
from html.parser import HTMLParser
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "d")
VOID = {"br", "hr", "img", "meta", "col", "input", "link", "wbr"}
DROP = {"style", "script", "colgroup", "head", "title", "svg"}
BLOCK = {"p", "div", "ul", "ol", "li", "table", "thead", "tbody", "tfoot", "tr", "td", "th", "caption", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "article", "section", "header", "footer", "hr", "pre", "dl", "dt", "dd", "figure", "nav", "form"}
# these are shown as bare text, so tags in them are visible to readers
PLAIN = {"name", "summary", "tagline"} | {"Monster." + k for k in "languages senses skills saving_throws damage_resistances damage_immunities damage_vulnerabilities condition_immunities speed armor_class hit_points legends_and_lore.entries.information signs.numbered_entries.information behavior.numbered_entries.information".split()}

class Node:
    __slots__ = ("t", "a", "k", "s")
    def __init__(s, t, a=None): s.t, s.a, s.k = t, a or {}, []; s.s = re.sub(r"\s+", " ", s.a.get("style") or "").lower()
class Tree(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.root = Node("root"); s.st = [s.root]
    def handle_starttag(s, t, a):
        if t in ("p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "td", "th", "tr"):   # the browser closes these by itself
            shut = {"li": {"li"}, "td": {"td", "th"}, "th": {"td", "th"}, "tr": {"tr", "td", "th"}}.get(t, {"p"}); stop = {"li": {"ul", "ol"}, "td": {"table", "tr"}, "th": {"table", "tr"}, "tr": {"table"}}.get(t, {"td", "th", "li", "div", "table", "blockquote"})
            for i in range(len(s.st) - 1, 0, -1):
                if s.st[i].t in shut:
                    j = i
                    while t == "tr" and s.st[j - 1].t in shut: j -= 1
                    s.st = s.st[:j]; break
                if s.st[i].t in stop: break
        n = Node(t, dict(a)); s.st[-1].k.append(n)
        if t not in VOID: s.st.append(n)
    def handle_startendtag(s, t, a): s.handle_starttag(t, a); (t not in VOID) and s.handle_endtag(t)
    def handle_endtag(s, t):
        for i in range(len(s.st) - 1, 0, -1):
            if s.st[i].t == t: s.st = s.st[:i]; return
    def handle_data(s, d): s.st[-1].k.append(d)
def parse(h): p = Tree(); p.feed(h); p.close(); return p.root
def text(n): return n if isinstance(n, str) else "" if n.t in DROP else "".join(map(text, n.k)) + (" " if n.t in BLOCK or n.t == "br" else "")
esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
squash = lambda s: re.sub(r"\s+", "", s.replace("\u200b", "").replace("\ufeff", ""))

LINKS = {}      # (kind, name) -> page address, filled by index()
def index(data):
    for kind, E in (("spell", "Spell"), ("node", "Monster"), ("node", "MagicItem")):
        for r in data.get(E, {}).values():
            k = (kind, re.sub(r"[^a-z0-9]+", "-", (r.get("name") or "").lower()).strip("-")); u = f"/{E}Detail?id={r['id']}"
            LINKS[k] = None if k in LINKS else u
def link(href, label):
    href = (href or "").strip(); m = re.search(r"(?:^|\.app)(/[A-Z]\w+(?:Detail)?(?:\?[^#\s\"]*)?)$", href)
    if m: return re.sub(r"[?&](?:base44|server_url|access_token)[^&]*", "", m[1])
    m = re.match(r"(?:https?://(?:www\.)?a5e\.tools)?/(spell|node)/([\w-]+)", href)
    slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    if m and m[1] == "spell": return LINKS.get(("spell", m[2])) or LINKS.get(("spell", slug(label)))
    if m: s = slug(label); return LINKS.get(("node", s)) or next((LINKS[("node", x)] for x in (re.sub(r"^potions-", "potion-", s), re.sub(r"s$", "", s), re.sub(r"ves$", "f", s), re.sub(r"ies$", "y", s)) if LINKS.get(("node", x))), None)
    return href if re.match(r"https?://", href) and not re.search(r"a5e\.tools|base44|claudeusercontent", href) else None

def weight(n, b, i, sup):
    s = n.s
    if n.t in ("strong", "b") or re.search(r"font-weight: ?(?:[6-9]00|bold)", s): b = True
    elif re.search(r"font-weight: ?(?:[1-5]00|normal)", s): b = False
    if n.t in ("em", "i", "cite") or re.search(r"font-style: ?italic", s): i = True
    elif re.search(r"font-style: ?normal", s): i = False
    if n.t == "sup" or "vertical-align: super" in s: sup = True
    return b, i, sup

class Out:
    """Collects blocks; loose text goes into paragraphs."""
    def __init__(s, br_is_line=False): s.b, s.run = [], []
    def flush(s, tag="p", keep=False):
        parts, cur = [], []
        for r in s.run:
            if r == "br" and cur and cur[-1] == "br": cur.pop(); parts.append(cur); cur = []
            elif r == "br" and not cur: continue
            else: cur.append(r)
        parts.append(cur); s.run = []
        for p in parts:
            h, plain, allbold = inline(p)
            if plain or "<img" in h: s.b.append([tag, h, plain, allbold])

def inline(run):
    while run and (run[-1] == "br" or run[-1][0].strip() == "" and not run[-1][4]): run = run[:-1]
    while run and (run[0] == "br" or run[0][0].strip() == "" and not run[0][4]): run = run[1:]
    m = []
    for r in run:      # merge runs that look the same; blanks take the look of what is before them
        if r == "br": m.append(["br", 0, 0, 0, None]); continue
        t, b, i, sup, a = r
        if m and m[-1][0] != "br" and not t.strip() and not (isinstance(a, tuple)): m[-1][0] += t; continue
        if m and m[-1][0] != "br" and m[-1][1:] == [b, i, sup, a] and not isinstance(a, tuple): m[-1][0] += t
        else: m.append([t, b, i, sup, a])
    plain = "".join(" " if x[0] == "br" else x[0] for x in m); plain = re.sub(r"\s+", " ", plain).strip()
    words = [x for x in m if x[0] != "br" and re.search(r"\w", x[0])]; allb = bool(words) and all(x[1] for x in words)
    out, prev = "", " "
    for t, b, i, sup, a in m:
        if t == "br" and a is None: out = out.rstrip() + "<br>"; prev = " "; continue
        if isinstance(a, tuple): out += a[1]; prev = "x"; continue
        t = re.sub(r"\s+", " ", t)
        if prev == " ": t = t.lstrip()
        if re.match(r" [,.;:)](?!\w)", t): t = t[1:]
        elif re.match(r"[,.;:)](?![\w.])", t) and prev == " ": out = re.sub(r" ((?:</\w+>)*)$", r"\1", out)
        t = re.sub(r"(?<=\w) ([,;:)]|\.(?![\w.]))", r"\1", re.sub(r"\( ", "(", t))
        if not t: continue
        prev = t[-1]; l, c, r = re.match(r"(\s*)(.*?)(\s*)$", t, re.S).groups()
        if not c: out += t; continue
        c = esc(c)
        if sup: c = f"<sup>{c}</sup>"
        if i: c = f"<em>{c}</em>"
        if b: c = f"<strong>{c}</strong>"
        if a: c = f'<a href="{html.escape(a)}">{c}</a>'
        out += l + c + r
    return re.sub(r"\s*<br>\s*", "<br>", out).strip(), plain, allb

def walk(n, o, b=False, i=False, sup=False, a=None):
    for k in n.k:
        if isinstance(k, str):
            if k: o.run.append([k.replace("\xa0", " ").replace("\u200b", "").replace("\ufeff", ""), b, i, sup, a])
            continue
        t = k.t
        if t in DROP or t in ("meta", "col"): continue
        B, I, S = weight(k, b, i, sup)
        if t == "br": o.run.append("br")
        elif t == "img":
            if k.a.get("src"): o.run.append(["", 0, 0, 0, ("img", f'<img src="{html.escape(k.a["src"])}" alt="{html.escape(k.a.get("alt") or "")}">')])
        elif t == "hr": o.flush(); o.b.append(["hr", "", "", False])
        elif t == "code" and "Freelinking:" in text(k):
            m = re.search(r"Node title (.*?) does not exist", re.sub(r"\s+", " ", text(k))); o.run.append([m[1].strip() if m else text(k), B, I, S, a])
        elif re.fullmatch("h[1-6]", t):
            o.flush(); s2 = Out(); walk(k, s2, False, I and False, S, a); lv = "h4" if t in ("h5", "h6") else t
            s2.flush(lv); bl = [x for x in s2.b if x[0] != "hr"]
            for x in bl:
                if x[0] == lv: x[1] = re.sub(r"</?strong>", "", x[1])
                if x[0] == lv and len(x[2]) > 140: x[0] = "p"
            o.b += bl
        elif t in ("ul", "ol"):
            o.flush(); items = []
            for li in k.k:
                if isinstance(li, str):
                    if li.strip(): items.append([Node("li"), None]); items[-1][0].k = [li]
                elif li.t == "li": items.append([li, None])
                elif li.t in ("ul", "ol") and items: items[-1][0].k.append(li)
                elif text(li).strip(): x = Node("li"); x.k = [li]; items.append([x, None])
            h = ""
            for li, _ in items:
                s2 = Out(); lb, lI, lS = weight(li, B, I, S); walk(li, s2, lb, lI, lS, a); c = cell(s2)
                if c: h += f"<li>{c}</li>"
            if h: o.b.append([t, h, text(k), False])
        elif t == "table": o.flush(); h = table(k, B, I); h and o.b.append(["table", h, text(k), False])
        elif t in ("div", "blockquote") and re.search(r"ability-(list|item)", k.a.get("class") or ""):
            o.flush(); s2 = Out(); walk(k, s2, B, I, S, a); s2.flush(); c = re.search(r"ability-(?:list|item)", k.a["class"])[0]
            if s2.b: o.b.append(["raw", f'<div class="{c}">{render(s2.b)}</div>', text(k), False])
        elif t == "blockquote" or t in ("p", "div") and re.search(r"border-left-width: ?[2-5](?:pt|px)", k.s) and re.search(r"background-color: ?rgb\((?!255)", k.s):
            o.flush(); s2 = Out(); walk(k, s2, B, False, S, a); s2.flush()
            if s2.b: o.b.append(["raw", f"<blockquote>{render(s2.b)}</blockquote>", text(k), False])
        elif t in BLOCK: o.flush(); walk(k, o, B, I, S, a); o.flush()
        elif t == "a": walk(k, o, B, I, S, link(k.a.get("href"), text(k).strip()) or a)
        else: walk(k, o, B, I, S, a)

def cell(o):
    o.flush(); b = [x for x in o.b if x[0] != "hr"]
    if b and b[0][0] == "p" and all(x[0] in ("ul", "ol") for x in b[1:]): return b[0][1] + render(b[1:])
    return render(b)
def table(t, b, i):
    rows, cap = [], ""
    def rec(n, head):
        nonlocal cap
        for k in n.k:
            if isinstance(k, str): continue
            if k.t == "caption": s2 = Out(); walk(k, s2, False, False, False, None); cap = cell(s2)
            elif k.t == "tr": rows.append((head, k))
            elif k.t not in DROP: rec(k, head or k.t == "thead")
    rec(t, False); R = []
    for head, r in rows:
        cs = []
        for c in r.k:
            if isinstance(c, str) or c.t not in ("td", "th"): continue
            s2 = Out(); B, I, S = weight(c, b, i, False); walk(c, s2, B, I, S, None); s2.flush()
            at = "".join(f' {k}="{int(c.a[k])}"' for k in ("colspan", "rowspan") if (c.a.get(k) or "").isdigit() and int(c.a[k]) > 1)
            cs.append([c.t, cell(s2), at, bool(s2.b) and all(x[3] for x in s2.b if x[0] != "hr")])
        if any(c[1] for c in cs): R.append((head or bool(cs) and all(c[0] == "th" for c in cs), cs))
    if not R: return ""
    if not R[0][0] and len(R) > 1 and len(R[0][1]) > 1 and all(c[3] or not c[1] for c in R[0][1]): R[0] = (True, R[0][1])
    n = 0
    while n < len(R) and R[n][0]: n += 1
    row = lambda cs, th: "<tr>" + "".join((lambda g: f"<{g}{c[2]}>{re.sub('</?strong>', '', c[1]) if g == 'th' else c[1]}</{g}>")("th" if th or c[0] == "th" else "td") for c in cs) + "</tr>"
    return (f"<caption>{cap}</caption>" if cap else "") + (f"<thead>{''.join(row(c, True) for _, c in R[:n])}</thead>" if n else "") + (f"<tbody>{''.join(row(c, False) for _, c in R[n:])}</tbody>" if n < len(R) else "")
def render(b):
    return "".join("<hr>" if x[0] == "hr" else x[1] if x[0] == "raw" else f"<{x[0]}>{x[1]}</{x[0]}>" for x in b)

def clean(v):
    for _ in range(4):
        w = once(v)
        if w == v: break
        v = w
    return v
def once(v):
    if not re.search(r"<(?:p|div|br|ul|ol|table|h\d|li|tr)\b", v, re.I): v = re.sub(r"(?<=[.!?:])[ \t\r]*\n[ \t\r]*\n\s*(?=[A-Z•])", "<br><br>", v)
    root = parse(v); o = Out(); walk(root, o); loose = not o.b; o.flush(); b = o.b
    r = []
    for j, x in enumerate(b):       # a short, all-bold line on its own is a heading that was typed by hand
        nx = b[j + 1] if j + 1 < len(b) else None
        if x[0] == "p" and x[3] and nx and nx[0] not in ("hr",) and not re.fullmatch("h[1-6]", nx[0]) and len(x[2]) <= 70 and not re.search(r"[.:;,!?]$", x[2]) and "<br>" not in x[1] and "<a " not in x[1]: x = ["h4", re.sub(r"</?strong>", "", x[1]), x[2], False]
        if x[0] == "hr" and (not r or r[-1][0] == "hr" or nx is None or re.fullmatch("h[1-6]", nx[0])): continue
        r.append(x)
    if loose and len(r) == 1 and r[0][0] == "p": return r[0][1]
    return render(r)
def plain(v): return re.sub(r"\s+([,.;:)])", r"\1", re.sub(r"\s+", " ", text(parse(v)).replace("\xa0", " "))).strip()

fix = lambda s: re.sub(r"Freelinking: Node title (.*?) does not exist", r"\1", re.sub(r"\s+", " ", s))
def changes(E, r):
    """Every field of one entry that would change: ([(path, old, new)], [fields left alone]). Call index() first."""
    out, bad = [], []
    def go(v, path):
        if isinstance(v, list): [go(x, path + [str(j)]) for j, x in enumerate(v)]; return
        if isinstance(v, dict): [go(x, path + [k]) for k, x in v.items()]; return
        if not isinstance(v, str) or not (re.search(r"<[a-zA-Z/!]", v) or "&nbsp;" in v or "\xa0" in v): return
        key = ".".join(p for p in path if not p.isdigit()); pl = key in PLAIN or f"{E}.{key}" in PLAIN
        w = plain(v) if pl else clean(v)
        if w == v: return
        a, c = squash(fix(text(parse(v)))), squash(text(parse(w)))
        if a != c:
            j = next((j for j in range(min(len(a), len(c))) if a[j] != c[j]), 0); bad.append(f"{E} {r.get('name')} {'.'.join(path)}: …{a[max(0, j - 30):j + 40]}… / …{c[max(0, j - 30):j + 40]}…"); return
        out.append((".".join(path), v, w))
    for k, v in r.items():
        if k not in ("id", "created_date", "updated_date"): go(v, [k])
    return out, bad
def clean_entry(E, r):
    """A cleaned copy of one entry (kind, dict) and the list of fields left alone. Call index({kind: {id: entry}}) first."""
    n = json.loads(json.dumps(r)); ch, bad = changes(E, r)
    for path, _, w in ch:
        ks = path.split("."); o = n
        for k in ks[:-1]: o = o[int(k)] if isinstance(o, list) else o[k]
        o[int(ks[-1]) if isinstance(o, list) else ks[-1]] = w
    return n, bad

def main():
    data = collections.defaultdict(dict)
    for f in glob.glob(os.path.join(D, "*.[0-9]*.json")):
        for r in json.load(open(f, encoding="utf-8")): data[os.path.basename(f).split(".")[0]][r["id"]] = r
    index(data); out, bad = [], []
    for E, m in data.items():
        for r in m.values():
            c, b = changes(E, r); bad += b; out += [{"e": E, "id": r["id"], "field": p, "old": v, "new": w} for p, v, w in c]
    json.dump(out, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
    print(len(out), "fields to clean;", sum(len(c["old"]) for c in out), "to", sum(len(c["new"]) for c in out), "characters"); print(len(bad), "left alone because the words would change:"); print("\n".join("  " + b for b in bad[:25]))
if __name__ == "__main__": main()
