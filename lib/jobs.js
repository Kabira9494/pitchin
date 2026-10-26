export const JOB_TYPES = ['hourly', 'one_day', 'short_term', 'full_time'];

export const TYPE_LABELS = {
  hourly: 'A few hours',
  one_day: 'One day',
  short_term: 'Short term',
  full_time: 'Full time',
};

// What kind of work a job is. Used by the post form, the home-page filters and
// the job cards. Add to this list to add a category — nothing in the database
// needs changing, because the column is a plain text field defaulting to 'other'.
export const CATEGORIES = [
  { slug: 'cleaning', label: 'Cleaning' },
  { slug: 'moving', label: 'Removals & moving' },
  { slug: 'handyperson', label: 'Handyperson & repairs' },
  { slug: 'gardening', label: 'Gardening & outdoor' },
  { slug: 'delivery', label: 'Delivery & errands' },
  { slug: 'assembly', label: 'Furniture assembly' },
  { slug: 'painting', label: 'Painting & decorating' },
  { slug: 'admin', label: 'Admin & data entry' },
  { slug: 'tech', label: 'Tech & IT help' },
  { slug: 'events', label: 'Events & hospitality' },
  { slug: 'tutoring', label: 'Tutoring & lessons' },
  { slug: 'care', label: 'Care & support' },
  { slug: 'other', label: 'Something else' },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.label]));

export function categoryLabel(slug) {
  return CATEGORY_LABELS[slug] || 'Something else';
}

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
