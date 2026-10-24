import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { JOB_TYPES, TYPE_LABELS } from '@/lib/jobs';
import JobRow from '@/components/JobRow';
import SubmitButton from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';

function filterHref(params, type) {
  const p = new URLSearchParams();
  if (params.q) p.set('q', params.q);
  if (params.where) p.set('where', params.where);
  if (type) p.set('type', type);
  const s = p.toString();
  return s ? `/?${s}` : '/';
}

export default async function Home({ searchParams }) {
  const type = JOB_TYPES.includes(searchParams.type) ? searchParams.type : null;
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const where = String(searchParams.where || '').trim().slice(0, 60);

  const { supabase } = await getUser();
  let query = supabase
    .from('jobs')
    .select('id, title, job_type, budget_cents, hours, suburb, remote, starts_on, created_at')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(50);
  if (type) query = query.eq('job_type', type);
  if (q) query = query.ilike('title', `%${q}%`);
  if (where) query = query.ilike('suburb', `%${where}%`);
  const { data: jobs, error } = await query;

  return (
    <>
      <section className="hero">
        <h1>Get it done, or get paid to do it.</h1>
        <p>Jobs near you, from a couple of hours to full time.</p>
        <form className="search" action="/" role="search">
          {type && <input type="hidden" name="type" value={type} />}
          <input name="q" defaultValue={q} placeholder="What kind of work? e.g. cleaning, moving" aria-label="Search jobs" />
          <input name="where" defaultValue={where} placeholder="Suburb" aria-label="Suburb" />
          <SubmitButton pendingText="Searching…">Search</SubmitButton>
        </form>
        <nav className="chips" aria-label="Job length">
          <Link href={filterHref({ q, where }, null)} className="chip" aria-current={!type ? 'page' : undefined}>
            All jobs
          </Link>
          {JOB_TYPES.map((t) => (
            <Link key={t} href={filterHref({ q, where }, t)} className="chip" aria-current={type === t ? 'page' : undefined}>
              {TYPE_LABELS[t]}
            </Link>
          ))}
        </nav>
      </section>

      {error && <p className="error">Jobs could not be loaded. Check your Supabase settings.</p>}

      {jobs?.length ? (
        <ul className="job-list">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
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
    </>
  );
}
