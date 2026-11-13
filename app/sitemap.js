import { siteUrl } from '@/lib/site';
import { createAdminClient } from '@/lib/supabase/admin';
import { CATEGORY_SLUGS } from '@/lib/jobs';

export const revalidate = 3600; // refresh the job list hourly

// Lists the public pages for search engines. Open job pages are included so
// each listing can be indexed and rank on its own (e.g. "cleaning job Darwin").
export default async function sitemap() {
  const base = siteUrl();
  const now = new Date();

  const staticPages = ['', '/login', '/signup', '/jobs/new', '/how-it-works', '/terms', '/privacy'].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === '' ? 'daily' : 'monthly',
    priority: path === '' ? 1 : 0.6,
  }));

  const categoryPages = CATEGORY_SLUGS.map((slug) => ({
    url: `${base}/category/${slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  let jobPages = [];
  try {
    const { data: jobs } = await createAdminClient()
      .from('jobs')
      .select('id, created_at')
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1000);
    jobPages = (jobs || []).map((j) => ({
      url: `${base}/jobs/${j.id}`,
      lastModified: new Date(j.created_at),
      changeFrequency: 'daily',
      priority: 0.8,
    }));
  } catch {
    jobPages = [];
  }

  return [...staticPages, ...categoryPages, ...jobPages];
}
