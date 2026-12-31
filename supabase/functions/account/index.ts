// Makes accounts (a username and password, no email) and lets the owner reset a player's password.
import { createClient } from "npm:@supabase/supabase-js@2";
const SITES = ["https://breachthecastle.github.io"];
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const TAKEN = ["admin", "owner", "silvertales", "moderator", "support", "system", "unknown", "anonymous"];

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const head = { "Access-Control-Allow-Origin": SITES.includes(o) ? o : SITES[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST", "Vary": "Origin", "Content-Type": "application/json" };
  const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: head });
  if (req.method === "OPTIONS") return new Response("ok", { headers: head });
  if (req.method !== "POST") return say(405, { message: "Not here." });
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return say(400, { message: "Bad request." }); }
  const pw = typeof b.password === "string" ? b.password : "";
  if (pw.length < 8 || pw.length > 72) return say(400, { message: "Use a password of 8 to 72 characters." });
  if (b.do === "signup") {
    const u = String(b.username || "").trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,24}$/.test(u)) return say(400, { message: "Usernames are 3 to 24 letters, numbers, - or _." });
    if (TAKEN.includes(u) || (await db.rpc("user_by_name", { p_name: u })).data) return say(400, { message: "That username is taken." });
    const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("st" + ip))), (x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const ok = await db.rpc("signup_ok", { p_ip: hash });
    if (ok.error) return say(500, { message: "Couldn't make the account. Try again." });
    if (!ok.data) return say(429, { message: "Too many new accounts just now. Try again in an hour." });
    const { error } = await db.auth.admin.createUser({ email: `${u}@players.silvertales.app`, password: pw, email_confirm: true, app_metadata: { username: u } });
    if (error) { console.error(error.message); return say(400, { message: /registered|exists|duplicate/i.test(error.message) ? "That username is taken." : "Couldn't make the account. Try again." }); }
    return say(200, { ok: true });
  }
  if (b.do === "reset") {
    const { data } = await db.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer /, ""));
    if (!data?.user || !(await db.rpc("is_owner_id", { p_id: data.user.id })).data) return say(403, { message: "Only the site's owner can do this." });
    if (typeof b.user !== "string" || (await db.rpc("is_owner_id", { p_id: b.user })).data) return say(400, { message: "Use Change Password for your own account." });
    const { error } = await db.auth.admin.updateUserById(b.user, { password: pw });
    return error ? say(400, { message: error.message }) : say(200, { ok: true });
  }
  return say(400, { message: "Bad request." });
});
