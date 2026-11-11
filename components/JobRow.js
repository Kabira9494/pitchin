import Link from 'next/link';
import { TYPE_LABELS, categoryLabel } from '@/lib/jobs';
import { payParts, shortDate } from '@/lib/format';
import { isTopRated } from '@/lib/ratings';
import Stars from '@/components/Stars';

export default function JobRow({ job, rating }) {
  const pay = payParts(job);
  const where = job.remote ? 'Remote' : job.suburb;
  return (
    <li>
      <Link href={`/jobs/${job.id}`} className={`job-row type-${job.job_type}${job.photos?.length ? ' has-thumb' : ''}`}>
        {job.photos?.length > 0 && (
          <img className="job-thumb" src={job.photos[0]} alt="" loading="lazy" />
        )}
        <div>
          <span className="tags">
            <span className="tag">{TYPE_LABELS[job.job_type]}</span>
            {job.category && <span className="tag tag-cat">{categoryLabel(job.category)}</span>}
            {isTopRated(rating) && <span className="tag badge-top">Top rated</span>}
          </span>
          <h3>{job.title}</h3>
          <p className="job-meta">
            {where}
            {job.starts_on ? `, starts ${shortDate(job.starts_on)}` : ''}
          </p>
          {rating?.count > 0 && (
            <p className="job-rating">
              <Stars rating={rating.avg} /> <span>{rating.avg.toFixed(1)} · {rating.count} review{rating.count === 1 ? '' : 's'}</span>
            </p>
          )}
        </div>
        <div className="job-pay">
          <span className="pay-amount">{pay.amount}</span>
          <span className="pay-unit">{pay.unit}</span>
        </div>
      </Link>
    </li>
  );
}
