import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { getStripe } from '@/lib/stripe';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

// Opens the worker's Stripe Express dashboard (payout history, bank details)
export async function GET() {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.redirect(`${siteUrl()}/login?next=/dashboard`, 303);

  const { data: payout } = await supabase.from('payout_accounts').select('stripe_account_id').eq('user_id', user.id).maybeSingle();
  if (!payout?.stripe_account_id) return NextResponse.redirect(`${siteUrl()}/dashboard`, 303);

  const link = await getStripe().accounts.createLoginLink(payout.stripe_account_id);
  return NextResponse.redirect(link.url, 303);
}
