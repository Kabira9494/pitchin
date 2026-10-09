import { getStripe } from '@/lib/stripe';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Stripe calls this after a payment goes through. This is the only place that
// marks jobs as paid, so nobody can fake a payment from the browser.
export async function POST(request) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return new Response(`Webhook signature check failed: ${e.message}`, { status: 400 });
  }

  try {
    if (event.type === 'checkout.session.completed') await handleCheckout(event.data.object);
  } catch (e) {
    console.error('Webhook handler failed', e);
    return new Response('Handler failed', { status: 500 }); // Stripe will retry
  }
  return Response.json({ received: true });
}

async function handleCheckout(session) {
  if (session.payment_status !== 'paid') return;
  const { kind, job_id, payment_id } = session.metadata || {};
  if (!payment_id || !job_id) return;

  const admin = createAdminClient();

  let chargeId = null;
  if (session.payment_intent) {
    const pi = await getStripe().paymentIntents.retrieve(session.payment_intent);
    chargeId = typeof pi.latest_charge === 'string' ? pi.latest_charge : pi.latest_charge?.id ?? null;
  }
  const stripeFields = { stripe_payment_intent: session.payment_intent, stripe_charge_id: chargeId };

  if (kind === 'task') {
    await admin.from('payments').update({ status: 'held', ...stripeFields }).eq('id', payment_id).eq('status', 'pending');
    await admin.from('jobs').update({ status: 'paid' }).eq('id', job_id).eq('status', 'assigned');
  } else if (kind === 'listing') {
    await admin.from('payments').update({ status: 'released', ...stripeFields }).eq('id', payment_id).eq('status', 'pending');
    await admin.from('jobs').update({ status: 'open' }).eq('id', job_id).eq('status', 'draft');
  }
}
