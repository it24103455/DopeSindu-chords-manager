-- Automatically end VIBES live sessions 10 hours after they start.
-- Run this once in Supabase Dashboard -> SQL Editor.
create extension if not exists pg_cron with schema pg_catalog;

do $$
declare
  existing_job bigint;
begin
  select jobid into existing_job
  from cron.job
  where jobname = 'vibes-expire-live-sessions';

  if existing_job is not null then
    perform cron.unschedule(existing_job);
  end if;

  perform cron.schedule(
    'vibes-expire-live-sessions',
    '*/5 * * * *',
    $job$
      update public.live_sessions
      set is_live = false,
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where is_live = true
        and started_at <= now() - interval '10 hours';
    $job$
  );
end
$$;
