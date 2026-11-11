// Sends the emails that keep people in the loop: a new offer, an accepted
// offer, a payment, a finished job, a new message.
//
// Email goes out through Resend's HTTP API (https://resend.com) so there is no
// extra package to install. Set RESEND_API_KEY to turn it on. Without a key the
// site still works — the emails are just skipped and logged, which is handy in
// local development.

import { createAdminClient } from '@/lib/supabase/admin';
import { siteUrl } from '@/lib/site';
import { money } from '@/lib/format';

const FROM = process.env.EMAIL_FROM || 'GigPop <noreply@getgigpop.com>';

// Low-level send. Never throws: a problem with email must not break the thing
// the person was actually trying to do (make an offer, pay, and so on).
async function sendEmail({ to, subject, html, text }) {
  if (!to) return;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email] skipped (no RESEND_API_KEY): "${subject}" -> ${to}`);
    return;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to, subject, html, text }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`[email] send failed (${res.status}) for "${subject}":`, detail.slice(0, 300));
    }
  } catch (e) {
    console.error(`[email] send error for "${subject}":`, e.message);
  }
}

// Look up who to email. The address lives with the login (auth), the name lives
// on the public profile.
async function contactFor(admin, userId) {
  if (!userId) return null;
  const { data } = await admin.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (!email) return null;
  const { data: profile } = await admin.from('profiles').select('full_name').eq('id', userId).maybeSingle();
  const name = (profile?.full_name || '').trim() || 'there';
  return { email, name };
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function snippet(s, max = 180) {
  const t = String(s ?? '').trim();
  return t.length > max ? t.slice(0, max).trimEnd() + '…' : t;
}

// One consistent look for every email. Plain, readable, works in any mail app.
function layout({ name, intro, detail, buttonLabel, url }) {
  const lines = [intro, detail].filter(Boolean);
  const bodyHtml = lines.map((l) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#1a1a1a;">${l}</p>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;padding:24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
    <tr><td style="padding:24px 28px;border-bottom:1px solid #f0f0f0;">
      <span style="font-size:20px;font-weight:700;color:#111;">GigPop</span>
    </td></tr>
    <tr><td style="padding:28px;">
      <p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#1a1a1a;">Hi ${esc(name)},</p>
      ${bodyHtml}
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;"><tr><td style="border-radius:8px;background:#111;">
        <a href="${url}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#fff;text-decoration:none;">${esc(buttonLabel)}</a>
      </td></tr></table>
    </td></tr>
    <tr><td style="padding:18px 28px;border-top:1px solid #f0f0f0;">
      <p style="margin:0;font-size:12px;line-height:1.5;color:#8a8a8a;">You're getting this because you have activity on GigPop. The link above takes you straight to it.</p>
    </td></tr>
  </table></body></html>`;
  const text = `Hi ${name},\n\n${lines.map((l) => l.replace(/<[^>]+>/g, '')).join('\n\n')}\n\n${buttonLabel}: ${url}\n\n— GigPop`;
  return { html, text };
}

function jobUrl(jobId, hash = '') {
  return `${siteUrl()}/jobs/${jobId}${hash}`;
}

function isFullTime(job) {
  return job.job_type === 'full_time';
}

// ---------- The five notifications ----------

// A worker made an offer (or applied) — tell the poster.
export async function notifyNewOffer(admin, { job, amount_cents, message }) {
  const to = await contactFor(admin, job.poster_id);
  if (!to) return;
  const applied = isFullTime(job);
  const amount = amount_cents ? ` for ${money(amount_cents)}` : '';
  const { html, text } = layout({
    name: to.name,
    intro: applied
      ? `Someone just applied for your role <strong>${esc(job.title)}</strong>.`
      : `Someone just made an offer${amount ? `<strong>${esc(amount)}</strong>` : ''} on your job <strong>${esc(job.title)}</strong>.`,
    detail: message ? `They wrote: “${esc(snippet(message))}”` : '',
    buttonLabel: applied ? 'View the application' : 'View the offer',
    url: jobUrl(job.id),
  });
  await sendEmail({ to: to.email, subject: applied ? `New application for “${snippet(job.title, 60)}”` : `New offer on “${snippet(job.title, 60)}”`, html, text });
}

