import Link from 'next/link';
import { signIn, resendConfirmation } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';

export const metadata = { title: 'Log in | GigPop' };

export default function LoginPage({ searchParams }) {
  const next = searchParams.next || '/';
  const email = searchParams.email || '';
  const postingJob = next.startsWith('/jobs/new');

  return (
    <div className="narrow">
      <h1>Log in</h1>
      {postingJob && <p className="muted">Log in or create a free account to post your job.</p>}
      {searchParams.notice && <p className="notice">{searchParams.notice}</p>}
      {searchParams.error && <p className="error">{searchParams.error}</p>}

      <form action={signIn} className="stack panel">
        <input type="hidden" name="next" value={next} />
        <label>
          Email
          <input name="email" type="email" autoComplete="email" defaultValue={email} required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      </form>

      <p className="forgot-line">
        <Link href={`/forgot-password?email=${encodeURIComponent(email)}`}>Forgot your password?</Link>
      </p>

      {searchParams.unconfirmed && email && (
        <form action={resendConfirmation} className="panel stack">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />
          <p style={{ margin: 0 }}>Didn’t get the confirmation email for {email}?</p>
          <SubmitButton className="btn btn-quiet" pendingText="Sending…">Send it again</SubmitButton>
        </form>
      )}

      <p>
        New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create a free account</Link>
      </p>
    </div>
  );
}
