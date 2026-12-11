-- =====================================================================
-- UPDATE 2: chord sheet is SEPARATE from lyrics
-- Run this AFTER vibes-schema-update-1.sql.
-- Any songs saved before this are cleared (the app isn't built yet, so
-- there shouldn't be any).
-- =====================================================================
-- Every song now has two independent lists of sections, same shape:
--
--   lyrics: [{ "type": "verse",  "label": "Verse 1", "text": "line 1\nline 2" }]
--   chords: [{ "type": "verse",  "label": "Verse 1", "text": "G  D  Em  C" }]
--
-- Nothing is mixed together. How they are shown (lyrics only, chords
-- only, or both side by side, and which side is which) is a viewing
-- choice each musician makes on their own phone, so it is not stored here.

alter table public.songs drop column content;
alter table public.songs add column lyrics jsonb not null default '[]'::jsonb;
alter table public.songs add column chords jsonb not null default '[]'::jsonb;
alter table public.songs add constraint songs_lyrics_is_list
  check (jsonb_typeof(lyrics) = 'array');
alter table public.songs add constraint songs_chords_is_list
  check (jsonb_typeof(chords) = 'array');

-- The audience copy is now simply the lyrics (chords never leave the band)
create or replace function public.sync_live_public() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cur record;
  up  jsonb;
begin
  select s.title, s.artist, s.lyrics, si.position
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
     current_sections, upcoming, updated_at)
  values
    (new.id, new.public_token, new.is_live, cur.title, cur.artist,
     coalesce(cur.lyrics, '[]'::jsonb), up, now())
  on conflict (session_id) do update set
    is_live = excluded.is_live,
    current_title = excluded.current_title,
    current_artist = excluded.current_artist,
    current_sections = excluded.current_sections,
    upcoming = excluded.upcoming,
    updated_at = now();

  if new.current_item_id is not null
     and (tg_op = 'INSERT' or new.current_item_id is distinct from old.current_item_id) then
    insert into public.play_log (song_id, session_id)
    select si.song_id, new.id from public.setlist_items si
    where si.id = new.current_item_id;
  end if;

  return new;
end $$;

drop function if exists public.strip_chords(jsonb);

-- refresh any session that is live right now
update public.live_sessions set updated_at = now() where is_live;