// The poster accepted an offer — tell the worker they got it.
export async function notifyOfferAccepted(admin, { job, worker_id }) {
  const to = await contactFor(admin, worker_id);
  if (!to) return;
  const full = isFullTime(job);
  const { html, text } = layout({
    name: to.name,
    intro: full
      ? `Good news — you've been hired for <strong>${esc(job.title)}</strong>.`
      : `Good news — your offer on <strong>${esc(job.title)}</strong> was accepted.`,
    detail: full
      ? 'The poster may message you on the job page to sort out the details.'
      : 'Next, the poster pays and the money is held safely. Once they mark the job complete, your share goes to your bank.',
    buttonLabel: 'View the job',
    url: jobUrl(job.id),
  });
  await sendEmail({ to: to.email, subject: full ? `You've been hired: “${snippet(job.title, 60)}”` : `You got the job: “${snippet(job.title, 60)}”`, html, text });
}

// The poster paid and the money is held — tell the worker they can start.
export async function notifyJobPaid(admin, { job, worker_id }) {
  const to = await contactFor(admin, worker_id);
  if (!to) return;
  const { html, text } = layout({
    name: to.name,
    intro: `The poster has paid for <strong>${esc(job.title)}</strong>, so you're good to start.`,
    detail: 'The money is held safely and will be released to your bank once they mark the job complete.',
    buttonLabel: 'View the job',
    url: jobUrl(job.id),
  });
  await sendEmail({ to: to.email, subject: `Payment received for “${snippet(job.title, 60)}” — you can start`, html, text });
}

// The job is finished and the payout released — tell the worker they've been paid.
export async function notifyJobCompleted(admin, { job, worker_id, payout_cents }) {
  const to = await contactFor(admin, worker_id);
  if (!to) return;
  const amount = payout_cents ? ` ${money(payout_cents)}` : '';
  const { html, text } = layout({
    name: to.name,
    intro: `<strong>${esc(job.title)}</strong> is marked complete and${amount ? ` <strong>${esc(amount.trim())}</strong>` : ' your payment'} is on its way to your bank.`,
    detail: 'Bank transfers usually land within a couple of business days. If you haven\'t already, leave the poster a review.',
    buttonLabel: 'Leave a review',
    url: jobUrl(job.id),
  });
  await sendEmail({ to: to.email, subject: `You've been paid for “${snippet(job.title, 60)}”`, html, text });
}

// A new message on a job — tell whoever didn't send it.
export async function notifyNewMessage(admin, { job, recipient_id, sender_id, body }) {
  const to = await contactFor(admin, recipient_id);
  if (!to) return;
  const from = await contactFor(admin, sender_id);
  const senderName = from?.name && from.name !== 'there' ? from.name : 'The other person';
  const { html, text } = layout({
    name: to.name,
    intro: `${esc(senderName)} sent you a message about <strong>${esc(job.title)}</strong>.`,
    detail: `“${esc(snippet(body))}”`,
    buttonLabel: 'Read and reply',
    url: jobUrl(job.id, '#messages'),
  });
  await sendEmail({ to: to.email, subject: `New message about “${snippet(job.title, 60)}”`, html, text });
}

// A member reported a job or user — email the site admin.
export async function notifyReport({ reporter, job, reason, details }) {
  const to = process.env.ADMIN_EMAIL || process.env.REPORTS_EMAIL;
  if (!to) {
    console.log('[email] report filed but no ADMIN_EMAIL set:', reason);
    return;
  }
  const lines = [
    `Reason: ${esc(reason)}`,
    job ? `Job: ${esc(job.title)} (${siteUrl()}/jobs/${job.id})` : null,
    reporter ? `Reported by: ${esc(reporter.name || 'a member')} (${esc(reporter.email || '')})` : null,
    details ? `Details: ${esc(details)}` : null,
  ].filter(Boolean);
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;">
    <p style="font-weight:700;">New report on GigPop</p>
    ${lines.map((l) => `<p style="margin:0 0 8px;">${l}</p>`).join('')}
  </div>`;
  const text = `New report on GigPop\n\n${lines.map((l) => l.replace(/<[^>]+>/g, '')).join('\n')}`;
  await sendEmail({ to, subject: `Report: ${snippet(reason, 60)}`, html, text });
}

export { contactFor };
