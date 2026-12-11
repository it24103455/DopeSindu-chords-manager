-- =====================================================================
-- DOPESINDU CHORDS MANAGER - Supabase schema (Phase 1)
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

-- ---------- 1. PEOPLE & ROLES ----------------------------------------
-- roles: 'pending' (just signed up), 'member' (approved), 'admin'
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  instrument   text,
  role         text not null default 'pending'
               check (role in ('pending','member','admin')),
  created_at   timestamptz not null default now()
);

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('member','admin'));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin');
$$;

-- Every new signup gets a profile. The very FIRST signup becomes admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)),
    case when exists (select 1 from public.profiles) then 'pending' else 'admin' end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins can change roles (members can never promote themselves)
create or replace function public.set_member_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('pending','member','admin') then raise exception 'Bad role'; end if;
  update public.profiles set role = p_role where id = p_user;
end $$;

-- ---------- 2. PUBLIC WEBSITE CONTENT (admin-managed) ----------------
create table public.band_profile (          -- always exactly one row
  id            int primary key default 1 check (id = 1),
  name          text not null default 'DopeSindu',
  tagline       text default 'Live music that moves the room',
  intro         text default 'A shared workspace for DopeSindu songs, chords, lyrics and live performances.',
  logo_url      text,
  hero_image_url text,
  email         text,
  phone         text,
  instagram_url text,
  facebook_url  text,
  youtube_url   text
);
insert into public.band_profile (id) values (1);

create table public.band_members (          -- cards shown on the home page
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  role_title  text,                         -- e.g. "Lead Vocals"
  photo_url   text,
  bio         text,
  sort_order  int not null default 0
);

create table public.gallery_photos (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,
  caption     text,
  sort_order  int not null default 0
);

