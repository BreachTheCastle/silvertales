#!/usr/bin/env python3
"""Writes the version into a copy of the site that is about to be published: stamp.py _site
The version is 1.<number of commits>, so it goes up by itself with every push."""
import datetime, json, os, subprocess, sys
out = sys.argv[1]
n = "1." + subprocess.check_output(["git", "rev-list", "--count", "HEAD"], text=True).strip()
p = os.path.join(out, "index.html"); s = open(p, encoding="utf-8").read()
mark = 'window.__VER="dev"'
if s.count(mark) != 1: sys.exit("index.html has lost its version mark: " + mark)
open(p, "w", encoding="utf-8").write(s.replace(mark, 'window.__VER="%s"' % n))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    import lookup, glossary, importlib; next_rules = importlib.import_module("next"); glossary.main(os.path.join(out, "d")); next_rules.main(os.path.join(out, "d")); lookup.main(os.path.join(out, "d"))   # the search reads what next.py writes; always match the text being published
except Exception as e: print("::warning::Quick lookup not rebuilt:", e)
at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
json.dump({"n": n, "at": at, "js": sorted(os.listdir(os.path.join(out, "js")))}, open(os.path.join(out, "version.json"), "w"))
print("Version", n)
