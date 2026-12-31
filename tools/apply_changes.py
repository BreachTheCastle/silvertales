#!/usr/bin/env python3
"""Loads a batch of content changes into the site's files without overwriting newer edits.

  python3 tools/apply_changes.py changes.json          (check only)
  python3 tools/apply_changes.py changes.json --write

changes.json: [{"e":"Feat","id":"...","field":"description","old":"...","new":"..."}]
 - "field" may be a path such as "features.3.description".
 - "old" must be the whole current value, or with "part": true a piece of text found exactly once in it.
 - {"e":"Feat","new_entry":{...}} adds an entry (give it a fresh 24-character hex id).
 - {"e":"Feat","id":"...","remove":"Its exact name"} takes an entry out.
It first folds in the edits made on the site. A change whose "old" no longer matches is
left out and listed, because the owner has edited that text since. Commit and push after.
"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bake
def main():
    ch = json.load(open(sys.argv[1], encoding="utf-8")); go = "--write" in sys.argv
    if go: bake.main()
    b = bake.load("baked.json"); shards = b.get("shards") or dict(bake.CFG["shards"]); data, skipped, done = {}, [], 0
    now = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S.%f000")
    for c in ch:
        E = c["e"]
        if E not in bake.CFG["pub"]: skipped.append((E, c.get("id"), "unknown kind")); continue
        if E not in data: data[E] = {r["id"]: r for i in range(shards.get(E, 0)) for r in bake.load(f"{E}.{i}.json")}
        m = data[E]
        if "new_entry" in c:
            n = c["new_entry"]
            if not re.fullmatch(r"[0-9a-f]{24}", n.get("id", "")) or n["id"] in m or n.get("is_locked"): skipped.append((E, n.get("id"), "bad, used or hidden")); continue
            m[n["id"]] = {"created_date": now, "updated_date": now, **n}; done += 1; continue
        r = m.get(c["id"])
        if not r: skipped.append((E, c["id"], "not found")); continue
        if r.get("is_locked"): skipped.append((E, c["id"], "hidden entry: change it on the site")); continue
        if "remove" in c:
            if r.get("name") != c["remove"]: skipped.append((E, c["id"], "name doesn't match")); continue
            del m[c["id"]]; done += 1; continue
        ks = str(c["field"]).split("."); o = r
        try:
            for k in ks[:-1]: o = o[int(k)] if isinstance(o, list) else o[k]
            k = int(ks[-1]) if isinstance(o, list) else ks[-1]; v = o[k] if isinstance(o, list) else o.get(k)
        except (KeyError, IndexError, TypeError, ValueError): skipped.append((E, c["id"], "no field " + c["field"])); continue
        if c.get("part"):
            if not isinstance(v, str) or v.count(c["old"]) != 1: skipped.append((E, c["id"], c["field"] + ": text has changed")); continue
            o[k] = v.replace(c["old"], c["new"])
        elif v != c.get("old"): skipped.append((E, c["id"], c["field"] + ": text has changed")); continue
        else: o[k] = c["new"]
        r["updated_date"] = now; done += 1
    print(done, "changes fit,", len(skipped), "left out"); [print("  left out:", *s) for s in skipped]
    if go and done:
        for E, m in data.items(): shards[E] = bake.write(E, list(m.values()))
        open(bake.path("baked.json"), "w").write(bake.dump({**b, "v": re.sub(r"\D", "", now)[:17], "shards": shards}))
        import glossary; glossary.main()
        print("Written. Commit and push to put it online.")
if __name__ == "__main__": main()