-- ---------- 3. SONGS --------------------------------------------------
-- 'content' is stored in ChordPro style: chords inline in [brackets],
-- sections as directives. Example:
--   {start_of_verse: Verse 1}
--   [G]Hello from the [D]other side
--   {end_of_verse}
-- This makes transposing, editing one chord, and "chords above lyrics"
-- display easy, and keeps line breaks and sections exactly as typed.
create table public.songs (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (length(trim(title)) > 0),
  artist           text,
  original_key     text,
  performance_key  text,
  bpm              int check (bpm is null or bpm between 20 and 300),
  genre            text,
  content          text not null default '',
  notes            text,
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index songs_search_idx on public.songs (lower(title), lower(artist));

create table public.song_favorites (        -- each member's own favorites
  user_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  song_id  uuid not null references public.songs(id) on delete cascade,
  primary key (user_id, song_id)
);

-- ---------- 4. SETLISTS ----------------------------------------------
create table public.setlists (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  event_date  date,
  venue       text,
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table public.setlist_items (
  id          uuid primary key default gen_random_uuid(),
  setlist_id  uuid not null references public.setlists(id) on delete cascade,
  song_id     uuid not null references public.songs(id) on delete cascade,
  position    int not null default 0
);
create index setlist_items_order_idx on public.setlist_items (setlist_id, position);

-- Drag-and-drop: send the full list of item ids in the new order.
create or replace function public.reorder_setlist(p_setlist uuid, p_items uuid[])
returns void language plpgsql set search_path = '' as $$
begin
  if not public.is_member() then raise exception 'Not allowed'; end if;
  update public.setlist_items si set position = x.ord
  from unnest(p_items) with ordinality as x(id, ord)
  where si.id = x.id and si.setlist_id = p_setlist;
  -- nudge the live session so the audience list refreshes
  update public.live_sessions set updated_at = now()
  where setlist_id = p_setlist and is_live;
end $$;

-- ---------- 5. LIVE PERFORMANCE --------------------------------------
create table public.live_sessions (         -- private: band only
  id               uuid primary key default gen_random_uuid(),
  setlist_id       uuid not null references public.setlists(id) on delete cascade,
  current_item_id  uuid references public.setlist_items(id) on delete set null,
  is_live          boolean not null default true,
  public_token     text not null unique default encode(gen_random_bytes(9), 'hex'),
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  updated_by       uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at       timestamptz not null default now()
);
-- Only ONE live session at a time
create unique index one_live_session on public.live_sessions (is_live) where is_live;

-- What the audience is allowed to see: a small copy of the current song
-- (lyrics only, NO chords, NO notes) plus upcoming titles. Kept in sync
-- automatically by a trigger, so the audience never touches private tables.
create table public.live_public (
  session_id      uuid primary key references public.live_sessions(id) on delete cascade,
  public_token    text not null,
  is_live         boolean not null,
  current_title   text,
  current_artist  text,
  current_lyrics  text,
  upcoming        jsonb not null default '[]'::jsonb,
  updated_at      timestamptz not null default now()
);

create table public.play_log (              -- powers "recently played"
  id          uuid primary key default gen_random_uuid(),
  song_id     uuid not null references public.songs(id) on delete cascade,
  session_id  uuid references public.live_sessions(id) on delete set null,
  played_at   timestamptz not null default now()
);

create or replace function public.sync_live_public() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cur record;
  up  jsonb;
begin
  select s.title, s.artist, s.content, si.position
    into cur
  from public.setlist_items si
  join public.songs s on s.id = si.song_id
  where si.id = new.current_item_id;

  select coalesce(jsonb_agg(jsonb_build_object('title', s.title, 'artist', s.artist)
                            order by si.position), '[]'::jsonb)
    into up
  from public.setlist_items si
  join public.songs s on s.id = si.song_id
  where si.setlist_id = new.setlist_id
    and si.position > coalesce(cur.position, 0);

  insert into public.live_public
    (session_id, public_token, is_live, current_title, current_artist,
     current_lyrics, upcoming, updated_at)
  values
    (new.id, new.public_token, new.is_live, cur.title, cur.artist,
     regexp_replace(coalesce(cur.content, ''), '\[[^\]]*\]', '', 'g'),  -- strip chords
     up, now())
  on conflict (session_id) do update set
    is_live = excluded.is_live,
    current_title = excluded.current_title,
    current_artist = excluded.current_artist,
    current_lyrics = excluded.current_lyrics,
    upcoming = excluded.upcoming,
    updated_at = now();

  -- remember what was played
  if new.current_item_id is not null
     and (tg_op = 'INSERT' or new.current_item_id is distinct from old.current_item_id) then
    insert into public.play_log (song_id, session_id)
    select si.song_id, new.id from public.setlist_items si
    where si.id = new.current_item_id;
  end if;

  return new;
end $$;

create trigger live_sessions_sync
  after insert or update on public.live_sessions
  for each row execute function public.sync_live_public();

-- ---------- 6. housekeeping ------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger songs_touch before update on public.songs
  for each row execute function public.touch_updated_at();
create trigger live_sessions_touch before update on public.live_sessions
  for each row execute function public.touch_updated_at();

-- ---------- 7. ROW LEVEL SECURITY ------------------------------------
alter table public.profiles       enable row level security;
alter table public.band_profile   enable row level security;
alter table public.band_members   enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.songs          enable row level security;
alter table public.song_favorites enable row level security;
alter table public.setlists       enable row level security;
alter table public.setlist_items  enable row level security;
alter table public.live_sessions  enable row level security;
alter table public.live_public    enable row level security;
alter table public.play_log       enable row level security;

-- profiles: see yourself (even while pending) or, if approved, everyone
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_member());
-- users may edit ONLY name + instrument of their own profile (never role)
revoke update on public.profiles from authenticated, anon;
grant  update (display_name, instrument) on public.profiles to authenticated;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- public website content: everyone reads, only admins write
create policy "band_profile read"  on public.band_profile   for select using (true);
create policy "band_members read"  on public.band_members   for select using (true);
create policy "gallery read"       on public.gallery_photos for select using (true);
create policy "band_profile admin" on public.band_profile   for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "band_members admin" on public.band_members   for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "gallery admin"      on public.gallery_photos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- private band data: approved members only
create policy "songs members"      on public.songs          for all to authenticated
  using (public.is_member()) with check (public.is_member());
create policy "setlists members"   on public.setlists       for all to authenticated
  using (public.is_member()) with check (public.is_member());
create policy "items members"      on public.setlist_items  for all to authenticated
  using (public.is_member()) with check (public.is_member());
create policy "live members"       on public.live_sessions  for all to authenticated
  using (public.is_member()) with check (public.is_member());
create policy "playlog members"    on public.play_log       for all to authenticated
  using (public.is_member()) with check (public.is_member());
create policy "favorites own"      on public.song_favorites for all to authenticated
  using (user_id = auth.uid() and public.is_member())
  with check (user_id = auth.uid() and public.is_member());

-- AUDIENCE: read-only, and only the snapshot of a session that is live
create policy "audience read live" on public.live_public for select
  to anon, authenticated using (is_live);

-- ---------- 8. REALTIME ----------------------------------------------
alter publication supabase_realtime add table
  public.live_sessions, public.live_public, public.setlist_items,
  public.setlists, public.songs;

-- ---------- 9. PHOTO STORAGE -----------------------------------------
insert into storage.buckets (id, name, public)
values ('band-media', 'band-media', true)
on conflict (id) do nothing;

create policy "media public read" on storage.objects for select
  using (bucket_id = 'band-media');
create policy "media admin write" on storage.objects for all to authenticated
  using (bucket_id = 'band-media' and public.is_admin())
  with check (bucket_id = 'band-media' and public.is_admin());
