-- Profile pictures and job photos. Run once in Supabase > SQL Editor.
-- Adds the columns the app saves photo URLs into, and a public storage bucket
-- to keep the image files in.

alter table public.profiles add column if not exists avatar_url text;
alter table public.jobs add column if not exists photos text[] not null default '{}';

insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do update set public = true;
