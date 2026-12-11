-- =====================================================================
-- UPDATE 3: explicit permissions
-- Run this LAST (after 01, 02 and 03). It is safe to run whether or not
-- you ticked "Automatically expose new tables" when creating the project.
--
-- Two locks protect your data: permissions (this file) and Row Level
-- Security (already set up). A request must pass both. Here we start
-- from "nobody can do anything" and then allow only what the app needs.
-- =====================================================================

revoke all on all tables in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;

-- public website + audience page: anyone can READ these, nothing else
grant select on public.band_profile, public.band_members,
                public.gallery_photos, public.live_public
  to anon, authenticated;

-- admins edit the public website content (RLS limits this to admins)
grant insert, update, delete on public.band_profile, public.band_members,
                                public.gallery_photos
  to authenticated;

-- logged-in band members work with the private band data (RLS limits this
-- to approved members)
grant select, insert, update, delete on public.songs, public.song_favorites,
  public.setlists, public.setlist_items, public.live_sessions, public.play_log
  to authenticated;

-- profiles: read, and edit only your own name + instrument
grant select on public.profiles to authenticated;
grant update (display_name, instrument) on public.profiles to authenticated;

-- helper functions the app calls
grant execute on function public.is_member(), public.is_admin(),
  public.set_member_role(uuid, text), public.reorder_setlist(uuid, uuid[])
  to authenticated;
