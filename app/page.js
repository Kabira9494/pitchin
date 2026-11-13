import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { JOB_TYPES, TYPE_LABELS, CATEGORIES, CATEGORY_SLUGS } from '@/lib/jobs';
import { ratingsFor } from '@/lib/ratings';
import JobRow from '@/components/JobRow';
import SubmitButton from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';

// Build a home-page link, keeping the current filters and changing only the
// ones passed in `changes` (set a key to null to clear it).
function filterHref(current, changes = {}) {
  const merged = { ...current, ...changes };
  const p = new URLSearchParams();
  for (const key of ['q', 'where', 'type', 'cat']) {
    if (merged[key]) p.set(key, merged[key]);
  }
  const s = p.toString();
  return s ? `/?${s}` : '/';
}

export default async function Home({ searchParams }) {
  const type = JOB_TYPES.includes(searchParams.type) ? searchParams.type : null;
  const cat = CATEGORY_SLUGS.includes(searchParams.cat) ? searchParams.cat : null;
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const where = String(searchParams.where || '').trim().slice(0, 60);
  const current = { q, where, type, cat };

  const { supabase } = await getUser();
  let query = supabase
    .from('jobs')
    .select('id, title, job_type, category, budget_cents, hours, suburb, remote, starts_on, created_at, poster_id, photos')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(50);
  if (type) query = query.eq('job_type', type);
  if (cat) query = query.eq('category', cat);
  if (q) query = query.ilike('title', `%${q}%`);
  if (where) query = query.ilike('suburb', `%${where}%`);
  const { data: jobs, error } = await query;

  const ratings = jobs?.length ? await ratingsFor(supabase, jobs.map((j) => j.poster_id)) : {};

  return (
    <>
      <section className="hero">
        <h1>Get it done, or get paid to do it<span className="dot">.</span></h1>
        <p>Jobs near you, from a couple of hours to full time.</p>
        <form className="search" action="/" role="search">
          {type && <input type="hidden" name="type" value={type} />}
          {cat && <input type="hidden" name="cat" value={cat} />}
          <input name="q" defaultValue={q} placeholder="What kind of work? e.g. cleaning, moving" aria-label="Search jobs" />
          <input name="where" defaultValue={where} placeholder="Suburb" aria-label="Suburb" />
          <SubmitButton pendingText="Searching…">Search</SubmitButton>
        </form>
        <nav className="chips" aria-label="Category">
          <Link href={filterHref(current, { cat: null })} className="chip" aria-current={!cat ? 'page' : undefined}>
            All categories
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={filterHref(current, { cat: c.slug })} className="chip" aria-current={cat === c.slug ? 'page' : undefined}>
              {c.label}
            </Link>
          ))}
        </nav>
        <nav className="chips" aria-label="Job length">
          <Link href={filterHref(current, { type: null })} className="chip" aria-current={!type ? 'page' : undefined}>
            Any length
          </Link>
          {JOB_TYPES.map((t) => (
            <Link key={t} href={filterHref(current, { type: t })} className="chip" aria-current={type === t ? 'page' : undefined}>
              {TYPE_LABELS[t]}
            </Link>
          ))}
        </nav>
      </section>

      {error && <p className="error">Jobs could not be loaded. Check your Supabase settings.</p>}

      {jobs?.length ? (
        <ul className="job-list">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} rating={ratings[job.poster_id]} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>No jobs match that yet</h2>
          <p className="muted">Try another suburb or job length, or post the first one.</p>
          <Link href="/jobs/new" className="btn">
            Post a job
          </Link>
        </div>
      )}

      <section className="cat-browse">
        <h2>Browse jobs by category</h2>
        <nav className="chips" aria-label="Browse categories">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="chip">{c.label}</Link>
          ))}
        </nav>
      </section>
    </>
  );
}
