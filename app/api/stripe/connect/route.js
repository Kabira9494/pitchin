import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe } from '@/lib/stripe';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

// Sends the worker to Stripe to connect their bank account
export async function GET() {
  const { user } = await getUser();
  if (!user) return NextResponse.redirect(`${siteUrl()}/login?next=/dashboard`, 303);

  const admin = createAdminClient();
  const stripe = getStripe();

  const { data: existing } = await admin.from('payout_accounts').select('*').eq('user_id', user.id).maybeSingle();
  let accountId = existing?.stripe_account_id;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'AU',
      email: user.email,
      business_type: 'individual',
      capabilities: { transfers: { requested: true } },
      metadata: { user_id: user.id },
    });
    accountId = account.id;
    await admin.from('payout_accounts').upsert({ user_id: user.id, stripe_account_id: accountId, payouts_enabled: false });
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${siteUrl()}/api/stripe/connect`,
    return_url: `${siteUrl()}/dashboard`,
  });
  return NextResponse.redirect(link.url, 303);
}
