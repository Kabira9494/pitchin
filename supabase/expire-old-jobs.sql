-- Hide jobs whose start date has already passed, so forgotten listings don't
-- clutter the site. Run the parts you need in Supabase > SQL Editor.
--
-- How it works: the site only ever shows jobs with status 'open', and only
-- 'open' jobs can receive offers. So setting a stale job to 'cancelled' makes
-- it disappear from browsing and stops new offers — without deleting anything,
-- so the poster still sees it in their dashboard. Jobs with no start date
-- (like full-time roles) are left alone.


-- 1) ONE-OFF: close every open job whose start date is already in the past.
--    Run this now to clear the current stale listings.
update public.jobs
set status = 'cancelled'
where status = 'open'
  and starts_on is not null
  and starts_on < (now() at time zone 'Australia/Darwin')::date;


-- 2) AUTOMATIC: make it happen every night on its own, using pg_cron.
--    Run this block once. After that you never have to think about it.
create extension if not exists pg_cron;

select cron.schedule(
  'expire-old-jobs',
  '0 15 * * *',  -- every day at 15:00 UTC = 00:30 in Darwin
  $$
    update public.jobs
    set status = 'cancelled'
    where status = 'open'
      and starts_on is not null
      and starts_on < (now() at time zone 'Australia/Darwin')::date
  $$
);

-- To stop the nightly job later:  select cron.unschedule('expire-old-jobs');


-- 3) DELETING SPECIFIC TEST JOBS you can't reach (e.g. posted from old
--    accounts whose passwords are lost). First look at what's there:
--
--    select j.id, j.title, j.starts_on, j.status, u.email
--    from public.jobs j
--    join auth.users u on u.id = j.poster_id
--    order by j.created_at desc;
--
--    Then delete the ones you don't want by their id (this also removes their
--    offers and messages, which is fine for test posts):
--
--    delete from public.jobs
--    where id in ('paste-an-id-here', 'paste-another-id-here');
