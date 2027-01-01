"""The broad options of the new rules: next/broad/*.md -> d/next-new.json. Called by tools/next.py.
They are entries only the new rules have. "was:" names the older entries each one gathers: those move to the Library, and keep their pages.

heritages.md  body: the trait everyone has, then gifts (Name | text), high: gifts for 10th level, looks: what it can look like
gifts.md      the shared gift list
callings.md   "level Name | text"; * = what you can choose. If the text starts with Choose it is picked once in the builder, otherwise each time you use it
"""
import glob, html, json, os, re
esc = lambda t: re.sub(r"\*(.+?)\*", r"<em>\1</em>", html.escape(t, quote=False))
p = lambda t: f"<p>{esc(t)}</p>"
DC = "8 + your Proficiency Bonus + your highest ability modifier"
def blocks(f): return [(b.split("\n")[0].strip(), [l for l in b.split("\n")[1:] if l.strip()]) for b in re.split(r"^# ", open(f, encoding="utf-8").read(), flags=re.M)[1:]]
def build(src, out, rid):
    pub = lambda E: [r for q in sorted(glob.glob(os.path.join(out, E + ".[0-9]*.json"))) for r in json.load(open(q, encoding="utf-8"))]
    new = {"Heritage": {}, "Subclass": {}}; lib = {"Heritage": {}, "Subclass": {}}; warn = []
    base = {"nx": 1, "broad": 1, "content_type": "Official", "created_date": "2027-01-01T00:00:00.000000", "updated_date": "2027-01-01T00:00:00.000000", "is_sample": False, "sort_order": 0}
    trait = lambda l: dict(zip(("name", "description"), (l.split(" | ", 1)[0].strip(), p(l.split(" | ", 1)[1]))))
    art = lambda o: {k: o[k] for k in ("cover_image", "image_position", "detail_image_position") if o.get(k)}
    G = {"gifts": [], "high": []}; k = None
    for l in open(os.path.join(src, "gifts.md"), encoding="utf-8"):
        if l.startswith("## "): k = l[3:].strip()
        elif k and " | " in l: G[k].append(trait(l.strip()))
    old = {}
    for r in pub("Heritage"): old.setdefault(r["name"].strip(), r)
    for n, L in blocks(os.path.join(src, "heritages.md")):
        h = {}; gifts = []; high = []
        for l in L:
            m = re.match(r"(was|hook|good|size|speed|body|high|looks): (.*)", l)
            if not m: gifts.append(trait(l))
            elif m[1] == "high": high.append(trait(m[2]))
            else: h[m[1]] = m[2]
        i = rid("Heritage:" + n); was = []
        for w in h["was"].split(","):
            o = old.get(w.strip())
            if o: lib["Heritage"][o["id"]] = i; was.append(o)
            else: warn.append(f"{n} gathers a heritage that isn't there: {w.strip()}")
        names = [x["name"] for x in gifts + G["gifts"]]
        if len(set(names)) != len(names): raise SystemExit(f"{n}: a gift is in there twice")
        from_ = "" if [o["name"] for o in was] == [n] else "<p>From the Library: " + ", ".join(f'<a href="#HeritageDetail-{o["id"]}">{html.escape(o["name"])}</a>' for o in was) + ".</p>"
        sp = h["speed"]; walk = int(re.match(r"\d+", sp)[0]); feet = {"walk": walk * 5, **{k: int(v) * 5 for k, v in re.findall(r"you (swim|climb|fly) at (\d+)", sp)}}
        new["Heritage"][i] = {**base, **(art(next((o for o in was if o.get("cover_image")), {}))), "id": i, "name": n, "summary": h["hook"], "description": f"<p><strong>Good at:</strong> {esc(h['good'])}</p><p><strong>Looks:</strong> {esc(h['looks'])} Looks never change your rules.</p>{from_}",
            "was": ", ".join(o["name"] for o in was), "size": h["size"] + ".", "speed": f"{walk} Spaces{sp[len(str(walk)):]}.", "feet": feet, "gifts": 2, "traits": [trait(h["body"])], "compound_variants": [], "is_compound": False,
            "options": [{"name": f"{n} Gifts", "description": f"<p>Choose <strong>2 gifts</strong>, from here or from the shared list. Your gift DC is {DC}.</p>", "traits": gifts}, {"name": f"{n} Paragon Gifts", "description": "<p>At 10th level, choose <strong>1</strong>, from here or from the shared list.</p>", "traits": high},
                        {"name": "Shared Gifts", "description": "<p>Any heritage can choose these.</p>", "traits": G["gifts"]}, {"name": "Shared Paragon Gifts", "description": "<p>Any heritage can choose these at 10th level.</p>", "traits": G["high"]}]}
    for o in old.values():
        if o["id"] not in lib["Heritage"]: warn.append(f"No broad heritage gathers {o['name']}, so it stays beside them")
    subs = {(r.get("class_name"), r["name"].strip()): r for r in pub("Subclass")}
    for n, L in blocks(os.path.join(src, "callings.md")):
        h = {}; F = []; i = rid("Calling:" + n); was = []
        for l in L:
            m = re.match(r"(was|new|hook|good): (.*)", l)
            if m: h[m[1]] = m[2]
            elif l.startswith("* "): F[-1][2].append(trait(l[2:]))
            else: lv, t = l.split(" ", 1); F.append([int(lv), t, []])
        for part in filter(None, h.get("was", "").split(";")):
            c, a = part.split(":")
            for w in a.split(","):
                o = subs.get((c, w.strip()))
                if o: lib["Subclass"][o["id"]] = i; was.append(o)
                else: warn.append(f"{n} gathers an archetype that isn't there: {c} {w.strip()}")
        feats = [{"name": f"Calling: {n}", "description": f"<p><em>{esc(h['hook'])}</em></p><p><strong>Save DC:</strong> when this Calling asks for a save, the DC is {DC}.</p>", "levels": [3], "choices": []}]
        for lv, t, opts in F:
            x = trait(t); once = opts and re.match(r"<p>Choose ", x["description"])
            if opts and not once: x["description"] += "<ul>" + "".join(f"<li><strong>{html.escape(o['name'])}:</strong> {o['description'][3:-4]}</li>" for o in opts) + "</ul>"
            feats.append({**x, "levels": [lv], "choices": [{**o, "count": 1} for o in opts] if once else []})
        from_ = "<p>From the Library: " + ", ".join(f'<a href="#SubclassDetail-{o["id"]}">{html.escape(o["name"])}</a> ({o["class_name"]})' for o in was) + ".</p>" if was else ""
        new["Subclass"][i] = {**base, **art(next((o for o in was if o.get("cover_image")), {})), "id": i, "name": n, "calling": 1, "class_name": "Any class", "summary": h["hook"], "was": ", ".join(o["name"] for o in was),
            "description": f"<p><strong>Good at:</strong> {esc(h['good'])}</p><p>Any class can take this Calling in place of its archetype. If your class chooses its archetype before 3rd level, you gain the 3rd-level features then.</p>{from_}", "features": feats, "spell_lists": []}
    return new, lib, warn
