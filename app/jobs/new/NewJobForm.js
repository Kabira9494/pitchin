'use client';

import { useState } from 'react';
import { createJob } from '@/app/jobs/actions';
import { JOB_TYPES, TYPE_LABELS } from '@/lib/jobs';

const PAY_LABEL = {
  hourly: 'Pay per hour (AUD)',
  one_day: 'Total pay for the day (AUD)',
  short_term: 'Total pay for the job (AUD)',
  full_time: 'Yearly salary (AUD)',
};

export default function NewJobForm({ listingFee }) {
  const [type, setType] = useState('one_day');

  return (
    <form action={createJob} className="stack panel">
      <fieldset className="type-picker">
        <legend>How long is the job?</legend>
        {JOB_TYPES.map((t) => (
          <label key={t} className={`type-option type-${t}`}>
            <input type="radio" name="job_type" value={t} checked={type === t} onChange={() => setType(t)} />
            <span>{TYPE_LABELS[t]}</span>
          </label>
        ))}
      </fieldset>

      <label>
        Job title
        <input name="title" maxLength={120} required placeholder="e.g. Help moving a couch to a second-floor unit" />
      </label>

      <label>
        What needs doing?
        <textarea name="description" required minLength={20} placeholder="Include what's involved, any tools needed, and anything people should know." />
      </label>

      <div className="row-2">
        <label>
          Suburb
          <input name="suburb" placeholder="e.g. Nightcliff" />
        </label>
        <label>
          Start date
          <input name="starts_on" type="date" />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="remote" /> Can be done remotely
      </label>

      <div className="row-2">
        <label>
          {PAY_LABEL[type]}
          <input name="pay" inputMode="decimal" required placeholder="$" />
        </label>
        {type === 'hourly' && (
          <label>
            About how many hours?
            <input name="hours" type="number" min="1" max="80" step="0.5" required />
          </label>
        )}
      </div>

      {type === 'full_time' ? (
        <p className="notice">
          Full-time listings cost {listingFee}. You'll pay on the next screen, then your job goes live.
        </p>
      ) : (
        <p className="hint">
          Posting is free. When you accept an offer, you pay through PitchIn and the money is held until you mark the job complete.
        </p>
      )}

      <button className="btn">{type === 'full_time' ? 'Continue to payment' : 'Post job'}</button>
    </form>
  );
}
