import Link from 'next/link';
import { TYPE_LABELS, categoryLabel } from '@/lib/jobs';
import { payParts, shortDate } from '@/lib/format';

export default function JobRow({ job }) {
  const pay = payParts(job);
  const where = job.remote ? 'Remote' : job.suburb;
  return (
    <li>
      <Link href={`/jobs/${job.id}`} className={`job-row type-${job.job_type}`}>
        <div>
          <span className="tags">
            <span className="tag">{TYPE_LABELS[job.job_type]}</span>
            {job.category && <span className="tag tag-cat">{categoryLabel(job.category)}</span>}
          </span>
          <h3>{job.title}</h3>
          <p className="job-meta">
            {where}
            {job.starts_on ? `, starts ${shortDate(job.starts_on)}` : ''}
          </p>
        </div>
        <div className="job-pay">
          <span className="pay-amount">{pay.amount}</span>
          <span className="pay-unit">{pay.unit}</span>
        </div>
      </Link>
    </li>
  );
}
