'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe } from '@/lib/stripe';
import { siteUrl } from '@/lib/site';
import { JOB_TYPES, CATEGORY_SLUGS } from '@/lib/jobs';
import { taskBreakdown, LISTING_FEE_CENTS } from '@/lib/fees';
import { notifyNewOffer, notifyOfferAccepted, notifyJobCompleted, notifyNewMessage, notifyReport } from '@/lib/email';
import { createNotification } from '@/lib/notifications';
import { uploadImage } from '@/lib/uploads';

const enc = encodeURIComponent;

function fail(path, message) {
  redirect(`${path}?error=${enc(message)}`);
}

function toCents(value) {
  const n = Number(String(value ?? '').replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

async function loadJob(admin, id) {
  const { data } = await admin.from('jobs').select('*').eq('id', id).maybeSingle();
  return data;
}

async function acceptedWorkerId(admin, job) {
  if (!job.assigned_offer_id) return null;
  const { data } = await admin.from('offers').select('worker_id').eq('id', job.assigned_offer_id).maybeSingle();
  return data?.worker_id ?? null;
}

// ---------- Posting ----------

// Used with useFormState on the Post a job form: problems come back as { error }
// so the form keeps everything the person typed.
export async function createJob(prevState, formData) {
  const { supabase, user } = await requireUser('/jobs/new');

  const job_type = String(formData.get('job_type') || '');
  const category = String(formData.get('category') || '');
  const title = String(formData.get('title') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const suburb = String(formData.get('suburb') || '').trim();
  const remote = formData.get('remote') === 'on';
  const starts_on = String(formData.get('starts_on') || '') || null;
  const pay = toCents(formData.get('pay'));

  if (!JOB_TYPES.includes(job_type)) return { error: 'Choose how long the job is.' };
  if (!CATEGORY_SLUGS.includes(category)) return { error: 'Choose a category for the job.' };
  if (title.length < 5 || title.length > 120) return { error: 'Give the job a title between 5 and 120 characters.' };
  if (description.length < 20) return { error: 'Add a bit more detail about the job (at least 20 characters).' };
  if (!suburb && !remote) return { error: 'Add a suburb, or tick "Can be done remotely".' };
  if (!(pay >= 1000)) return { error: 'Pay must be at least $10.' };

  let budget_cents = pay;
  let hours = null;
  if (job_type === 'hourly') {
    const h = Number(formData.get('hours'));
    if (!(h >= 1 && h <= 80)) return { error: 'Add roughly how many hours the job takes, between 1 and 80.' };
    hours = Math.round(h * 2) / 2;
    budget_cents = Math.round(pay * hours);
  }

  let photos = [];
  try {
    for (const f of formData.getAll('photos').slice(0, 3)) {
      const url = await uploadImage(`jobs/${user.id}`, f);
      if (url) photos.push(url);
    }
  } catch (e) {
    return { error: e.message || 'A photo could not be uploaded.' };
  }

  const status = job_type === 'full_time' ? 'draft' : 'open';
  const { data, error } = await supabase
    .from('jobs')
    .insert({ poster_id: user.id, title, description, job_type, category, budget_cents, hours, suburb: suburb || 'Remote', remote, starts_on, status, photos })
    .select('id')
    .single();
  if (error) {
    console.error('createJob failed', error);
    return { error: 'Your job couldn’t be saved. Please check the details and try again.' };
  }

  revalidatePath('/');
  if (job_type === 'full_time') await sendToListingCheckout(data.id, title, user);
  redirect(`/jobs/${data.id}`);
}

async function sendToListingCheckout(jobId, title, user) {
  const admin = createAdminClient();
  const { data: payment, error } = await admin
    .from('payments')
    .insert({ job_id: jobId, kind: 'listing', payer_id: user.id, amount_cents: LISTING_FEE_CENTS, platform_fee_cents: LISTING_FEE_CENTS, payout_cents: 0 })
    .select('id')
    .single();
  if (error) fail(`/jobs/${jobId}`, 'Payment could not be started. Try again.');

  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'aud',
          unit_amount: LISTING_FEE_CENTS,
          product_data: { name: 'Full-time job listing', description: title.slice(0, 200) },
        },
      },
    ],
    metadata: { kind: 'listing', job_id: jobId, payment_id: payment.id },
    success_url: `${siteUrl()}/jobs/${jobId}?paid=1`,
    cancel_url: `${siteUrl()}/jobs/${jobId}`,
  });
  await admin.from('payments').update({ stripe_checkout_id: session.id }).eq('id', payment.id);
  redirect(session.url);
}

export async function payListingFee(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);
  if (!job || job.poster_id !== user.id || job.status !== 'draft') fail(path, 'This job does not need a listing fee.');
  await sendToListingCheckout(job.id, job.title, user);
}

