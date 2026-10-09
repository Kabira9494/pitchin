export const JOB_TYPES = ['hourly', 'one_day', 'short_term', 'full_time'];

export const TYPE_LABELS = {
  hourly: 'A few hours',
  one_day: 'One day',
  short_term: 'Short term',
  full_time: 'Full time',
};

export function statusLabel(job) {
  const full = job.job_type === 'full_time';
  return {
    draft: 'Not published yet',
    open: full ? 'Taking applications' : 'Taking offers',
    assigned: full ? 'Hired' : 'Assigned, waiting for payment',
    paid: 'Paid and in progress',
    completed: full ? 'Filled' : 'Completed',
    cancelled: 'Cancelled',
  }[job.status];
}
