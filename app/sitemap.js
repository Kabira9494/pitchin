import { siteUrl } from '@/lib/site';

// Lists the public pages for search engines. Job pages aren't listed here
// because they come and go; the home page links to the current open ones.
export default function sitemap() {
  const base = siteUrl();
  const now = new Date();
  return ['', '/login', '/signup', '/jobs/new', '/terms', '/privacy'].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === '' ? 'daily' : 'monthly',
    priority: path === '' ? 1 : 0.6,
  }));
}