// ---------- Offers ----------

export async function makeOffer(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { supabase, user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);

  if (!job || job.status !== 'open') fail(path, 'This job is no longer taking offers.');
  if (job.poster_id === user.id) fail(path, "You can't make an offer on your own job.");

  const message = String(formData.get('message') || '').trim();
  if (message.length < 10) fail(path, 'Add a short message (at least 10 characters) about why you are a good fit.');

  let amount_cents = null;
  if (job.job_type !== 'full_time') {
    amount_cents = toCents(formData.get('amount'));
    if (!(amount_cents >= 1000)) fail(path, 'Your offer must be at least $10.');
    const { data: payout } = await admin.from('payout_accounts').select('payouts_enabled').eq('user_id', user.id).maybeSingle();
    if (!payout?.payouts_enabled) fail(path, 'Set up payouts on your dashboard first, so you can be paid when the job is done.');
  }

  const { error } = await supabase.from('offers').insert({ job_id: job.id, worker_id: user.id, amount_cents, message });
  if (error) fail(path, error.code === '23505' ? 'You have already made an offer on this job.' : `Your offer could not be sent: ${error.message}`);

  try {
    await notifyNewOffer(admin, { job, amount_cents, message });
    await createNotification(admin, { user_id: job.poster_id, type: 'offer', body: `New ${job.job_type === 'full_time' ? 'application' : 'offer'} on “${job.title}”`, link: `/jobs/${job.id}` });
  } catch (e) {
    console.error('notifyNewOffer failed', e);
  }

  revalidatePath(path);
  redirect(path);
}

export async function acceptOffer(formData) {
  const jobId = String(formData.get('job_id'));
  const offerId = String(formData.get('offer_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);

  if (!job || job.poster_id !== user.id) fail(path, 'Only the person who posted this job can accept offers.');
  if (job.status !== 'open') fail(path, 'Someone is already assigned to this job.');

  const { data: offer } = await admin.from('offers').select('*').eq('id', offerId).eq('job_id', job.id).maybeSingle();
  if (!offer || offer.status !== 'pending') fail(path, 'That offer is no longer available.');

  const { data: updated } = await admin
    .from('jobs')
    .update({ status: 'assigned', assigned_offer_id: offer.id })
    .eq('id', job.id)
    .eq('status', 'open')
    .select('id');
  if (!updated?.length) fail(path, 'This job just changed. Refresh the page and try again.');

  await admin.from('offers').update({ status: 'accepted' }).eq('id', offer.id);
  await admin.from('offers').update({ status: 'declined' }).eq('job_id', job.id).eq('status', 'pending');

  try {
    await notifyOfferAccepted(admin, { job, worker_id: offer.worker_id });
    await createNotification(admin, { user_id: offer.worker_id, type: 'accepted', body: `Your offer on “${job.title}” was accepted`, link: `/jobs/${job.id}` });
  } catch (e) {
    console.error('notifyOfferAccepted failed', e);
  }

  revalidatePath(path);
  redirect(path);
}

export async function withdrawOffer(formData) {
  const jobId = String(formData.get('job_id'));
  const offerId = String(formData.get('offer_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();

  const { data: offer } = await admin
    .from('offers')
    .select('id, worker_id, status, job_id')
    .eq('id', offerId)
    .maybeSingle();
  if (!offer || offer.worker_id !== user.id || offer.job_id !== jobId) fail(path, 'That offer could not be found.');
  if (offer.status !== 'pending') fail(path, 'This offer can no longer be withdrawn.');

  // Deleting (rather than marking) frees the unique (job, worker) slot, so they
  // can make a fresh offer later if they change their mind.
  await admin.from('offers').delete().eq('id', offer.id).eq('status', 'pending');

  revalidatePath(path);
  redirect(path);
}

// ---------- Payment ----------

export async function startPayment(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);

  if (!job || job.poster_id !== user.id) fail(path, 'Only the person who posted this job can pay for it.');
  if (job.job_type === 'full_time' || job.status !== 'assigned') fail(path, 'This job is not ready for payment.');

  const { data: offer } = await admin.from('offers').select('*').eq('id', job.assigned_offer_id).maybeSingle();
  if (!offer?.amount_cents) fail(path, 'No accepted offer was found.');

  const b = taskBreakdown(offer.amount_cents);
  const { data: payment, error } = await admin
    .from('payments')
    .insert({
      job_id: job.id,
      kind: 'task',
      payer_id: user.id,
      payee_id: offer.worker_id,
      amount_cents: b.posterPays,
      platform_fee_cents: b.platformEarns,
      payout_cents: b.workerGets,
    })
    .select('id')
    .single();
  if (error) fail(path, 'Payment could not be started. Try again.');

  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'aud',
          unit_amount: b.posterPays,
          product_data: { name: job.title.slice(0, 120), description: 'Includes the GigPop booking fee. Held until you mark the job complete.' },
        },
      },
    ],
    payment_intent_data: { transfer_group: job.id, metadata: { job_id: job.id, payment_id: payment.id } },
    metadata: { kind: 'task', job_id: job.id, payment_id: payment.id },
    success_url: `${siteUrl()}${path}?paid=1`,
    cancel_url: `${siteUrl()}${path}`,
  });
  await admin.from('payments').update({ stripe_checkout_id: session.id }).eq('id', payment.id);
  redirect(session.url);
}

