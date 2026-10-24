import Link from 'next/link';
import { signUp } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';

export const metadata = { title: 'Create an account | GigPop' };

export default function SignupPage({ searchParams }) {
  const next = searchParams.next || '/dashboard';

  return (
    <div className="narrow">
      <h1>Create an account</h1>
      <p className="muted">It’s free. One account lets you post jobs and pick up work.</p>
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      <form action={signUp} className="stack panel">
        <input type="hidden" name="next" value={next} />
        <label>
          Your name
          <input name="full_name" autoComplete="name" defaultValue={searchParams.name || ''} required minLength={2} />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" defaultValue={searchParams.email || ''} required />
        </label>
        <label>
          Password
          <input name="password" type="password" minLength={8} autoComplete="new-password" required />
          <span className="hint">At least 8 characters</span>
        </label>
        <SubmitButton pendingText="Creating your account…">Create account</SubmitButton>
      </form>
      <p>
        Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
      </p>
    </div>
  );
}
