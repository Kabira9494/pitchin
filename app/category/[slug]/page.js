import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { CATEGORIES, CATEGORY_SLUGS, categoryLabel } from '@/lib/jobs';
import { ratingsFor } from '@/lib/ratings';
import JobRow from '@/components/JobRow';
import JsonLd from '@/components/JsonLd';
import { siteUrl } from '@/lib/site';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// A short, searchable blurb per category — gives each landing page real,
// indexable copy instead of just a list.
const INTRO = {
  cleaning: 'Find local cleaning jobs — homes, offices, end-of-lease and regular cleans.',
  moving: 'Removals and moving help near you — a few boxes or a whole house.',
  handyperson: 'Handyperson and repair jobs — fixes, mounting, odd jobs around the place.',
  gardening: 'Gardening and outdoor work — mowing, weeding, hedges and green-waste runs.',
  delivery: 'Delivery and errand jobs — pickups, drop-offs and quick runs around town.',
  assembly: 'Furniture assembly jobs — flat-pack beds, desks, wardrobes and more.',
  painting: 'Painting and decorating jobs — interior, exterior and touch-ups.',
  admin: 'Admin and data-entry work you can often do from home.',
  tech: 'Tech and IT help — computers, phones, Wi-Fi, setup and troubleshooting.',
  events: 'Events and hospitality work — setup, serving and a hand on the day.',
  tutoring: 'Tutoring and lessons — school subjects, languages, music and skills.',
  care: 'Care and support work to help people out day to day.',
  other: 'All sorts of other local jobs that need a hand.',
};

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  if (!CATEGORY_SLUGS.includes(params.slug)) return {};
  const label = categoryLabel(params.slug);
  const title = `${label} jobs | GigPop`;
  const description = INTRO[params.slug] || `Find ${label.toLowerCase()} jobs near you on GigPop.`;

  // An empty category page ("no jobs yet") reads as a soft 404 to Google, so
  // keep it out of the index until it actually has an open job. It flips back to
  // indexable automatically once one is posted.
  let hasJobs = false;
  try {
    const { count } = await createAdminClient()
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
      .eq('category', params.slug);
    hasJobs = (count || 0) > 0;
  } catch {
    hasJobs = false;
  }

  return {
    title,
    description,
    alternates: { canonical: `/category/${params.slug}` },
    openGraph: { title, description },
    twitter: { title, description },
    robots: hasJobs ? undefined : { index: false, follow: true },
  };
}

export default async function CategoryPage({ params }) {
  const slug = params.slug;
  if (!CATEGORY_SLUGS.includes(slug)) notFound();

  const label = categoryLabel(slug);
  const { supabase } = await getUser();

  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, job_type, category, budget_cents, hours, suburb, remote, starts_on, created_at, poster_id, photos')
    .eq('status', 'open')
    .eq('category', slug)
    .order('created_at', { ascending: false })
    .limit(50);

  const ratings = jobs?.length ? await ratingsFor(supabase, jobs.map((j) => j.poster_id)) : {};

  const base = siteUrl();
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'All jobs', item: base },
      { '@type': 'ListItem', position: 2, name: `${label} jobs`, item: `${base}/category/${slug}` },
    ],
  };

  return (
    <div>
      <JsonLd data={breadcrumb} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">All jobs</Link> <span aria-hidden="true">›</span> {label}
      </nav>
      <h1>{label} jobs</h1>
      <p className="muted">{INTRO[slug] || `Open ${label.toLowerCase()} jobs near you.`}</p>

      {jobs?.length ? (
        <ul className="job-list">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} rating={ratings[job.poster_id]} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>No {label.toLowerCase()} jobs open right now</h2>
          <p className="muted">New jobs are posted all the time — check back soon, or post one yourself.</p>
          <Link href="/jobs/new" className="btn">Post a job</Link>
        </div>
      )}

      <section className="cat-browse">
        <h2>Browse other categories</h2>
        <nav className="chips" aria-label="Categories">
          {CATEGORIES.filter((c) => c.slug !== slug).map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="chip">{c.label}</Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