export async function completeJob(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);

  if (!job || job.poster_id !== user.id) fail(path, 'Only the person who posted this job can mark it complete.');

  if (job.job_type === 'full_time') {
    if (job.status !== 'assigned') fail(path, 'Hire someone before marking this role as filled.');
    await admin.from('jobs').update({ status: 'completed' }).eq('id', job.id);
    revalidatePath(path);
    redirect(path);
  }
if (job.status === 'completed') redirect(path + '?done=1');
  if (job.status !== 'paid') fail(path, 'Pay for the job before releasing payment.');

  const { data: payment } = await admin.from('payments').select('*').eq('job_id', job.id).eq('kind', 'task').eq('status', 'held').maybeSingle();
  if (!payment) fail(path, 'No held payment was found for this job. Contact support.');

  const { data: payout } = await admin.from('payout_accounts').select('*').eq('user_id', payment.payee_id).maybeSingle();
  if (!payout?.stripe_account_id) fail(path, 'The worker has not finished setting up payouts. Ask them to check their dashboard.');

  let transfer;
  try {
    transfer = await getStripe().transfers.create(
      {
        amount: payment.payout_cents,
        currency: 'aud',
        destination: payout.stripe_account_id,
        transfer_group: job.id,
        ...(payment.stripe_charge_id ? { source_transaction: payment.stripe_charge_id } : {}),
      },
      { idempotencyKey: `release-${payment.id}` }
    );
  } catch (e) {
    fail(path, `Payment could not be released: ${e.message}`);
  }

  await admin.from('payments').update({ status: 'released', stripe_transfer_id: transfer.id }).eq('id', payment.id);
  await admin.from('jobs').update({ status: 'completed' }).eq('id', job.id);

  try {
    await notifyJobCompleted(admin, { job, worker_id: payment.payee_id, payout_cents: payment.payout_cents });
    await createNotification(admin, { user_id: payment.payee_id, type: 'completed', body: `You’ve been paid for “${job.title}”`, link: `/jobs/${job.id}` });
  } catch (e) {
    console.error('notifyJobCompleted failed', e);
  }

  revalidatePath(path);
  redirect(`${path}?done=1`);
}

export async function cancelJob(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);

  if (!job || job.poster_id !== user.id) fail(path, 'Only the person who posted this job can cancel it.');
  if (!['draft', 'open', 'assigned'].includes(job.status)) fail(path, 'Paid jobs can only be cancelled by support, so the money can be refunded properly.');

  await admin.from('jobs').update({ status: 'cancelled' }).eq('id', job.id);
  await admin.from('offers').update({ status: 'declined' }).eq('job_id', job.id).in('status', ['pending', 'accepted']);

  revalidatePath(path);
  redirect(path);
}

// ---------- Messages and reviews ----------

export async function sendMessage(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { supabase, user } = await requireUser(path);
  const body = String(formData.get('body') || '').trim();
  if (!body) fail(path, 'Type a message first.');
  if (body.length > 2000) fail(path, 'Keep messages under 2000 characters.');

  const { error } = await supabase.from('messages').insert({ job_id: jobId, sender_id: user.id, body });
  if (error) fail(path, 'Only the poster and the assigned worker can message about this job.');

  try {
    const admin = createAdminClient();
    const job = await loadJob(admin, jobId);
    if (job) {
      const workerId = await acceptedWorkerId(admin, job);
      const recipient_id = user.id === job.poster_id ? workerId : job.poster_id;
      if (recipient_id) {
        await notifyNewMessage(admin, { job, recipient_id, sender_id: user.id, body });
        await createNotification(admin, { user_id: recipient_id, type: 'message', body: `New message about “${job.title}”`, link: `/jobs/${job.id}#messages` });
      }
    }
  } catch (e) {
    console.error('notifyNewMessage failed', e);
  }

  revalidatePath(path);
  redirect(`${path}#messages`);
}

