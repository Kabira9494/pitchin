import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe } from '@/lib/stripe';
import { statusLabel } from '@/lib/jobs';
import { money } from '@/lib/format';
import { updateProfile } from './actions';
import SubmitButton from '@/components/SubmitButton';
import Avatar from '@/components/Avatar';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard | GigPop' };

async function refreshPayoutStatus(userId, payout) {
  if (!payout?.stripe_account_id || payout.payouts_enabled) return payout;
  try {
    const account = await getStripe().accounts.retrieve(payout.stripe_account_id);
    const enabled = account.capabilities?.transfers === 'active';
    if (enabled) {
      await createAdminClient()
        .from('payout_accounts')
        .update({ payouts_enabled: true, updated_at: new Date().toISOString() })
        .eq('user_id', userId);
      return { ...payout, payouts_enabled: true };
    }
  } catch (e) {
    console.error('Stripe account check failed', e.message);
  }
  return payout;
}

export default async function Dashboard({ searchParams }) {
  const { supabase, user } = await requireUser('/dashboard');

  const [{ data: profile }, { data: payoutRow }, { data: myJobs }, { data: myOffers }, { data: earnings }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('payout_accounts').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('jobs').select('id, title, status, job_type').eq('poster_id', user.id).order('created_at', { ascending: false }),
    supabase
      .from('offers')
      .select('id, status, amount_cents, job:jobs!offers_job_id_fkey(id, title, status, job_type)')
      .eq('worker_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('payments').select('payout_cents').eq('payee_id', user.id).eq('status', 'released'),
  ]);

  const payout = await refreshPayoutStatus(user.id, payoutRow);
  const earned = (earnings || []).reduce((sum, p) => sum + p.payout_cents, 0);

  return (
    <>
      <h1>Hi {profile?.full_name?.split(' ')[0] || 'there'}</h1>
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      {searchParams.saved && <p className="notice">Profile saved.</p>}
      {searchParams.pw && <p className="notice">Your password has been updated.</p>}

      <div className="dash-grid">
        <section className="panel">
          <h2>Getting paid</h2>
          {payout?.payouts_enabled ? (
            <>
              <p className="muted">Earned so far</p>
              <div className="earned">{money(earned) || '$0'}</div>
              <p>Payouts are set up. Money goes to your bank account through Stripe.</p>
              <a href="/api/stripe/login" className="btn btn-quiet">See payouts on Stripe</a>
            </>
          ) : (
            <>
              <p>
                To take paid jobs, connect a bank account. Stripe checks your identity and handles the transfers. It takes about five minutes.
              </p>
              <a href="/api/stripe/connect" className="btn">
                {payout?.stripe_account_id ? 'Finish setting up payouts' : 'Set up payouts'}
              </a>
            </>
          )}
        </section>

        <section className="panel">
          <h2>Your profile</h2>
          {(!profile?.bio?.trim() || !profile?.suburb?.trim()) && (
            <p className="nudge">Add your suburb and a short bio — people are more likely to pick someone whose profile feels complete.</p>
          )}
          <form action={updateProfile} className="stack">
            <div className="avatar-field">
              <Avatar src={profile?.avatar_url} name={profile?.full_name} size={64} />
              <label>
                Profile photo
                <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" />
                <span className="hint">JPG, PNG or WebP, under 5 MB.</span>
              </label>
            </div>
            <label>
              Name
              <input name="full_name" defaultValue={profile?.full_name} required />
            </label>
            <label>
              Suburb
              <input name="suburb" defaultValue={profile?.suburb} />
            </label>
            <label>
              About you
              <textarea name="bio" defaultValue={profile?.bio} maxLength={1000} style={{ minHeight: 90 }} placeholder="Skills, experience, what you're good at" />
            </label>
            <SubmitButton className="btn btn-quiet" pendingText="Saving…">Save profile</SubmitButton>
          </form>
          <p><Link href={`/profile/${user.id}`}>See your public profile</Link></p>
        </section>

        <section className="panel">
          <h2>Jobs you posted</h2>
          {myJobs?.length ? (
            <ul className="simple-list">
              {myJobs.map((j) => (
                <li key={j.id}>
                  <Link href={`/jobs/${j.id}`}>{j.title}</Link>
                  <span className="status">{statusLabel(j)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              Nothing yet. <Link href="/jobs/new">Post a job</Link>
            </p>
          )}
        </section>

        <section className="panel">
          <h2>Your offers and applications</h2>
          {myOffers?.length ? (
            <ul className="simple-list">
              {myOffers.filter((o) => o.job).map((o) => (
                <li key={o.id}>
                  <Link href={`/jobs/${o.job.id}`}>{o.job.title}</Link>
                  <span className="status">
                    {o.status === 'accepted' ? statusLabel(o.job) : o.status === 'declined' ? 'Not chosen' : 'Waiting'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              Nothing yet. <Link href="/">Find work</Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
