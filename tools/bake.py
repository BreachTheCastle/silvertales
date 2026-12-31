#!/usr/bin/env python3
"""Folds the owner's newest edits from the database into the site's files (d/*.json).

The site already shows new edits straight away: this only keeps the files fresh, so
pages stay fast and GitHub always holds the current text. Run by .github/workflows/site.yml.
Only public text is read here. Hidden entries never leave the database.
"""
import json, os, re, sys, urllib.request
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "d"); MARK = "\u2063"
CFG = json.loads(re.search(r"window\.__ST=(\{.*?\})</script>", open(os.path.join(R, "..", "index.html"), encoding="utf-8").read())[1])
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
path = lambda n: os.path.join(R, n)
load = lambda n: json.load(open(path(n), encoding="utf-8"))

def cut(v, n=600):
    if isinstance(v, str): return v[:n] + MARK if len(v) > n else v
    if isinstance(v, list): return [cut(x, n) for x in v]
    if isinstance(v, dict): return {k: cut(x, n) for k, x in v.items()}
    return v

def light(E, groups):
    out = []
    for i, g in enumerate(groups):
        for r in g:
            l = {}
            for k, v in r.items():
                if k in ("id", "name", "summary", "cover_image", "tagline") or (E == "Culture" and k == "description"): l[k] = v
                elif E == "Rule" and k == "description" and isinstance(v, str): l[k] = v if len(v) <= 600 else re.sub(r"<[^>]*>", "", v) + MARK
                else: l[k] = cut(v)
            l["_s"] = i
            if any(l[k] != r[k] for k in r): l["_t"] = 1
            out.append(l)
    return out

def write(E, rows):
    if E == "Subclass": rows = sorted(rows, key=lambda r: str(r.get("class_id") or ""))
    groups, cur, size = [], [], 0
    for r in rows:
        n = len(dump(r).encode())
        if cur and size + n > 900_000: groups.append(cur); cur, size = [], 0
        cur.append(r); size += n
    groups.append(cur)
    for i, g in enumerate(groups): open(path(f"{E}.{i}.json"), "w", encoding="utf-8").write(dump(g))
    i = len(groups)
    while os.path.exists(path(f"{E}.{i}.json")): os.remove(path(f"{E}.{i}.json")); i += 1
    if E in CFG["light"]: open(path(f"{E}.json"), "w", encoding="utf-8").write(dump(light(E, groups)))
    return len(groups)

def main():
    b = load("baked.json"); shards = b.get("shards") or dict(CFG["shards"])
    q = urllib.request.Request(CFG["api"] + "/rest/v1/rpc/pub_since", dump({"p_after": b["t"]}).encode(), {"apikey": CFG["key"], "Content-Type": "application/json"})
    rows = json.load(urllib.request.urlopen(q, timeout=120))["rows"]
    if not rows: print("Nothing new."); return
    by = {}
    for r in rows: by.setdefault(r["e"], []).append(r)
    for E, ch in by.items():
        if E not in CFG["pub"]: sys.exit("Unexpected kind: " + E)
        m = {r["id"]: r for i in range(shards.get(E, 0)) for r in load(f"{E}.{i}.json")}
        for r in ch:
            if r["x"]: m.pop(r["id"], None)
            else: m[r["id"]] = {**r["d"], "id": r["id"]}
        shards[E] = write(E, list(m.values())); print(E, len(ch), "changed")
    t = max(r["t"] for r in rows)
    open(path("baked.json"), "w").write(dump({"v": re.sub(r"\D", "", t)[:17], "t": t, "shards": shards}))

if __name__ == "__main__":
    try: main()
    finally:
        import glossary; glossary.main()
