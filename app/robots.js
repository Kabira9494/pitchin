import { siteUrl } from '@/lib/site';

// Lets search engines crawl the public site, keeps them out of the dashboard
// and API, and points them at the sitemap.
export default function robots() {
  const base = siteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/api/'],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
