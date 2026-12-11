-- Member-owned band profiles: public read, owner-only edits.
alter table public.profiles
  add column if not exists bio text,
  add column if not exists photo_url text;

drop policy if exists "public approved member profiles" on public.profiles;
create policy "public approved member profiles"
  on public.profiles for select to anon, authenticated
  using (role in ('member', 'admin'));

grant select (id, display_name, instrument, bio, photo_url, role)
  on public.profiles to anon, authenticated;
grant update (bio, photo_url)
  on public.profiles to authenticated;

drop policy if exists "members upload own profile photos" on storage.objects;
create policy "members upload own profile photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'band-media' and public.is_member()
    and (storage.foldername(name))[1] = 'member-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "members update own profile photos" on storage.objects;
create policy "members update own profile photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'band-media' and public.is_member()
    and (storage.foldername(name))[1] = 'member-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'band-media' and public.is_member()
    and (storage.foldername(name))[1] = 'member-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "members delete own profile photos" on storage.objects;
create policy "members delete own profile photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'band-media' and public.is_member()
    and (storage.foldername(name))[1] = 'member-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

notify pgrst, 'reload schema';
