const whole = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 2 });

export function money(cents) {
  if (cents == null) return '';
  return cents % 100 === 0 ? whole.format(cents / 100) : exact.format(cents / 100);
}

export function shortDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function payParts(job) {
  if (job.job_type === 'hourly' && job.hours) {
    return { amount: money(Math.round(job.budget_cents / job.hours)), unit: `an hour, about ${Number(job.hours)} hrs` };
  }
  if (job.job_type === 'full_time') return { amount: money(job.budget_cents), unit: 'a year' };
  return { amount: money(job.budget_cents), unit: 'total' };
}
