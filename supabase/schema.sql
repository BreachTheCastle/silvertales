-- Silver Tales database.
-- Nobody can touch the tables directly: every read and write goes through the
-- functions at the bottom, which check who is asking.
create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

create table app.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,24}$'),
  name text not null default '',
  role text not null default 'player' check (role in ('player','owner')),
  created_at timestamptz not null default now());
-- the owner's edits to the public compendium, newer than the files on GitHub
create table app.entries (
  e text not null, id text not null, data jsonb, gone boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(), primary key (e, id));
create index on app.entries (updated_at);
-- only ever shown to the owner: locked classes and old versions
create table app.hidden (
  e text not null, id text not null, k text, data jsonb not null,
  updated_at timestamptz not null default clock_timestamp(), primary key (e, id));
create index on app.hidden (e, k);
-- characters, campaigns, dice rolls, favourites, suggestions...
create table app.records (
  e text not null, id text primary key, user_id uuid references auth.users(id) on delete cascade,
  author text not null, campaign_id text, data jsonb not null, size int not null default 0,
  created_date text not null, updated_date text not null);
create index on app.records (e, user_id);
create index on app.records (e, campaign_id);
create index on app.records (author);
create table app.old_people (label text primary key, email text not null, user_id uuid references auth.users(id) on delete set null);
create table app.signups (ip text not null, at timestamptz not null default now());
alter table app.profiles enable row level security; alter table app.entries enable row level security;
alter table app.hidden enable row level security; alter table app.records enable row level security;
alter table app.old_people enable row level security; alter table app.signups enable row level security;

create function app.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from app.profiles where id = auth.uid() and role = 'owner') $$;
create function app.uname() returns text language sql stable security definer set search_path = '' as
$$ select username from app.profiles where id = auth.uid() $$;
create function app.stamp() returns text language sql volatile set search_path = '' as
$$ select to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US') $$;
create function app.is_people(p_e text) returns boolean language sql immutable set search_path = '' as
$$ select p_e in ('Character','Campaign','CampaignContent','CampaignJournalEntry','CombatEncounter','DiceRollLog','Comment','Suggestion','Favorite','Draft') $$;

-- dm, admin, member or none
create function app.camp_role(p_id text) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when auth.uid() is null then 'none'
    when c.user_id = auth.uid() or app.is_owner() then 'dm'
    when c.data->'admin_emails' ? app.uname() then 'admin'
    when c.data->'banned_emails' ? app.uname() then 'none'
    when c.data->'member_emails' ? app.uname() then 'member' else 'none' end
    from app.records c where c.id = p_id and c.e = 'Campaign'), 'none') $$;

create function app.can_see(r app.records) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(r.user_id = auth.uid(), false) or app.is_owner() or case r.e
    when 'Suggestion' then true when 'Comment' then true
    when 'Campaign' then auth.uid() is not null
    when 'Character' then coalesce(r.data->>'visibility','private') = 'public'
      or case app.camp_role(r.campaign_id) when 'dm' then true when 'admin' then true
         when 'member' then not coalesce((r.data->>'campaign_hidden')::boolean, false) else false end
    when 'DiceRollLog' then case app.camp_role(r.campaign_id) when 'dm' then true when 'admin' then true
         when 'member' then not coalesce((r.data->>'is_hidden')::boolean, false) else false end
    when 'CombatEncounter' then app.camp_role(r.campaign_id) in ('dm','admin')
    when 'CampaignContent' then app.camp_role(r.campaign_id) <> 'none'
    when 'CampaignJournalEntry' then app.camp_role(r.campaign_id) <> 'none'
    else false end $$;

create function app.out(r app.records) returns jsonb language sql stable set search_path = '' as $$
  select r.data || jsonb_build_object('id', r.id, 'created_date', r.created_date, 'updated_date', r.updated_date,
    'created_by', r.author, 'created_by_id', r.user_id) $$;

create function app.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb;
begin
  -- Supabase adds the row first and its app metadata a moment later in the same transaction,
  -- so this runs at the end of the transaction and reads the row again.
  select raw_app_meta_data into m from auth.users where id = new.id; if not found then return null; end if;
  -- accounts are only made by the site's own sign-up function, which sets this
  if coalesce(m->>'username','') = '' then raise exception 'Sign up on the site.'; end if;
  insert into app.profiles (id, username, name) values (new.id, m->>'username', coalesce(nullif(m->>'name',''), m->>'username'));
  return null;
