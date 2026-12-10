-- Make stale jobs disappear from the site automatically.
--
-- How it works: the site only ever shows jobs with status 'open', and only
-- 'open' jobs can take offers. So setting a stale job to 'cancelled' makes it
-- vanish from browsing and stops new offers — without deleting the row, so the
-- poster still sees it in their dashboard and nothing is lost. A job is "stale"
-- when its start date has passed, or when it has sat open for 45 days without
-- being taken. Full-time roles (no start date, under 45 days) are left alone.


-- 1) ONE-OFF: clear the current stale listings right now.
update public.jobs
set status = 'cancelled'
where status = 'open'
  and (
    (starts_on is not null and starts_on < (now() at time zone 'Australia/Darwin')::date)
    or created_at < now() - interval '45 days'
  );


-- 2) AUTOMATIC: do it every night from now on, using pg_cron.
--    Run this block once. After that it looks after itself.
create extension if not exists pg_cron;

select cron.unschedule('expire-old-jobs')
where exists (select 1 from cron.job where jobname = 'expire-old-jobs');

select cron.schedule(
  'expire-old-jobs',
  '0 15 * * *',  -- every day at 15:00 UTC = 00:30 in Darwin
  $$
    update public.jobs
    set status = 'cancelled'
    where status = 'open'
      and (
        (starts_on is not null and starts_on < (now() at time zone 'Australia/Darwin')::date)
        or created_at < now() - interval '45 days'
      )
  $$
);

-- To stop the nightly job later:  select cron.unschedule('expire-old-jobs');


-- 3) DELETING specific test jobs you can't reach (e.g. posted from old accounts
--    whose passwords are lost). First look at what's there:
--
--    select j.id, j.title, j.starts_on, j.status, u.email
--    from public.jobs j
--    join auth.users u on u.id = j.poster_id
--    order by j.created_at desc;
--
--    Then delete the ones you don't want by id (this also removes their offers
--    and messages, which is fine for test posts):
--
--    delete from public.jobs
--    where id in ('paste-an-id-here', 'paste-another-id-here');