export async function leaveReview(formData) {
  const jobId = String(formData.get('job_id'));
  const path = `/jobs/${jobId}`;
  const { user } = await requireUser(path);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);
  if (!job || job.status !== 'completed') fail(path, 'You can leave a review once the job is complete.');

  const workerId = await acceptedWorkerId(admin, job);
  let reviewee_id = null;
  if (user.id === job.poster_id) reviewee_id = workerId;
  else if (user.id === workerId) reviewee_id = job.poster_id;
  if (!reviewee_id) fail(path, 'Only the poster and the worker can review this job.');

  const rating = Number(formData.get('rating'));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(path, 'Choose a rating from 1 to 5.');
  const comment = String(formData.get('comment') || '').trim().slice(0, 1000);

  const { error } = await admin.from('reviews').insert({ job_id: job.id, reviewer_id: user.id, reviewee_id, rating, comment });
  if (error) fail(path, error.code === '23505' ? 'You have already reviewed this job.' : 'Your review could not be saved.');

  revalidatePath(path);
  redirect(path);
}

// ---------- Reporting ----------

export async function reportJob(formData) {
  const { supabase, user } = await requireUser('/');
  const jobId = String(formData.get('job_id') || '');
  const reason = String(formData.get('reason') || '').trim();
  const details = String(formData.get('details') || '').trim().slice(0, 2000);
  const path = `/jobs/${jobId}`;
  if (!reason) fail(path, 'Choose a reason for the report.');

  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);
  if (!job) fail(path, 'That job could not be found.');

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    job_id: jobId,
    reported_user_id: job.poster_id,
    reason,
    details: details || null,
  });
  if (error) fail(path, 'Your report could not be sent. Please try again.');

  try {
    const { data: profile } = await admin.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
    await notifyReport({ reporter: { name: profile?.full_name, email: user.email }, job, reason, details });
  } catch (e) {
    console.error('notifyReport failed', e);
  }

  redirect(`${path}?reported=1`);
}

// ---------- Managing a job ----------

export async function updateJob(prevState, formData) {
  const jobId = String(formData.get('job_id') || '');
  const { user } = await requireUser(`/jobs/${jobId}/edit`);
  const admin = createAdminClient();
  const job = await loadJob(admin, jobId);
  if (!job || job.poster_id !== user.id) return { error: 'You can only edit your own jobs.' };
  if (!['open', 'draft'].includes(job.status)) return { error: 'This job can no longer be edited.' };

  const job_type = job.job_type; // not editable after posting
  const category = String(formData.get('category') || '');
  const title = String(formData.get('title') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const suburb = String(formData.get('suburb') || '').trim();
  const remote = formData.get('remote') === 'on';
  const starts_on = String(formData.get('starts_on') || '') || null;
  const pay = toCents(formData.get('pay'));

  if (!CATEGORY_SLUGS.includes(category)) return { error: 'Choose a category for the job.' };
  if (title.length < 5 || title.length > 120) return { error: 'Give the job a title between 5 and 120 characters.' };
  if (description.length < 20) return { error: 'Add a bit more detail about the job (at least 20 characters).' };
  if (!suburb && !remote) return { error: 'Add a suburb, or tick "Can be done remotely".' };
  if (!(pay >= 1000)) return { error: 'Pay must be at least $10.' };

  let budget_cents = pay;
  let hours = null;
  if (job_type === 'hourly') {
    const h = Number(formData.get('hours'));
    if (!(h >= 1 && h <= 80)) return { error: 'Add roughly how many hours the job takes, between 1 and 80.' };
    hours = Math.round(h * 2) / 2;
    budget_cents = Math.round(pay * hours);
  }

  let photos = Array.isArray(job.photos) ? [...job.photos] : [];
  try {
    for (const f of formData.getAll('photos')) {
      if (photos.length >= 3) break;
      const url = await uploadImage(`jobs/${user.id}`, f);
      if (url) photos.push(url);
    }
  } catch (e) {
    return { error: e.message || 'A photo could not be uploaded.' };
  }

  const { error } = await admin
    .from('jobs')
    .update({ title, description, category, budget_cents, hours, suburb: suburb || 'Remote', remote, starts_on, photos })
    .eq('id', jobId);
  if (error) {
    console.error('updateJob failed', error);
    return { error: 'Your changes couldn’t be saved. Please try again.' };
  }

  revalidatePath(`/jobs/${jobId}`);
  revalidatePath('/');
  redirect(`/jobs/${jobId}`);
}

// ---------- Saved jobs ----------

export async function toggleSave(formData) {
  const jobId = String(formData.get('job_id') || '');
  const path = String(formData.get('path') || `/jobs/${jobId}`);
  const { supabase, user } = await requireUser(path);

  const { data: existing } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('user_id', user.id)
    .eq('job_id', jobId)
    .maybeSingle();

  if (existing) {
    await supabase.from('saved_jobs').delete().eq('user_id', user.id).eq('job_id', jobId);
  } else {
    await supabase.from('saved_jobs').insert({ user_id: user.id, job_id: jobId });
  }

  revalidatePath(path);
  revalidatePath('/saved');
  redirect(path);
}
