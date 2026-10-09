import { requireUser } from '@/lib/auth';
import { money } from '@/lib/format';
import { LISTING_FEE_CENTS } from '@/lib/fees';
import NewJobForm from './NewJobForm';

export const metadata = { title: 'Post a job | PitchIn' };

export default async function NewJobPage({ searchParams }) {
  await requireUser('/jobs/new');
  return (
    <div style={{ maxWidth: 680 }}>
      <h1>Post a job</h1>
      {searchParams.error && <p className="error">{searchParams.error}</p>}
      <NewJobForm listingFee={money(LISTING_FEE_CENTS)} />
    </div>
  );
}