end $$;
create constraint trigger on_new_user after insert on auth.users deferrable initially deferred for each row execute function app.new_user();

------------------------------------------------------------------ public compendium
create function public.pub_since(p_after timestamptz) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('now', clock_timestamp(), 'rows', coalesce(jsonb_agg(jsonb_build_object('e', e, 'id', id, 'd', data, 'x', gone, 't', updated_at) order by updated_at), '[]'))
  from app.entries where updated_at > p_after $$;
create function public.pub_save(p_e text, p_id text, p_data jsonb, p_hidden jsonb default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_owner() then raise exception 'Only the site''s owner can change this.'; end if;
  if app.is_people(p_e) then raise exception 'Wrong kind of entry.'; end if;
  if coalesce((p_data->>'friends_only')::boolean, false) then raise exception 'This entry is for friends only.'; end if;
  delete from app.friends where e = p_e and id = p_id;
  insert into app.entries as t (e, id, data, gone, updated_at) values (p_e, p_id, p_data, p_data is null, clock_timestamp())
    on conflict (e, id) do update set data = excluded.data, gone = excluded.gone, updated_at = excluded.updated_at;
  if p_hidden is null then delete from app.hidden where e = p_e and id = p_id;
  else insert into app.hidden (e, id, data) values (p_e, p_id, p_hidden) on conflict (e, id) do update set data = excluded.data, updated_at = clock_timestamp(); end if;
end $$;
create function public.hidden_list(p_e text, p_k text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(data), '[]') from app.hidden where app.is_owner() and e = p_e and (p_k is null or k = p_k) $$;
create function public.version_save(p_id text, p_k text, p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_owner() then return; end if;
  insert into app.hidden (e, id, k, data) values ('VersionHistory', p_id, p_k, p_data);
  delete from app.hidden where e = 'VersionHistory' and k = p_k and id not in
    (select id from app.hidden where e = 'VersionHistory' and k = p_k order by updated_at desc limit 15);
end $$;

------------------------------------------------------------------ friends-only entries
-- Shown to the owner and to accounts the owner approved. They never go in the files on GitHub:
-- app.entries only gets an empty "gone" mark for them, so a public copy of the same entry disappears.
alter table app.profiles add column friend boolean not null default false;
create table app.friends (
  e text not null, id text not null, data jsonb not null,
  updated_at timestamptz not null default clock_timestamp(), primary key (e, id));
alter table app.friends enable row level security;
create function app.is_friend() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from app.profiles where id = auth.uid() and (friend or role = 'owner')) $$;
create function public.friends_list(p_e text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(data || jsonb_build_object('id', id, 'friends_only', true)), '[]') from app.friends where app.is_friend() and e = p_e $$;
create function public.friends_save(p_e text, p_id text, p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_owner() then raise exception 'Only the site''s owner can change this.'; end if;
  if p_data is null or app.is_people(p_e) then raise exception 'Wrong kind of entry.'; end if;
  insert into app.entries as t (e, id, data, gone, updated_at) values (p_e, p_id, null, true, clock_timestamp())
    on conflict (e, id) do update set data = null, gone = true, updated_at = case when t.gone then t.updated_at else excluded.updated_at end;
  delete from app.hidden where e = p_e and id = p_id;
  insert into app.friends (e, id, data) values (p_e, p_id, p_data) on conflict (e, id) do update set data = excluded.data, updated_at = clock_timestamp();
end $$;
-- the same entries rewritten for the new rules (only the changed fields), kept beside the current text
alter table app.friends add column next jsonb;
create function public.friends_next(p_e text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(id, next), '{}') from app.friends where app.is_friend() and e = p_e and next is not null $$;
create function public.friend_set(p_user uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_owner() then raise exception 'Only the site''s owner can do this.'; end if;
  update app.profiles set friend = coalesce(p_on, false) where id = p_user; if not found then raise exception 'No such account.'; end if;
end $$;

------------------------------------------------------------------ people's things
create function public.rec_list(p_e text, p_q jsonb default '{}') returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(app.out(r)), '[]') from app.records r
  where r.e = p_e and app.is_people(p_e)
    and (not p_q ? 'id' or r.id = p_q->>'id') and (not p_q ? 'created_by' or r.author = p_q->>'created_by')
    and (not p_q ? 'campaign_id' or r.campaign_id = p_q->>'campaign_id')
    and r.data @> (p_q - 'id' - 'created_by' - 'campaign_id')
    and (app.can_see(r) or (p_q ? 'id' and r.e = 'Character' and r.data->>'visibility' = 'link_only')) $$;

create function public.rec_create(p_e text, p_id text, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r app.records; u text := app.uname(); d jsonb := p_data - 'id' - 'created_date' - 'updated_date' - 'created_by' - 'created_by_id'; c text := nullif(p_data->>'campaign_id',''); t text := app.stamp(); n int; b bigint;
begin
  if u is null then raise exception 'Sign in to save this.'; end if;
  if not app.is_people(p_e) then raise exception 'Only the site''s owner can change this.'; end if;
  if p_id !~ '^[a-f0-9]{24}$' then raise exception 'Bad id.'; end if;
  if c is not null and p_e not in ('Character') and app.camp_role(c) = 'none' then raise exception 'Join this campaign first.'; end if;
  if p_e in ('CampaignJournalEntry','CombatEncounter') and app.camp_role(c) not in ('dm','admin') then raise exception 'Only the DM can do this.'; end if;
  if p_e = 'CampaignContent' and d->>'content_type' in ('NPC','Location') and app.camp_role(c) not in ('dm','admin') then raise exception 'Only the DM can do this.'; end if;
  if p_e = 'Campaign' and not app.is_owner() then d := d || jsonb_build_object('dm_user_id', auth.uid()); end if;
  if p_e in ('Suggestion','Comment') then d := d || jsonb_build_object('author_email', u, 'upvotes', jsonb_build_array(u), 'downvotes', '[]'::jsonb, 'is_pinned', false); end if;
  if p_e in ('Draft') then d := d || jsonb_build_object('author_email', u); end if;
  if p_e in ('Favorite') then d := d || jsonb_build_object('user_email', u); end if;
  if p_e = 'DiceRollLog' and c is null and d->>'character_id' is not null then   -- so the campaign's DM sees the roll
    select x.campaign_id into c from app.records x where x.e = 'Character' and x.id = d->>'character_id' and x.user_id = auth.uid();
    if app.camp_role(c) = 'none' then c := null; end if;
  end if;
  if not app.is_owner() then
    select count(*), coalesce(sum(size),0) into n, b from app.records where user_id = auth.uid();
    if n >= 5000 or b + pg_column_size(d) > 25000000 then raise exception 'Your account is full. Delete something first.'; end if;
  end if;
  if length(d::text) > 6000000 then raise exception 'That is too big to save.'; end if;
  insert into app.records values (p_e, p_id, auth.uid(), u, c, d, pg_column_size(d), t, t) returning * into r;
  return app.out(r);
end $$;

-- one person's own vote, whatever else they sent
create function app.vote(old_v jsonb, new_v jsonb, u text) returns jsonb language sql immutable set search_path = '' as $$
  select case when coalesce(new_v, '[]') ? u then (coalesce(old_v, '[]') - u) || jsonb_build_array(u) else coalesce(old_v, '[]') - u end $$;

create function public.rec_update(p_e text, p_id text, p_patch jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r app.records; p jsonb := p_patch - 'id' - 'created_date' - 'updated_date' - 'created_by' - 'created_by_id'; u text := app.uname(); own boolean; cr text; b bigint;
begin
  if u is null then raise exception 'Sign in to save this.'; end if;
  select * into r from app.records where id = p_id and e = p_e for update;
  if not found or not app.can_see(r) then raise exception 'Not found'; end if;
  own := app.is_owner() or coalesce(r.user_id = auth.uid(), false);
  if p_e = 'Campaign' then
    cr := app.camp_role(p_id);
    if cr in ('dm','admin') then if not own then p := p - 'dm_user_id' - 'admin_emails'; end if;
    elsif cr = 'member' then p := (select coalesce(jsonb_object_agg(key, value), '{}') from jsonb_each(p) where key in ('party_loot','party_currency','proposed_sessions'));
    else raise exception 'Join this campaign first.'; end if;
  elsif p_e in ('Suggestion','Comment') then
    if not own then p := (select coalesce(jsonb_object_agg(key, value), '{}') from jsonb_each(p) where key in ('upvotes','downvotes')); end if;
    if not app.is_owner() then p := p - 'is_pinned' - 'author_email'; end if;
    if p ? 'upvotes' then p := p || jsonb_build_object('upvotes', app.vote(r.data->'upvotes', p->'upvotes', u)); end if;
    if p ? 'downvotes' then p := p || jsonb_build_object('downvotes', app.vote(r.data->'downvotes', p->'downvotes', u)); end if;
  elsif not own then
    cr := app.camp_role(r.campaign_id);
    if cr not in ('dm','admin') then raise exception 'You can''t change this.'; end if;
    if p_e = 'Character' then p := (select coalesce(jsonb_object_agg(key, value), '{}') from jsonb_each(p) where key in ('sheet_data','campaign_id','campaign_name')); if nullif(p->>'campaign_id','') is not null then p := p - 'campaign_id' - 'campaign_name'; end if;
    elsif p_e not in ('CampaignContent','CampaignJournalEntry','CombatEncounter') then raise exception 'You can''t change this.'; end if;
  end if;
  if p ? 'campaign_id' and p_e <> 'Character' and coalesce(p->>'campaign_id','') <> coalesce(r.campaign_id,'') and app.camp_role(p->>'campaign_id') = 'none' then raise exception 'Join this campaign first.'; end if;
  r.data := r.data || p; r.campaign_id := nullif(r.data->>'campaign_id',''); r.updated_date := app.stamp(); r.size := pg_column_size(r.data);
  if length(r.data::text) > 6000000 then raise exception 'That is too big to save.'; end if;
  if not app.is_owner() then select coalesce(sum(size),0) into b from app.records where user_id = r.user_id and id <> r.id; if b + r.size > 25000000 then raise exception 'This account is full. Delete something first.'; end if; end if;
  update app.records set data = r.data, campaign_id = r.campaign_id, updated_date = r.updated_date, size = r.size where id = p_id;
  return app.out(r);
end $$;

create function public.rec_delete(p_e text, p_id text) returns void language plpgsql security definer set search_path = '' as $$
declare r app.records;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select * into r from app.records where id = p_id and e = p_e; if not found then return; end if;
  if not (app.is_owner() or coalesce(r.user_id = auth.uid(), false) or (p_e in ('CampaignContent','CampaignJournalEntry','CombatEncounter','DiceRollLog') and app.camp_role(r.campaign_id) in ('dm','admin'))) then raise exception 'You can''t delete this.'; end if;
  if p_e = 'Suggestion' then delete from app.records where e = 'Comment' and data->>'suggestion_id' = p_id;
  elsif p_e = 'Comment' then delete from app.records where e = 'Comment' and data->>'parent_comment_id' = p_id;
  elsif p_e = 'Character' then delete from app.records where e = 'DiceRollLog' and data->>'character_id' = p_id and user_id = r.user_id;
  elsif p_e = 'Campaign' then
    delete from app.records where e in ('CampaignContent','CampaignJournalEntry','CombatEncounter') and campaign_id = p_id;
    update app.records set campaign_id = null, data = data || '{"campaign_id":null,"campaign_name":null}' where e = 'Character' and campaign_id = p_id;
  end if;
  delete from app.records where id = p_id;
end $$;

create function public.camp_join(p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r app.records; u text := app.uname();
begin
  if u is null then raise exception 'Sign in to join.'; end if;
  select * into r from app.records where id = p_id and e = 'Campaign' for update; if not found then raise exception 'Not found'; end if;
  if r.data->'banned_emails' ? u then raise exception 'You can''t join this campaign.'; end if;
  if not coalesce(r.data->'member_emails' ? u, false) then
    r.data := r.data || jsonb_build_object('member_emails', case when jsonb_typeof(r.data->'member_emails') = 'array' then r.data->'member_emails' else '[]' end || jsonb_build_array(u));
    update app.records set data = r.data, updated_date = app.stamp() where id = p_id returning * into r;
  end if;
  return app.out(r);
end $$;

------------------------------------------------------------------ accounts
create function public.me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'username', username, 'name', name, 'role', role, 'friend', friend) from app.profiles where id = auth.uid() $$;
create function public.me_name(p_name text) returns void language sql security definer set search_path = '' as $$
  update app.profiles set name = left(btrim(p_name), 60) where id = auth.uid() and btrim(p_name) <> '' $$;
create function public.people() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when app.is_owner() then jsonb_build_object(
    'accounts', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name, 'role', p.role, 'friend', p.friend, 'characters', (select count(*) from app.records r where r.user_id = p.id and r.e = 'Character')) order by p.created_at), '[]') from app.profiles p),
    'old', (select coalesce(jsonb_agg(jsonb_build_object('label', o.label, 'email', o.email, 'user_id', o.user_id, 'characters', (select coalesce(jsonb_agg(r.data->>'name'), '[]') from app.records r where r.author = o.label and r.e = 'Character')) order by o.email), '[]') from app.old_people o)) end $$;
