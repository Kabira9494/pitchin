import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { updateJob } from '@/app/jobs/actions';
import JobForm from '@/app/jobs/JobForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit job | GigPop' };

export default async function EditJobPage({ params, searchParams }) {
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/jobs/${params.id}/edit`);

  const { data: job } = await supabase.from('jobs').select('*').eq('id', params.id).maybeSingle();
  if (!job) notFound();
  if (job.poster_id !== user.id || !['open', 'draft'].includes(job.status)) redirect(`/jobs/${params.id}`);

  return (
    <div style={{ maxWidth: 680 }}>
      <h1>Edit job</h1>
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      <JobForm action={updateJob} mode="edit" initial={job} />
    </div>
  );
}
