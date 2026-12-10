-- Seed a handful of realistic local jobs so the site looks active.
-- They are posted under YOUR OWN account, and start next week.
--
-- STEP 1: put the email you log in with on the line marked below.
-- STEP 2: run the whole thing in Supabase > SQL Editor.
-- It prints the rows it inserted. If "poster" comes back empty, the email
-- didn't match an account — check it and run again.

with poster as (
  select p.id
  from public.profiles p
  join auth.users u on u.id = p.id
  where u.email = 'YOUR_EMAIL_HERE'   -- <<< put your login email here
  limit 1
),
d as (select (now() at time zone 'Australia/Darwin')::date as today)
insert into public.jobs
  (poster_id, title, description, job_type, category, budget_cents, hours, suburb, remote, starts_on, status)
select (select id from poster), v.title, v.description, v.job_type, v.category,
       v.budget_cents, v.hours, v.suburb, false, (select today from d) + v.days, 'open'
from (values
  ('End of lease clean — 2 bedroom unit in Nightcliff',
   'Moving out and need a thorough end-of-lease clean on a 2-bedroom unit. Kitchen, bathroom, inside windows, floors and skirting boards. The bond depends on it, so attention to detail matters. Please bring your own gear.',
   'one_day', 'cleaning', 28000, null::numeric, 'Nightcliff', 7),
  ('Help moving a 2-bedroom apartment to Palmerston',
   'Need a hand loading and unloading a hire truck for a move from Stuart Park to Palmerston. Mostly boxes, plus a couch, a bed and a fridge. Around 3 to 4 hours, two strong people would be ideal. I will drive the truck.',
   'one_day', 'moving', 24000, null::numeric, 'Palmerston', 8),
  ('Lawn mowing and weeding, front and back — Parap',
   'After someone to mow the front and back lawns, whipper-snip the edges and pull the weeds from the garden beds. Decent sized yard. Looking for someone reliable who could do it regularly if it works out well.',
   'hourly', 'gardening', 10500, 3, 'Parap', 6),
  ('Flat-pack wardrobe and bed assembly — Casuarina',
   'Just moved in and have a flat-pack 3-door wardrobe, a queen bed frame and a chest of drawers that all need putting together. Everything is IKEA-style with the instructions included. Should be a couple of hours for someone handy with tools.',
   'one_day', 'assembly', 12000, null::numeric, 'Casuarina', 9),
  ('Pick up and deliver a fridge — Darwin City to Palmerston',
   'Bought a second-hand fridge and need it picked up from Darwin City and dropped at my place in Palmerston. You will need a ute or a van and one other person to help lift it. Same-day would be great if you can.',
   'one_day', 'delivery', 9000, null::numeric, 'Palmerston', 7),
  ('Mount two TVs and hang shelves — Stuart Park',
   'Need two wall-mounted TVs (the brackets are already bought) plus three floating shelves hung in the lounge room. A mix of brick and plaster walls. Please bring your own drill and level. Should take a couple of hours.',
   'hourly', 'handyperson', 11000, 2, 'Stuart Park', 10)
) as v(title, description, job_type, category, budget_cents, hours, suburb, days)
returning id, title, suburb, starts_on;
