import './globals.css';
import Link from 'next/link';
import { Archivo } from 'next/font/google';
import { getUser } from '@/lib/auth';
import { signOut } from '@/app/auth/actions';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' });

export const metadata = {
  title: 'PitchIn | Find local work or get a hand',
  description: 'Post a job or pick up work, from a couple of hours to full time.',
};

export default async function RootLayout({ children }) {
  const { user } = await getUser();

  return (
    <html lang="en-AU" className={archivo.variable}>
      <body>
        <header className="site-header">
          <div className="wrap header-row">
            <Link href="/" className="logo">
              PitchIn
            </Link>
            <nav className="nav" aria-label="Main">
              <Link href="/">Find work</Link>
              {user ? (
                <>
                  <Link href="/dashboard">Dashboard</Link>
                  <form action={signOut}>
                    <button className="linklike">Log out</button>
                  </form>
                </>
              ) : (
                <Link href="/login">Log in</Link>
              )}
              <Link href="/jobs/new" className="btn btn-small">
                Post a job
              </Link>
            </nav>
          </div>
        </header>
        <main className="wrap main">{children}</main>
        <footer className="site-footer">
          <div className="wrap">PitchIn connects people with local work. Payments are handled securely by Stripe.</div>
        </footer>
      </body>
    </html>
  );
}
