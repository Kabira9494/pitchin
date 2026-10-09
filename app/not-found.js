import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="narrow">
      <h1>We can't find that page</h1>
      <p>The job may have been removed, or the link is wrong.</p>
      <Link href="/" className="btn">
        Browse jobs
      </Link>
    </div>
  );
}
