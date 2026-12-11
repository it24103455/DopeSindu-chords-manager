-- =====================================================================
-- UPDATE 5: per-member live sync leaders
-- Run once in Supabase Dashboard -> SQL Editor.
-- Each member can follow another member's song stream, or lead their own.
-- =====================================================================

create table if not exists public.member_sync_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  leader_id uuid not null references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.live_member_states (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  leader_id uuid not null references public.profiles(id) on delete cascade,
  current_item_id uuid references public.setlist_items(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (session_id, leader_id)
);

alter table public.member_sync_preferences enable row level security;
alter table public.live_member_states enable row level security;

drop policy if exists "sync preferences own read" on public.member_sync_preferences;
create policy "sync preferences own read"
  on public.member_sync_preferences for select to authenticated
  using (user_id = auth.uid() and public.is_member());

drop policy if exists "sync preferences own insert" on public.member_sync_preferences;
create policy "sync preferences own insert"
  on public.member_sync_preferences for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_member()
    and exists (
      select 1 from public.profiles p
      where p.id = leader_id and p.role in ('member','admin')
    )
  );

drop policy if exists "sync preferences own update" on public.member_sync_preferences;
create policy "sync preferences own update"
  on public.member_sync_preferences for update to authenticated
  using (user_id = auth.uid() and public.is_member())
  with check (
    user_id = auth.uid()
    and public.is_member()
    and exists (
      select 1 from public.profiles p
      where p.id = leader_id and p.role in ('member','admin')
    )
  );

drop policy if exists "live member states read" on public.live_member_states;
create policy "live member states read"
  on public.live_member_states for select to authenticated
  using (public.is_member());

drop policy if exists "live member states own insert" on public.live_member_states;
create policy "live member states own insert"
  on public.live_member_states for insert to authenticated
  with check (leader_id = auth.uid() and public.is_member());

drop policy if exists "live member states own update" on public.live_member_states;
create policy "live member states own update"
  on public.live_member_states for update to authenticated
  using (leader_id = auth.uid() and public.is_member())
  with check (leader_id = auth.uid() and public.is_member());

grant select, insert, update, delete
  on public.member_sync_preferences, public.live_member_states
  to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'live_member_states'
  ) then
    alter publication supabase_realtime add table public.live_member_states;
  end if;
end $$;
