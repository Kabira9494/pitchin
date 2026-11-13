import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { updatePassword } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Set a new password | GigPop' };

export default async function ResetPasswordPage({ searchParams }) {
  // Arriving from the recovery email, the user already has a session (the
  // /auth/callback handler exchanged the code before sending them here).
  const { user } = await getUser();

  return (
    <div className="narrow">
      <h1>Set a new password</h1>
      {searchParams.error && <p className="error">{searchParams.error}</p>}

      {user ? (
        <form action={updatePassword} className="stack panel">
          <label>
            New password
            <input name="password" type="password" autoComplete="new-password" minLength={8} required />
            <span className="hint">At least 8 characters.</span>
          </label>
          <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
        </form>
      ) : (
        <>
          <p className="muted">Your reset link has expired or was already used.</p>
          <Link href="/forgot-password" className="btn">Ask for a new link</Link>
        </>
      )}
    </div>
  );
}
