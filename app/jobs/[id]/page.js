import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { TYPE_LABELS, statusLabel, categoryLabel } from '@/lib/jobs';
import { ratingsFor, isTopRated } from '@/lib/ratings';
import { money, payParts, shortDate } from '@/lib/format';
import { taskBreakdown, LISTING_FEE_CENTS } from '@/lib/fees';
import Stars from '@/components/Stars';
import Avatar from '@/components/Avatar';
import ShareButton from '@/components/ShareButton';
import SaveButton from '@/components/SaveButton';
import JsonLd from '@/components/JsonLd';
import { siteUrl } from '@/lib/site';
import {
  makeOffer,
  acceptOffer,
  withdrawOffer,
  startPayment,
  completeJob,
  cancelJob,
  sendMessage,
  leaveReview,
  payListingFee,
  reportJob,
} from '@/app/jobs/actions';
import SubmitButton from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { supabase } = await getUser();
  const { data: job } = await supabase
    .from('jobs')
    .select('title, description, suburb, remote, job_type, budget_cents, hours')
    .eq('id', params.id)
    .maybeSingle();
  if (!job) return { title: 'Job not found | GigPop' };

  const pay = payParts(job);
  const where = job.remote ? 'Remote' : job.suburb;
  const title = `${job.title} | GigPop`;
  const description = `${pay.amount} ${pay.unit} · ${where}. ${job.description}`.replace(/\s+/g, ' ').slice(0, 200);

  return {
    title,
    description,
    openGraph: { title, description, type: 'article' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function JobPage({ params, searchParams }) {
  const { supabase, user } = await getUser();

  const { data: job } = await supabase
    .from('jobs')
    .select('*, poster:profiles(id, full_name, avatar_url)')
    .eq('id', params.id)
    .maybeSingle();
  if (!job) notFound();

  const isPoster = user?.id === job.poster_id;
  const isTask = job.job_type !== 'full_time';
  const pay = payParts(job);
  const path = `/jobs/${job.id}`;

  let offers = [];
  if (user) {
    const { data } = await supabase
      .from('offers')
      .select('id, amount_cents, message, status, created_at, worker_id, worker:profiles(id, full_name)')
      .eq('job_id', job.id)
      .order('created_at');
    offers = data || [];
  }
  const myOffer = offers.find((o) => o.worker_id === user?.id);
  const accepted = offers.find((o) => o.id === job.assigned_offer_id);
  const isWorker = !!accepted && accepted.worker_id === user?.id;
  const participant = isPoster || isWorker;
  const inProgress = ['assigned', 'paid', 'completed'].includes(job.status);

  let messages = [];
  if (participant && inProgress) {
    const { data } = await supabase
      .from('messages')
      .select('id, body, created_at, sender_id')
      .eq('job_id', job.id)
      .order('created_at');
    messages = data || [];
  }

  const { data: reviews } = await supabase.from('reviews').select('reviewer_id, rating, comment').eq('job_id', job.id);
  const myReview = reviews?.find((r) => r.reviewer_id === user?.id);

  let payoutsReady = false;
  if (user && !isPoster && isTask) {
    const { data } = await supabase.from('payout_accounts').select('payouts_enabled').eq('user_id', user.id).maybeSingle();
    payoutsReady = !!data?.payouts_enabled;
  }

  const otherName = isPoster ? accepted?.worker?.full_name : job.poster?.full_name;

  const posterRating = (await ratingsFor(supabase, [job.poster_id]))[job.poster_id];

  let saved = false;
  if (user && !isPoster) {
    const { data: s } = await supabase
      .from('saved_jobs')
      .select('job_id')
      .eq('user_id', user.id)
      .eq('job_id', job.id)
      .maybeSingle();
    saved = !!s;
  }

  const base = siteUrl();
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'All jobs', item: base },
      { '@type': 'ListItem', position: 2, name: `${categoryLabel(job.category)} jobs`, item: `${base}/category/${job.category}` },
      { '@type': 'ListItem', position: 3, name: job.title, item: `${base}/jobs/${job.id}` },
    ],
  };

  return (
    <div className={`type-${job.job_type}`}>
      <JsonLd data={breadcrumb} />
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      {searchParams.paid && job.status === (isTask ? 'assigned' : 'draft') && (
        <p className="notice">Payment received. We're confirming it with Stripe, so refresh in a few seconds.</p>
      )}
      {searchParams.paid && job.status === 'paid' && (
        <p className="notice">Payment received. It's held safely until you mark the job complete.</p>
      )}
      {searchParams.done && <p className="notice">Done. Payment is on its way to the worker. Leave them a review below.</p>}
      {searchParams.reported && <p className="notice">Thanks — your report has been sent to the GigPop team. We’ll take a look.</p>}

      <div className="job-layout">
        <article>
          <header className="job-head">
            <span className="tags">
              <span className="tag">{TYPE_LABELS[job.job_type]}</span>
              {job.category && <span className="tag tag-cat">{categoryLabel(job.category)}</span>}
            </span>
            <h1>{job.title}</h1>
            <p className="job-meta poster-line">
              <Avatar src={job.poster.avatar_url} name={job.poster.full_name} size={30} />
              <span>
                Posted by <Link href={`/profile/${job.poster.id}`}>{job.poster.full_name || 'a member'}</Link>
                {posterRating?.count > 0 && (
                  <span className="inline-rating">
                    {' '}<Stars rating={posterRating.avg} /> {posterRating.avg.toFixed(1)} ({posterRating.count})
                  </span>
                )}
                {isTopRated(posterRating) && <span className="badge badge-top"> Top rated</span>}
                {', '}
                {job.remote ? 'remote' : job.suburb}
                {job.starts_on ? `, starts ${shortDate(job.starts_on)}` : ''}
              </span>
            </p>
          </header>

          <div className="job-controls">
            <ShareButton url={`${siteUrl()}/jobs/${job.id}`} title={job.title} />
            {user && !isPoster && <SaveButton jobId={job.id} saved={saved} path={`/jobs/${job.id}`} />}
            {isPoster && ['open', 'draft'].includes(job.status) && (
              <Link href={`/jobs/${job.id}/edit`} className="btn btn-quiet btn-small">Edit job</Link>
            )}
          </div>

          {job.photos?.length > 0 && (
            <div className="job-photos">
              {job.photos.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="job-photo">
                  <img src={url} alt={`${job.title} photo ${i + 1}`} loading="lazy" />
                </a>
              ))}
            </div>
          )}

          <p className="description">{job.description}</p>

          {isPoster && (
            <section className="panel">
              <h2>{isTask ? 'Offers' : 'Applications'}</h2>
              {offers.length === 0 && <p className="muted">Nothing yet. You'll see them here as they come in.</p>}
              {offers.map((o) => (
                <div key={o.id} className="offer">
                  <div className="offer-top">
                    <Link href={`/profile/${o.worker.id}`}>{o.worker.full_name || 'Member'}</Link>
                    {o.amount_cents && <span className="offer-amount">{money(o.amount_cents)}</span>}
                  </div>
                  <p>{o.message}</p>
                  {job.status === 'open' && o.status === 'pending' ? (
                    <form action={acceptOffer}>
                      <input type="hidden" name="job_id" value={job.id} />
                      <input type="hidden" name="offer_id" value={o.id} />
                      <SubmitButton className="btn btn-small" pendingText="Accepting…">{isTask ? 'Accept offer' : 'Hire'}</SubmitButton>
                    </form>
                  ) : (
                    <span className="status">{o.status === 'accepted' ? (isTask ? 'Accepted' : 'Hired') : o.status === 'declined' ? 'Not chosen' : ''}</span>
                  )}
                </div>
              ))}
            </section>
          )}

          {participant && inProgress && (
            <section className="panel" id="messages">
              <h2>Messages with {otherName || 'the other person'}</h2>
              <div className="thread">
                {messages.length === 0 && <p className="muted">Sort out the details here, like a time and address.</p>}
                {messages.map((m) => (
                  <div key={m.id} className={`msg ${m.sender_id === user.id ? 'mine' : ''}`}>
                    {m.body}
                    <small>{new Date(m.created_at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}</small>
                  </div>
                ))}
              </div>
              <form action={sendMessage} className="stack">
                <input type="hidden" name="job_id" value={job.id} />
                <label>
                  Your message
                  <textarea name="body" required maxLength={2000} style={{ minHeight: 80 }} />
                </label>
                <SubmitButton className="btn btn-quiet" pendingText="Sending…">Send message</SubmitButton>
              </form>
            </section>
          )}

          {participant && job.status === 'completed' && !myReview && (
            <section className="panel">
              <h2>Review {otherName || 'the other person'}</h2>
              <form action={leaveReview} className="stack">
                <input type="hidden" name="job_id" value={job.id} />
                <label>
                  Rating
                  <select name="rating" defaultValue="5">
                    <option value="5">5, excellent</option>
                    <option value="4">4, good</option>
                    <option value="3">3, okay</option>
                    <option value="2">2, poor</option>
                    <option value="1">1, very poor</option>
                  </select>
                </label>
                <label>
                  Comment
                  <textarea name="comment" maxLength={1000} style={{ minHeight: 80 }} />
                </label>
                <SubmitButton pendingText="Posting…">Post review</SubmitButton>
              </form>
            </section>
          )}

          {reviews?.length > 0 && (
            <section className="panel">
              <h2>Reviews from this job</h2>
              {reviews.map((r) => (
                <div key={r.reviewer_id} className="offer">
                  <Stars rating={r.rating} />
                  {r.comment && <p>{r.comment}</p>}
                </div>
              ))}
            </section>
          )}

          {user && !isPoster && (
            <details className="report">
              <summary>Report this job</summary>
              <form action={reportJob} className="stack">
                <input type="hidden" name="job_id" value={job.id} />
                <label>
                  Reason
                  <select name="reason" defaultValue="">
                    <option value="" disabled>Choose a reason</option>
                    <option>Spam or not a real job</option>
                    <option>Offensive or inappropriate</option>
                    <option>Scam, or asking to pay off GigPop</option>
                    <option>Something else</option>
                  </select>
                </label>
                <label>
                  Details (optional)
                  <textarea name="details" maxLength={2000} style={{ minHeight: 70 }} />
                </label>
                <SubmitButton className="btn btn-quiet" pendingText="Sending…">Send report</SubmitButton>
              </form>
            </details>
          )}
        </article>

        <aside className="job-aside">
          <div className="panel">
            <div className="big-pay">{pay.amount}</div>
            <p className="pay-unit" style={{ textAlign: 'left', marginTop: 6 }}>{pay.unit}</p>
            <p className="status">{statusLabel(job)}</p>

            {/* Visitors */}
            {!user && job.status === 'open' && (
              <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn btn-full">
                Log in to {isTask ? 'make an offer' : 'apply'}
              </Link>
            )}

            {/* Workers */}
            {user && !isPoster && job.status === 'open' && !myOffer && (
              isTask && !payoutsReady ? (
                <>
                  <p>Set up payouts before you make offers, so you can be paid when the job is done.</p>
                  <Link href="/dashboard" className="btn btn-full">Set up payouts</Link>
                </>
              ) : (
                <form action={makeOffer} className="stack">
                  <input type="hidden" name="job_id" value={job.id} />
                  {isTask && (
                    <label>
                      Your price for the whole job (AUD)
                      <input name="amount" inputMode="decimal" required defaultValue={(job.budget_cents / 100).toString()} />
                      <span className="hint">GigPop keeps 10%, so you'll receive 90% of this.</span>
                    </label>
                  )}
                  <label>
                    {isTask ? 'Why are you a good fit?' : 'Tell them about yourself'}
                    <textarea name="message" required minLength={10} maxLength={2000} style={{ minHeight: 100 }} />
                  </label>
                  <SubmitButton className="btn btn-full" pendingText="Sending…">{isTask ? 'Make offer' : 'Apply'}</SubmitButton>
                </form>
              )
            )}
            {myOffer && !isWorker && (
              <>
                <p className="notice">
                  {myOffer.status === 'declined'
                    ? 'Someone else was chosen for this job.'
                    : `You ${isTask ? `offered ${money(myOffer.amount_cents)}` : 'applied'}. You'll hear back here.`}
                </p>
                {myOffer.status === 'pending' && job.status === 'open' && (
                  <form action={withdrawOffer}>
                    <input type="hidden" name="job_id" value={job.id} />
                    <input type="hidden" name="offer_id" value={myOffer.id} />
                    <SubmitButton
                      className="linklike"
                      pendingText="Withdrawing…"
                      confirm={`Withdraw your ${isTask ? 'offer' : 'application'}? You can make a new one later if you change your mind.`}
                    >
                      Withdraw {isTask ? 'offer' : 'application'}
                    </SubmitButton>
                  </form>
                )}
              </>
            )}
            {isWorker && job.status === 'assigned' && isTask && (
              <p className="notice">You got the job. The poster will pay next. Don't start until it says "Paid".</p>
            )}
            {isWorker && job.status === 'paid' && (
              <p className="notice">Paid and held by GigPop. Do the job, and you'll be paid once they mark it complete.</p>
            )}

            {/* Poster */}
            {isPoster && job.status === 'draft' && (
              <form action={payListingFee}>
                <input type="hidden" name="job_id" value={job.id} />
                <p>Pay the {money(LISTING_FEE_CENTS)} listing fee to publish this job.</p>
                <SubmitButton className="btn btn-wattle btn-full" pendingText="Opening payment…">Pay and publish</SubmitButton>
              </form>
            )}
            {isPoster && job.status === 'assigned' && isTask && accepted && (
              <PayBox job={job} offer={accepted} />
            )}
            {isPoster && job.status === 'paid' && (
              <form action={completeJob}>
                <input type="hidden" name="job_id" value={job.id} />
                <p>Happy with the work? This sends the payment to {accepted?.worker?.full_name || 'the worker'}.</p>
                <SubmitButton className="btn btn-full" pendingText="Sending payment…" confirm="Send the payment to the worker now? Only do this once the job is done.">Mark complete and pay</SubmitButton>
              </form>
            )}
            {isPoster && job.status === 'assigned' && !isTask && (
              <form action={completeJob}>
                <input type="hidden" name="job_id" value={job.id} />
                <SubmitButton className="btn btn-full" pendingText="Saving…">Mark role as filled</SubmitButton>
              </form>
            )}
            {isPoster && ['draft', 'open', 'assigned'].includes(job.status) && (
              <form action={cancelJob} style={{ marginTop: 12 }}>
                <input type="hidden" name="job_id" value={job.id} />
                <SubmitButton className="btn btn-danger btn-full" pendingText="Cancelling…" confirm="Cancel this job? People who made offers will be told it’s no longer available.">Cancel job</SubmitButton>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function PayBox({ job, offer }) {
  const b = taskBreakdown(offer.amount_cents);
  return (
    <form action={startPayment}>
      <input type="hidden" name="job_id" value={job.id} />
      <table className="breakdown">
        <tbody>
          <tr><td>Agreed price</td><td>{money(b.offer)}</td></tr>
          <tr><td>Booking fee</td><td>{money(b.bookingFee)}</td></tr>
          <tr><td>You pay</td><td>{money(b.posterPays)}</td></tr>
        </tbody>
      </table>
      <p className="hint">We hold the money until you mark the job complete.</p>
      <SubmitButton className="btn btn-wattle btn-full" pendingText="Opening secure payment…">Pay {money(b.posterPays)}</SubmitButton>
    </form>
  );
}
