import Link from 'next/link';
import { requestPasswordReset } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';

export const metadata = { title: 'Reset your password | GigPop' };

export default function ForgotPasswordPage({ searchParams }) {
  const email = searchParams.email || '';

  return (
    <div className="narrow">
      <h1>Reset your password</h1>
      {searchParams.sent ? (
        <>
          <p className="notice">
            If there’s an account with that email, we’ve sent a link to set a new password. Check your inbox — and your spam folder, just in case.
          </p>
          <p><Link href="/login">Back to log in</Link></p>
        </>
      ) : (
        <>
          <p className="muted">Enter your email and we’ll send you a link to choose a new password.</p>
          <form action={requestPasswordReset} className="stack panel">
            <label>
              Email
              <input name="email" type="email" autoComplete="email" defaultValue={email} required />
            </label>
            <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
          </form>
          <p><Link href="/login">Back to log in</Link></p>
        </>
      )}
    </div>
  );
}
