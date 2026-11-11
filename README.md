# GigPop

A local jobs marketplace. People post jobs (a few hours, one day, short term or full time), others make offers or apply, and the site takes a small fee on every paid job.
## How the site earns money

All the numbers live in `lib/fees.js`.

| Fee | Who pays | Default |
| --- | --- | --- |
| Booking fee | Person posting, added on top | 5% |
| Service fee | Worker, taken from their payout | 10% |
| Listing fee | Business posting a full-time job | $49 |

Example: a $100 job. The poster pays $105. The worker gets $90. You keep $15, minus Stripe's card fee (about 1.7% + 30c for Australian cards).

## How a job works

1. Someone posts a job (free for short jobs; full-time jobs pay the listing fee first).
2. Workers make offers. They must connect a bank account through Stripe before they can.
3. The poster accepts one offer and pays. Stripe holds the money in your platform account.
4. The worker does the job. They can message each other on the job page.
5. The poster clicks "Mark complete and pay". The worker's share goes to their bank.
6. Both leave reviews.

Full-time jobs skip steps 3 and 5. The poster hires someone, then marks the role as filled.

## What you need

- Node.js 18.17 or newer
- A free Supabase account (database and logins)
- A Stripe account (payments). Test mode is free.
- A Vercel account to put it online (free tier is fine)

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Supabase

1. Create a project at supabase.com. Choose the Sydney region.
2. Open SQL Editor, paste everything in `supabase/schema.sql`, and click Run.
   - **Already have a database from before categories?** Also run `supabase/add-categories.sql` once. Without it, posting a job will fail because the `category` column is missing.
   - **Adding the reporting feature to an existing database?** Run `supabase/add-reports.sql` once so people can report dodgy jobs. Set `ADMIN_EMAIL` to get an email when they do.
   - **Adding photos to an existing database?** Run `supabase/add-photos.sql` once. It adds the photo columns and a public `uploads` storage bucket for profile pictures and job photos.
3. Go to Project Settings > API. Copy the Project URL, the `anon` key and the `service_role` key into `.env.local`.
4. Go to Authentication > URL Configuration.
   - Site URL: `http://localhost:3000` (change to your real address later)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and later `https://yourdomain.com/auth/callback`

### 3. Stripe

1. Sign up at stripe.com and stay in **test mode** for now.
2. Developers > API keys: copy the secret key (`sk_test_...`) into `.env.local`.
3. Go to Connect and finish the platform setup. Choose "Marketplace" and Express accounts.
4. For local testing, install the Stripe CLI and run:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

   Copy the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET`. Keep that window open while you test.

### 4. Email (Resend)

This sends the alerts: a new offer, an accepted offer, a payment, a finished job, a new message. It's optional — leave `RESEND_API_KEY` blank and the site runs fine, it just doesn't send email.

1. Sign up at resend.com and create an API key. Put it in `RESEND_API_KEY`.
2. To send from `noreply@getgigpop.com`, add getgigpop.com under Domains in Resend and add the DNS records it gives you at Namecheap. Once it shows "Verified", keep `EMAIL_FROM=GigPop <noreply@getgigpop.com>`.
3. To try it before the domain is verified, set `EMAIL_FROM=GigPop <onboarding@resend.dev>` — Resend's sandbox only delivers to the email you signed up with, which is enough for testing.

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000.

## Testing the whole flow

You need two accounts, so use a normal browser window and a private window.

1. Account A: post a "One day" job for $100.
2. Account B: go to Dashboard > Set up payouts. In test mode, Stripe lets you use fake details. Use `000-000` for the BSB and `000123456` for the account number, and the test phone code `000 000`.
3. Account B: open the job and make an offer.
4. Account A: accept the offer, then click Pay. Use card `4242 4242 4242 4242`, any future date, any CVC.
5. Refresh. The job should say "Paid and in progress".
6. Account A: click "Mark complete and pay". In Stripe > Connect > Accounts you'll see the $90 transfer to account B.

Note: in test mode, a brand-new card payment can take time to become available. The code links each payout to its original charge, so the transfer should work anyway. If it fails, use test card `4000 0000 0000 0077`, which makes funds available straight away.

## Going live

1. Push the code to GitHub and import it into Vercel.
2. Add every value from `.env.local` to Vercel's Environment Variables, with `NEXT_PUBLIC_SITE_URL` set to your real address.
3. In Stripe, add a webhook endpoint: `https://yourdomain.com/api/stripe/webhook`, event `checkout.session.completed`. Put its signing secret into Vercel.
4. Update the Supabase Site URL and Redirect URLs to your real address.
5. Switch Stripe to live mode and swap in live keys only when the legal items below are done.

## Before you take real money (Australia)

These aren't code, but you need them:

- An ABN, and GST registration once your income from fees passes $75,000 a year
- Terms of service and a privacy policy (Privacy Act 1988). Get a lawyer to check them.
- A process for disputes and refunds. Right now refunds are done by hand in the Stripe dashboard. After refunding, set the job's status to `cancelled` and the payment's to `refunded` in Supabase.
- Think about insurance (public liability) for jobs booked through the site
- Full-time job ads must follow Fair Work and anti-discrimination rules, so moderate them

## Where things are

```
app/page.js                  Job list and search
app/jobs/new/                Post a job
app/jobs/[id]/page.js        Job page: offers, payment, messages, reviews
app/jobs/actions.js          All job logic (offers, accept, pay, release, cancel)
app/dashboard/               Payout setup, profile, your jobs and offers
app/profile/[id]/            Public profile with reviews
app/api/stripe/connect       Sends workers to Stripe to add their bank
app/api/stripe/webhook       Stripe tells the site when a payment succeeds
lib/fees.js                  Your fees
lib/email.js                 The alert emails (offers, payments, messages)
supabase/schema.sql          Database tables and security rules
```

## How it stays secure

- Every table has Row Level Security. People can only read their own offers, payments and messages.
- Browsers can never mark a job as paid. Only the Stripe webhook can, after Stripe signs the request.
- Status changes run on the server, which checks who you are first.
- The `service_role` key is only used in server code. Never expose it.

## Good next steps

- Photos on jobs (Supabase Storage)
- An admin page for disputes and refunds
- Live chat updates (Supabase Realtime)
- A phone app later, with React Native or Expo using the same database
