-- Include the next song's performance key in the public audience feed.
-- Run this once in Supabase Dashboard -> SQL Editor.
-- This version matches the separated lyrics/chords schema from database/03-separate-chord.sql.

create or replace function public.sync_live_public() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cur record;
  up jsonb;
begin
  select s.title, s.artist, s.lyrics, si.position
    into cur
  from public.setlist_items si
  join public.songs s on s.id = si.song_id
  where si.id = new.current_item_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'title', s.title,
        'artist', s.artist,
        'key', coalesce(nullif(s.performance_key, ''), nullif(s.original_key, ''))
      )
      order by si.position
    ),
    '[]'::jsonb
  )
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
    select si.song_id, new.id
    from public.setlist_items si
    where si.id = new.current_item_id;
  end if;

  return new;
end $$;

-- Refresh the public feed for any currently active performance.
update public.live_sessions
set updated_at = now()
where is_live = true;
