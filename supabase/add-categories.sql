-- Adds job categories to a database that was created before categories existed.
-- Run this once in Supabase > SQL Editor. Safe to run more than once.
--
-- Fresh installs don't need this — schema.sql already includes the column.

alter table public.jobs add column if not exists category text not null default 'other';
create index if not exists jobs_category_idx on public.jobs (category);
