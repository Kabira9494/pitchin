-- Lets people report a dodgy job or user. Run this once in Supabase > SQL Editor.
-- Reports are write-only for members: anyone signed in can file one, but only
-- you (through the Supabase dashboard, which bypasses these rules) can read them.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

drop policy if exists "file a report" on public.reports;
create policy "file a report" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

create index if not exists reports_created_idx on public.reports (created_at desc);
