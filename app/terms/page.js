import Link from 'next/link';

export const metadata = {
  title: 'Terms of Service | GigPop',
  description: 'The terms you agree to when you use GigPop.',
};

const UPDATED = '9 November 2026';
const CONTACT = 'support@getgigpop.com';

export default function TermsPage() {
  return (
    <article className="legal" style={{ maxWidth: 760 }}>
      <h1>Terms of Service</h1>
      <p className="muted">Last updated: {UPDATED}</p>

      <p>
        These terms are an agreement between you and GigPop. By creating an account, posting a job, making an offer or
        otherwise using the site, you agree to them. If you do not agree, please don&apos;t use GigPop.
      </p>

      <h2>1. What GigPop is</h2>
      <p>
        GigPop is a platform that connects people who need a job done (&quot;posters&quot;) with people willing to do it
        (&quot;workers&quot;). We provide the place where you find each other, agree on work and handle payment. We are
        not your employer, we are not a party to the agreement you make with another user, and we do not supervise,
        direct or carry out the work itself. The agreement for any job is between the poster and the worker.
      </p>

      <h2>2. Who can use GigPop</h2>
      <p>
        You must be at least 18 years old and legally allowed to work in Australia to use GigPop. By using the site you
        confirm that you are. You are responsible for keeping your login details safe and for everything that happens on
        your account.
      </p>

      <h2>3. Posting jobs and making offers</h2>
      <p>
        If you post a job, you agree to describe it honestly, set a fair price and have the right to offer the work. If
        you make an offer, you agree that you can actually do the job, have any licences or qualifications it needs, and
        will carry it out with reasonable care and skill. When a poster accepts an offer, a binding agreement forms
        between the two of you on the terms shown on the job.
      </p>

      <h2>4. Payments and fees</h2>
      <p>
        Payments are processed by Stripe. When a poster accepts an offer and pays, the money is held and only released to
        the worker once the poster marks the job complete. GigPop charges fees for this service, which are shown clearly
        before you pay or accept. Fees are generally non-refundable once a job is complete. You are responsible for your
        own taxes, including any GST or income tax that applies to money you earn through GigPop.
      </p>

      <h2>5. Cancellations and refunds</h2>
      <p>
        If a job is cancelled before work starts, the held payment can be refunded to the poster. Once work has started
        or finished, refunds are a matter to be worked out between the poster and the worker in good faith. GigPop may,
        but is not obliged to, help resolve a dispute, and any decision we make about releasing or refunding a held
        payment is final.
      </p>

      <h2>6. Your conduct</h2>
      <p>You agree not to use GigPop to:</p>
      <ul>
        <li>post work that is illegal, unsafe, or that you don&apos;t have the right to offer;</li>
        <li>arrange payment off-platform to avoid fees, which also removes the protection of held payments;</li>
        <li>harass, threaten, discriminate against or mislead other users;</li>
        <li>post false reviews, or anything false, offensive or infringing;</li>
        <li>break any law, or anyone else&apos;s rights, in the course of a job.</li>
      </ul>

      <h2>7. Reviews</h2>
      <p>
        After a job, posters and workers can review each other. Reviews must be honest and based on real experience. We
        may remove reviews that break these terms, but we don&apos;t routinely check them and we&apos;re not responsible
        for what users write.
      </p>

      <h2>8. Disputes between users</h2>
      <p>
        Any disagreement about a job — its quality, payment, or anything else — is between the poster and the worker to
        resolve. GigPop is not responsible for the acts or omissions of any user, the quality or safety of any work, or
        whether anyone shows up or pays. You use GigPop, and deal with other users, at your own risk.
      </p>

      <h2>9. Our liability</h2>
      <p>
        GigPop is provided on an &quot;as is&quot; basis. To the extent the law allows, we are not liable for any loss,
        injury, or damage arising from your use of the site, from any job, or from your dealings with another user.
        Nothing in these terms excludes rights you have under the Australian Consumer Law that cannot be excluded. Where
        we are permitted to limit our liability, it is limited to resupplying the service or paying the cost of doing so.
      </p>

      <h2>10. Suspending or closing accounts</h2>
      <p>
        We can suspend or close an account that breaks these terms or that we reasonably believe is being used to harm
        other users or GigPop. You can close your account at any time, though some information may be kept as described
        in our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>11. Changes to these terms</h2>
      <p>
        We may update these terms from time to time. If we make a significant change we&apos;ll take reasonable steps to
        let you know. Continuing to use GigPop after a change means you accept the updated terms.
      </p>

      <h2>12. Governing law</h2>
      <p>
        These terms are governed by the laws of the Northern Territory, Australia, and you agree to the courts there
        having jurisdiction.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms? Email us at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </article>
  );
}
