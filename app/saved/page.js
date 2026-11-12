import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { ratingsFor } from '@/lib/ratings';
import JobRow from '@/components/JobRow';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Saved jobs | GigPop' };

export default async function SavedPage() {
  const { supabase, user } = await requireUser('/saved');

  const { data: rows } = await supabase
    .from('saved_jobs')
    .select('job:jobs(id, title, job_type, category, budget_cents, hours, suburb, remote, starts_on, poster_id, photos)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const jobs = (rows || []).map((r) => r.job).filter(Boolean);
  const ratings = jobs.length ? await ratingsFor(supabase, jobs.map((j) => j.poster_id)) : {};

  return (
    <div>
      <h1>Saved jobs</h1>
      {jobs.length === 0 ? (
        <div className="empty">
          <p>You haven’t saved any jobs yet. Tap “Save” on a job to keep it here.</p>
          <Link href="/" className="btn">Find work</Link>
        </div>
      ) : (
        <ul className="job-list">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} rating={ratings[job.poster_id]} />
          ))}
        </ul>
      )}
    </div>
  );
}
