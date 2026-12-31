# Silver Tales site
- Public repo. Never commit hidden content (locked classes), characters, campaigns, or anyone's email address. Backups of those stay out of here.
- Content text must stay EXACTLY as the owner wrote it. Never reword, clean up or reformat `d/*.json`, except for changes the owner asked for: load those with `tools/apply_changes.py`, which skips anything edited on the site since. The database's `app.entries` holds edits newer than `d/baked.json`; run `tools/bake.py` before rebuilding anything in `d/`.
- `js/*.js` other than `shim.js` is compiled app code with small patches: edit in place with exact string replacements, then run the tests.
- All database access goes through the functions in `supabase/schema.sql`, each checking who asks. Compare nullable ids with `coalesce(... , false)`: a bare `user_id = auth.uid()` once let players edit ownerless records.
- Tests (`tests/`): `roles.mjs` checks privacy and campaigns, `crawl.mjs owner|player|anon` clicks through every page. They need a local Postgres and private seed data, so they don't run in CI.
