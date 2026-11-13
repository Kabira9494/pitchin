import './globals.css';
import Link from 'next/link';
import { Archivo } from 'next/font/google';
import { getUser } from '@/lib/auth';
import { signOut } from '@/app/auth/actions';
import SubmitButton from '@/components/SubmitButton';
import { RooMark } from '@/components/Logo';
import JsonLd from '@/components/JsonLd';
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
  const { supabase, user } = await getUser();

  let unread = 0;
  if (user) {
    try {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('read', false);
      unread = count || 0;
    } catch {
      unread = 0;
    }
  }

  const base = siteUrl();
  const orgAndSite = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: 'GigPop',
        url: base,
        logo: `${base}/icon.png`,
        description: DESCRIPTION,
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: base,
        name: 'GigPop',
        publisher: { '@id': `${base}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${base}/?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <html lang="en-AU" className={archivo.variable}>
      <body>
        <JsonLd data={orgAndSite} />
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
                  <Link href="/notifications" className="bell" aria-label={unread ? `Notifications (${unread} unread)` : 'Notifications'}>
                    <span aria-hidden="true">🔔</span>
                    {unread > 0 && <span className="badge-count">{unread > 9 ? '9+' : unread}</span>}
                  </Link>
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
