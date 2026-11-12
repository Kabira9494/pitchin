import './globals.css';
import Link from 'next/link';
import { Archivo } from 'next/font/google';
import { getUser } from '@/lib/auth';
import { signOut } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';
import { RooMark } from '@/components/Logo';
import { siteUrl } from '@/lib/site';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' });

const TITLE = 'GigPop | Find local work or get a hand';
const DESCRIPTION = 'Post a job or pick up work in your area, from a couple of hours to full time. Simple, local, and payments held safely until the job is done.';

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: TITLE,
  description: DESCRIPTION,
  verification: { google: 'NCyY1pCvi8NaJgQT4qiaxMny7A3ydhfDzLjk73qZbU8' },
  openGraph: {
    siteName: 'GigPop',
    type: 'website',
    locale: 'en_AU',
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export default async function RootLayout({ children }) {
  const { user } = await getUser();

  return (
    <html lang="en-AU" className={archivo.variable}>
      <body>
        <header className="site-header">
          <div className="wrap header-row">
            <Link href="/" className="logo">
              <RooMark size={30} />
              <span className="logo-word">GigPop</span>
            </Link>
            <nav className="nav" aria-label="Main">
              <Link href="/">Find work</Link>
              <Link href="/how-it-works">How it works</Link>
              {user ? (
                <>
                  <Link href="/saved">Saved</Link>
                  <Link href="/dashboard">Dashboard</Link>
                  <form action={signOut}>
                    <SubmitButton className="linklike" pendingText="Logging out…">Log out</SubmitButton>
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
          <div className="wrap footer-row">
            <span>GigPop connects people with local work. Payments are handled securely by Stripe.</span>
            <nav className="footer-links" aria-label="Footer">
              <Link href="/how-it-works">How it works</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
