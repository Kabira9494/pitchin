import Link from 'next/link';
import { LISTING_FEE_CENTS } from '@/lib/fees';
import { money } from '@/lib/format';

export const metadata = {
  title: 'How GigPop works',
  description: 'Post a job and get offers, or find local work and get paid. Payments are held safely until the job is done.',
};

const POST_STEPS = [
  ['Post your job', 'Say what you need done, where, and what you’ll pay. It only takes a minute.'],
  ['Get offers', 'People near you send offers with their price. Check their ratings and reviews, then pick the one you like.'],
  ['Pay — held safely', 'You pay when you accept, but GigPop holds the money. The worker doesn’t get it until you say the job’s done.'],
  ['Mark it complete', 'Happy with the work? Release the payment and leave a review. That’s it.'],
];

const WORK_STEPS = [
  ['Find work nearby', 'Browse local jobs by category, suburb or how long they take. No fees to look or to offer.'],
  ['Make an offer', 'Send your price and a quick note about why you’re a good fit. Set up your bank payout once and you’re ready.'],
  ['Do the job', 'Once you’re accepted and the payment is held, you’re good to go. Sort out the details in the in-app messages.'],
  ['Get paid', 'When the poster marks it complete, your share lands in your bank account through Stripe.'],
];

function Steps({ steps }) {
  return (
    <ol className="steps">
      {steps.map(([title, body], i) => (
        <li key={i}>
          <span className="step-num">{i + 1}</span>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function HowItWorks() {
  return (
    <div className="prose-page">
      <header className="hiw-hero">
        <h1>How GigPop works</h1>
        <p>GigPop connects people who need a hand with people nearby who’ll do the job. Payments are held safely until the work is done, so both sides are covered.</p>
      </header>

      <section>
        <h2>If you need a job done</h2>
        <Steps steps={POST_STEPS} />
        <Link href="/jobs/new" className="btn">Post a job</Link>
      </section>

      <section>
        <h2>If you want to earn</h2>
        <Steps steps={WORK_STEPS} />
        <Link href="/" className="btn btn-quiet">Find work</Link>
      </section>

      <section className="panel hiw-trust">
        <h2>Why it’s safe</h2>
        <ul className="ticks">
          <li><strong>Money is held, not handed over.</strong> When a poster pays, GigPop holds the funds through Stripe and only releases them once the job is marked complete.</li>
          <li><strong>Real reviews.</strong> After every job, both sides review each other, so you can see who you’re dealing with.</li>
          <li><strong>Secure payments.</strong> Card and bank details are handled by Stripe — GigPop never sees or stores them.</li>
        </ul>
      </section>

      <section className="panel hiw-fees">
        <h2>What it costs</h2>
        <p>Browsing and making offers is free. GigPop only makes money when a job happens:</p>
        <ul className="ticks">
          <li>A small booking fee is added when a poster pays for a task.</li>
          <li>Workers receive 90% of the agreed price (GigPop keeps 10%).</li>
          <li>Posting a full-time role has a one-off {money(LISTING_FEE_CENTS)} listing fee.</li>
        </ul>
        <p className="muted">All fees are shown clearly before you pay or accept anything.</p>
      </section>
    </div>
  );
}
