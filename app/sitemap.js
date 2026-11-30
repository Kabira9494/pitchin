import { siteUrl } from '@/lib/site';
import { createAdminClient } from '@/lib/supabase/admin';
import { CATEGORY_SLUGS } from '@/lib/jobs';

export const revalidate = 3600; // refresh the job list hourly

// Lists the public content pages for search engines. Only pages worth indexing
// go here — open job pages and the categories that actually have jobs — so
// Google isn't pointed at empty "no jobs yet" pages (which it reads as soft 404s).
export default async function sitemap() {
  const base = siteUrl();
  const now = new Date();

  const staticPages = ['', '/how-it-works', '/terms', '/privacy'].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === '' ? 'daily' : 'monthly',
    priority: path === '' ? 1 : 0.5,
  }));

  let jobPages = [];
  let categoryPages = [];
  try {
    const { data: jobs } = await createAdminClient()
      .from('jobs')
      .select('id, created_at, category')
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1000);

    jobPages = (jobs || []).map((j) => ({
      url: `${base}/jobs/${j.id}`,
      lastModified: new Date(j.created_at),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

    // Only list a category page once it has at least one open job.
    const active = new Set((jobs || []).map((j) => j.category).filter((c) => CATEGORY_SLUGS.includes(c)));
    categoryPages = [...active].map((slug) => ({
      url: `${base}/category/${slug}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.7,
    }));
  } catch {
    jobPages = [];
    categoryPages = [];
  }

  return [...staticPages, ...categoryPages, ...jobPages];
}
