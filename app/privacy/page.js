import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy | GigPop',
  description: 'How GigPop collects, uses and protects your personal information.',
};

const UPDATED = '9 November 2026';
const CONTACT = 'support@getgigpop.com';

export default function PrivacyPage() {
  return (
    <article className="legal" style={{ maxWidth: 760 }}>
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated: {UPDATED}</p>

      <p>
        This policy explains how GigPop handles your personal information. We follow the Australian Privacy Principles in
        the Privacy Act 1988 (Cth). By using GigPop you agree to this policy.
      </p>

      <h2>1. What we collect</h2>
      <p>We only collect what we need to run the service:</p>
      <ul>
        <li>your name, email address and the suburb you give us when you sign up;</li>
        <li>anything you choose to add to your profile, like a short bio;</li>
        <li>the jobs you post, offers you make and messages you send through the site;</li>
        <li>reviews you give and receive;</li>
        <li>
          payment details — these are collected and held by Stripe, our payment processor. GigPop never sees or stores
          your full card or bank numbers.
        </li>
      </ul>

      <h2>2. How we use it</h2>
      <p>
        We use your information to run your account, show your jobs and profile to other users, process payments, send
        you service emails (such as when you get an offer or a payment), keep GigPop safe, and meet our legal
        obligations. We don&apos;t sell your personal information to anyone.
      </p>

      <h2>3. What other users can see</h2>
      <p>
        Some information is public by design: your name, suburb, bio, the open jobs you post and the reviews you receive
        can be seen by other users. Your email address, messages and payment details are not shown publicly.
      </p>

      <h2>4. Who we share it with</h2>
      <p>We share information with the service providers that make GigPop work:</p>
      <ul>
        <li><strong>Stripe</strong> — to process payments and pay workers securely;</li>
        <li><strong>Supabase</strong> — which stores the site&apos;s data and handles logins;</li>
        <li><strong>Resend</strong> — which sends the notification emails on our behalf.</li>
      </ul>
      <p>
        Each of these only receives what it needs to do its job, and is bound by its own privacy and security
        obligations. We may also disclose information if the law requires it.
      </p>

      <h2>5. Information stored overseas</h2>
      <p>
        Some of these providers store data on servers outside Australia. By using GigPop you consent to your information
        being handled overseas. We take reasonable steps to use providers that protect it to a similar standard.
      </p>

      <h2>6. Keeping it secure</h2>
      <p>
        We take reasonable steps to protect your information from loss, misuse and unauthorised access, including
        encryption in transit and access controls. No system is ever completely secure, so we can&apos;t guarantee
        absolute security, but we work to keep your data safe and to act quickly if something goes wrong.
      </p>

      <h2>7. Keeping and deleting information</h2>
      <p>
        We keep your information for as long as your account is open and for a reasonable period afterwards, or as long
        as the law requires (for example, payment records we must keep for tax purposes). You can ask us to delete your
        account, and we&apos;ll remove what we&apos;re not required to keep.
      </p>

      <h2>8. Accessing and correcting your information</h2>
      <p>
        You can see and update most of your details on your profile at any time. If you want a copy of the information we
        hold about you, or you think something is wrong, email us and we&apos;ll help.
      </p>

      <h2>9. Cookies</h2>
      <p>
        GigPop uses a small number of cookies to keep you logged in and to make the site work. We don&apos;t use them to
        track you across other websites for advertising.
      </p>

      <h2>10. Complaints</h2>
      <p>
        If you&apos;re unhappy with how we&apos;ve handled your information, email us first at{' '}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and we&apos;ll try to sort it out. If you&apos;re still not
        satisfied, you can contact the Office of the Australian Information Commissioner (OAIC) at oaic.gov.au.
      </p>

      <h2>11. Changes to this policy</h2>
      <p>
        We may update this policy from time to time. The &quot;last updated&quot; date above shows when it last changed.
        See also our <Link href="/terms">Terms of Service</Link>.
      </p>

      <h2>12. Contact</h2>
      <p>
        Questions about your privacy? Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </article>
  );
}
