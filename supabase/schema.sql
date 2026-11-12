-- GigPop database. Paste all of this into Supabase > SQL Editor and click Run.

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  suburb text not null default '',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Make a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Stripe payout details are kept apart from public profiles
create table public.payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stripe_account_id text unique,
  payouts_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------- Jobs ----------
create type public.job_type as enum ('hourly', 'one_day', 'short_term', 'full_time');
create type public.job_status as enum ('draft', 'open', 'assigned', 'paid', 'completed', 'cancelled');

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  job_type public.job_type not null,
  category text not null default 'other', -- what kind of work: see CATEGORIES in lib/jobs.js
  photos text[] not null default '{}', -- public URLs of job photos
  budget_cents integer not null check (budget_cents >= 1000), -- total price, or yearly salary for full time
  hours numeric(4,1) check (hours is null or hours between 1 and 80), -- hourly jobs only
  suburb text not null,
  remote boolean not null default false,
  starts_on date,
  status public.job_status not null default 'open',
  assigned_offer_id uuid,
  created_at timestamptz not null default now()
);
create index jobs_open_idx on public.jobs (status, created_at desc);
create index jobs_category_idx on public.jobs (category);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents integer check (amount_cents is null or amount_cents >= 1000), -- empty for full-time applications
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);
create index offers_job_idx on public.offers (job_id);

alter table public.jobs
  add constraint jobs_assigned_offer_fkey foreign key (assigned_offer_id) references public.offers(id) on delete set null;

-- ---------- Payments ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  kind text not null check (kind in ('task', 'listing')),
  payer_id uuid not null references public.profiles(id),
  payee_id uuid references public.profiles(id),
  amount_cents integer not null,        -- what the poster paid
  platform_fee_cents integer not null,  -- what the site keeps
  payout_cents integer not null,        -- what the worker receives
  status text not null default 'pending' check (status in ('pending', 'held', 'released', 'refunded')),
  stripe_checkout_id text unique,
  stripe_payment_intent text,
  stripe_charge_id text,
  stripe_transfer_id text,
  created_at timestamptz not null default now()
);

-- ---------- Messages and reviews ----------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_job_idx on public.messages (job_id, created_at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (job_id, reviewer_id)
);

-- True when the current user posted the job or is the accepted worker
create or replace function public.is_job_participant(p_job uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.jobs j
    left join public.offers o on o.id = j.assigned_offer_id
    where j.id = p_job and (j.poster_id = auth.uid() or o.worker_id = auth.uid())
  );
$$;

-- ---------- Row Level Security ----------
-- Anything not allowed below is blocked. Status changes, payments and reviews
-- are written by the server after it checks permissions in code.
alter table public.profiles enable row level security;
alter table public.payout_accounts enable row level security;
alter table public.jobs enable row level security;
alter table public.offers enable row level security;
alter table public.payments enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;

create policy "profiles are public" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "see own payout account" on public.payout_accounts for select using (user_id = auth.uid());

create policy "see published jobs or your own" on public.jobs for select
  using (status <> 'draft' or poster_id = auth.uid());
create policy "post a job" on public.jobs for insert
  with check (
    poster_id = auth.uid()
    and assigned_offer_id is null
    and ((job_type = 'full_time' and status = 'draft') or (job_type <> 'full_time' and status = 'open'))
  );

create policy "see your offers or offers on your jobs" on public.offers for select
  using (worker_id = auth.uid() or exists (select 1 from public.jobs j where j.id = job_id and j.poster_id = auth.uid()));
create policy "make an offer" on public.offers for insert
  with check (
    worker_id = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'open' and j.poster_id <> auth.uid())
  );

create policy "see your payments" on public.payments for select
  using (payer_id = auth.uid() or payee_id = auth.uid());

create policy "participants read messages" on public.messages for select using (public.is_job_participant(job_id));
create policy "participants send messages" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_job_participant(job_id));

create policy "reviews are public" on public.reviews for select using (true);

-- Reports (dodgy jobs or users). Members can file; only the dashboard reads them.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "file a report" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());
create index reports_created_idx on public.reports (created_at desc);

-- Saved / bookmarked jobs.
create table public.saved_jobs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
alter table public.saved_jobs enable row level security;
create policy "own saved jobs" on public.saved_jobs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- In-app notifications (the bell). Rows are written server-side; members read
-- and mark their own as read.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  body text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
create policy "see own notifications" on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "update own notifications" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create index notifications_user_idx on public.notifications (user_id, read, created_at desc);

-- Public bucket for profile pictures and job photos.
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do update set public = true;
