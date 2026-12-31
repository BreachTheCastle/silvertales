create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage; grant usage on schema auth, public, storage to anon,authenticated,service_role;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, pw text, raw_app_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant execute on function auth.uid() to public;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security; grant insert on storage.objects to authenticated;