-- give everything an old Base44 player made to their new account
create function public.people_link(p_label text, p_user uuid) returns int language plpgsql security definer set search_path = '' as $$
declare u text; n int;
begin
  if not app.is_owner() then raise exception 'Only the site''s owner can do this.'; end if;
  select username into u from app.profiles where id = p_user; if u is null then raise exception 'No such account.'; end if;
  if not exists (select 1 from app.old_people where label = p_label and user_id is null) then raise exception 'Already given to someone.'; end if;
  update app.records set user_id = p_user, author = u where author = p_label; get diagnostics n = row_count;
  update app.records set data = replace(data::text, to_json(p_label)::text, to_json(u)::text)::jsonb where e in ('Campaign','Suggestion','Comment','Favorite') and data::text like '%' || p_label || '%';
  update app.old_people set user_id = p_user where label = p_label;
  return n;
end $$;
-- used only by the sign-up function: at most 6 new accounts an hour from one address, 200 a day in all
create function public.signup_ok(p_ip text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from app.signups where at < now() - interval '1 day';
  if (select count(*) from app.signups where ip = p_ip and at > now() - interval '1 hour') >= 6 or (select count(*) from app.signups) >= 200 then return false; end if;
  insert into app.signups (ip) values (p_ip); return true;
end $$;
create function public.is_owner_id(p_id uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from app.profiles where id = p_id and role = 'owner') $$;
create function public.user_by_name(p_name text) returns uuid language sql stable security definer set search_path = '' as $$ select id from app.profiles where username = p_name $$;

revoke execute on all functions in schema app from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.pub_since(timestamptz), public.rec_list(text, jsonb) to anon, authenticated;
grant execute on function public.pub_save(text, text, jsonb, jsonb), public.hidden_list(text, text), public.version_save(text, text, jsonb), public.rec_create(text, text, jsonb), public.rec_update(text, text, jsonb), public.rec_delete(text, text), public.camp_join(text), public.me(), public.me_name(text), public.people(), public.people_link(text, uuid), public.friends_list(text), public.friends_next(text), public.friends_save(text, text, jsonb), public.friend_set(uuid, boolean) to authenticated;
grant execute on function public.signup_ok(text), public.is_owner_id(uuid), public.user_by_name(text) to service_role;

------------------------------------------------------------------ pictures people add
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('pics', 'pics', true, 5242880, array['image/webp','image/png','image/jpeg','image/gif','application/pdf','text/plain']);
create function public.pic_ok(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and split_part(p_name, '/', 1) = auth.uid()::text and (app.is_owner() or (select count(*) from storage.objects o where o.bucket_id = 'pics' and o.name like auth.uid()::text || '/%') < 60) $$;
revoke execute on function public.pic_ok(text) from public, anon; grant execute on function public.pic_ok(text) to authenticated;
create policy "add own pictures" on storage.objects for insert to authenticated with check (bucket_id = 'pics' and public.pic_ok(name));
