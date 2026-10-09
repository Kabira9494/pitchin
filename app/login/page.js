import Link from 'next/link';
import { signIn } from '@/app/auth/actions';

export const metadata = { title: 'Log in | PitchIn' };

export default function LoginPage({ searchParams }) {
  return (
    <div className="narrow">
      <h1>Log in</h1>
      {searchParams.notice && <p className="notice">{searchParams.notice}</p>}
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      <form action={signIn} className="stack panel">
        <input type="hidden" name="next" value={searchParams.next || '/'} />
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn">Log in</button>
      </form>
      <p>
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </div>
  );
}
