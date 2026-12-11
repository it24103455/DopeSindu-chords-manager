-- =====================================================================
-- UPDATE 1: Sinhala-friendly songs (replaces the ChordPro idea)
-- Run this AFTER vibes-schema.sql. Safe whether or not you added songs
-- yet, but any songs saved in the old text format will be cleared.
-- =====================================================================
-- New format for songs.content: a list of sections, each with lines.
-- Every line keeps its Sinhala text and its chords SEPARATELY:
--
-- [{ "type": "verse", "label": "Verse 1",
--    "lines": [
--      { "text": "සුන්දර සඳ එළියේ",
--        "chords": [ {"i": 0, "c": "G"}, {"i": 5, "c": "D"} ] }
--    ] }]
--
-- "i" = which letter-block of the line the chord sits above.
-- Because chords are never typed INSIDE the Sinhala word, the letters
-- never break, and a chord can be moved by just tapping another letter.

alter table public.songs alter column content drop default;
alter table public.songs alter column content type jsonb using '[]'::jsonb;
alter table public.songs alter column content set default '[]'::jsonb;
alter table public.songs add constraint songs_content_is_list
  check (jsonb_typeof(content) = 'array');

-- Audience copy: same structure but with the chords removed
create or replace function public.strip_chords(c jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'type',  sec.v->>'type',
      'label', sec.v->>'label',
      'lines', (select coalesce(jsonb_agg(ln.v->'text' order by ln.n), '[]'::jsonb)
                from jsonb_array_elements(sec.v->'lines') with ordinality as ln(v, n))
    ) order by sec.n), '[]'::jsonb)
  from jsonb_array_elements(c) with ordinality as sec(v, n);
$$;

alter table public.live_public drop column current_lyrics;
alter table public.live_public
  add column current_sections jsonb not null default '[]'::jsonb;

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
     current_sections, upcoming, updated_at)
  values
    (new.id, new.public_token, new.is_live, cur.title, cur.artist,
     public.strip_chords(coalesce(cur.content, '[]'::jsonb)), up, now())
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
