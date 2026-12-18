-- our-space database schema
--
-- Run this whole file in the SQL Editor of an EMPTY Supabase project
-- (Dashboard -> SQL Editor -> New query -> paste -> Run).
-- It is idempotent: running it again on the same project does not fail
-- and does not delete data.
--
-- Source of truth: this schema was derived from how the app uses the
-- database (src/storage.ts and the RoomRow / RoomData types in src/types.ts).
-- It was NOT exported from the production database, so column types,
-- defaults and policies may differ slightly from production.
-- See supabase/README.md for how to compare it with production.

-- ---------------------------------------------------------------------------
-- Table: rooms
-- One row per shared room. All room content (dates, songs, photo list...)
-- lives in the `data` jsonb column with the shape of RoomData.
-- ---------------------------------------------------------------------------
create table if not exists public.rooms (
  code       text        primary key,
  data       jsonb       not null default '{}'::jsonb,
  linked     boolean     not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Storage bucket: photos
-- Public bucket: the app builds image URLs with getPublicUrl().
-- Object paths look like "<roomCode>/<timestamp>-<fileName>".
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Access policies
--
-- WARNING: these policies are INTENTIONALLY PERMISSIVE.
-- They mirror the CURRENT behavior of the app, which talks to Supabase with
-- the publishable (anon) key and no user authentication. Anyone with the key
-- can read, create and update any room, and upload or delete any photo.
-- They exist only so the app works the same against a test project.
-- They will be replaced by proper rules in roadmap task T-07.
-- ---------------------------------------------------------------------------

-- rooms: the app does select, insert and update (never delete).
-- Explicit grants, in case the project does not auto-grant new tables
-- in the public schema to the anon role.
grant usage on schema public to anon;
grant select, insert, update on table public.rooms to anon;

alter table public.rooms enable row level security;

drop policy if exists "rooms_anon_select" on public.rooms;
create policy "rooms_anon_select"
  on public.rooms
  for select
  to anon
  using (true);

drop policy if exists "rooms_anon_insert" on public.rooms;
create policy "rooms_anon_insert"
  on public.rooms
  for insert
  to anon
  with check (true);

drop policy if exists "rooms_anon_update" on public.rooms;
create policy "rooms_anon_update"
  on public.rooms
  for update
  to anon
  using (true)
  with check (true);

-- storage.objects (bucket "photos"): the app uploads and deletes files.
-- Delete through the Storage API also needs select on the object.
-- Public URLs are served without these policies because the bucket is public.
drop policy if exists "photos_anon_select" on storage.objects;
create policy "photos_anon_select"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'photos');

drop policy if exists "photos_anon_insert" on storage.objects;
create policy "photos_anon_insert"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'photos');

drop policy if exists "photos_anon_delete" on storage.objects;
create policy "photos_anon_delete"
  on storage.objects
  for delete
  to anon
  using (bucket_id = 'photos');
