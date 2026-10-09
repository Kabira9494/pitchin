import Link from 'next/link';
import { signUp } from '@/app/auth/actions';

export const metadata = { title: 'Create an account | PitchIn' };

export default function SignupPage({ searchParams }) {
  return (
    <div className="narrow">
      <h1>Create an account</h1>
      <p className="muted">One account lets you post jobs and pick up work.</p>
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      <form action={signUp} className="stack panel">
        <label>
          Your name
          <input name="full_name" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" minLength={8} autoComplete="new-password" required />
          <span className="hint">At least 8 characters</span>
        </label>
        <button className="btn">Create account</button>
      </form>
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}
