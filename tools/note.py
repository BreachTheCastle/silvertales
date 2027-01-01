#!/usr/bin/env python3
"""Adds lines to the players' patch notes (the Patch Notes page), one note a day.

  python3 tools/note.py "Knacks: the Magus has its own list." "Another line."
  python3 tools/note.py --title "Pips and new Strike penalties" "A line."     (also renames that day's note)
  python3 tools/note.py --date 2027-01-01 "A line for an earlier day."

Say only what is different for players, in plain words: no reasons, file names, tests or
pull requests. Text before the first ": " shows in bold. Leave out friends-only and hidden content.
After a merge conflict in d/PatchNote.0.json or d/baked.json, take main's files and run this again.
"""
import argparse, datetime, html, os, re, secrets, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bake

def main():
    day = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=5)).strftime("%Y-%m-%d")   # the owner's day, not London's
    a = argparse.ArgumentParser(); a.add_argument("--date", default=day); a.add_argument("--title"); a.add_argument("lines", nargs="*"); o = a.parse_args()
    datetime.date.fromisoformat(o.date)
    try: bake.main()
    except OSError as e: print("Couldn't read the newest edits made on the site, so a note edited there keeps that edit:", e)
    b = bake.load("baked.json"); shards = b.get("shards") or dict(bake.CFG["shards"])
    rows = [r for i in range(shards.get("PatchNote", 0)) for r in bake.load(f"PatchNote.{i}.json")]
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f000")
    n = next((r for r in rows if str(r.get("date"))[:10] == o.date), None)
    if not n:
        n = {"id": secrets.token_hex(12), "title": "Changes", "version": "", "date": o.date, "sort_order": 0, "description": "", "created_date": now}; rows.append(n)
    if o.title: n["title"] = o.title
    add = ""
    for l in o.lines:
        h, c, t = l.partition(": "); add += "<li>" + (f"<strong>{html.escape(h, False)}:</strong> {html.escape(t, False)}" if c else html.escape(l, False)) + "</li>"
    d = n.get("description") or ""
    if add: n["description"] = re.sub(r"</ul>\s*$", lambda m: add + "</ul>", d) if re.search(r"</ul>\s*$", d) else d + "<ul>" + add + "</ul>"
    n["updated_date"] = now; rows.sort(key=lambda r: str(r.get("date")), reverse=True)
    shards["PatchNote"] = bake.write("PatchNote", rows)
    open(bake.path("baked.json"), "w").write(bake.dump({**b, "v": re.sub(r"\D", "", now)[:17], "shards": shards}))
    print(n["date"], n["title"], "-", n["description"].count("<li>"), "lines. Commit and push to put it online.")
if __name__ == "__main__": main()
