'use client';

import { useState } from 'react';
import { useFormState } from 'react-dom';
import { createJob } from '@/app/jobs/actions';
import { JOB_TYPES, TYPE_LABELS, CATEGORIES } from '@/lib/jobs';
import SubmitButton from '@/components/SubmitButton';

const PAY_LABEL = {
  hourly: 'Pay per hour (AUD)',
  one_day: 'Total pay for the day (AUD)',
  short_term: 'Total pay for the job (AUD)',
  full_time: 'Yearly salary (AUD)',
};

const TITLE_EXAMPLE = {
  hourly: 'e.g. Help moving a couch to a second-floor unit',
  one_day: 'e.g. Clean up my backyard and take rubbish to the tip',
  short_term: 'e.g. Paint three bedrooms over two weekends',
  full_time: 'e.g. Full-time barista, Darwin CBD',
};

export default function NewJobForm({ listingFee }) {
  const [state, formAction] = useFormState(createJob, { error: null });

  // Controlled fields, so nothing is lost if the server sends back a problem.
  const [type, setType] = useState('one_day');
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [suburb, setSuburb] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [remote, setRemote] = useState(false);
  const [pay, setPay] = useState('');
  const [hours, setHours] = useState('');

  const isFullTime = type === 'full_time';
  const total = type === 'hourly' && Number(pay) > 0 && Number(hours) > 0 ? Number(pay) * Number(hours) : null;

  return (
    <form action={formAction} className="stack panel">
      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}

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
        Category
        <select name="category" value={category} onChange={(e) => setCategory(e.target.value)} required>
          <option value="" disabled>
            Choose a category
          </option>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Job title
        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          minLength={5}
          maxLength={120}
          required
          placeholder={TITLE_EXAMPLE[type]}
        />
      </label>

      <label>
        What needs doing?
        <textarea
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          minLength={20}
          maxLength={5000}
          placeholder="Include what's involved, any tools needed, and anything people should know."
        />
        <span className="hint">{description.trim().length < 20 ? `${20 - description.trim().length} more characters needed` : 'Looks good'}</span>
      </label>

      <div className="row-2">
        <label>
          Suburb
          <input
            name="suburb"
            value={suburb}
            onChange={(e) => setSuburb(e.target.value)}
            required={!remote}
            placeholder="e.g. Nightcliff"
            autoComplete="address-level2"
          />
        </label>
        <label>
          Start date <span className="hint">(optional)</span>
          <input name="starts_on" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="remote" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Can be done remotely
      </label>

      <div className="row-2">
        <label>
          {PAY_LABEL[type]}
          <input
            name="pay"
            type="number"
            inputMode="decimal"
            min={10}
            step="0.01"
            value={pay}
            onChange={(e) => setPay(e.target.value)}
            required
            placeholder="$"
          />
        </label>
        {type === 'hourly' && (
          <label>
            About how many hours?
            <input
              name="hours"
              type="number"
              inputMode="decimal"
              min="1"
              max="80"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              required
            />
          </label>
        )}
      </div>
      {total && <p className="hint">That’s about ${total.toFixed(2)} in total.</p>}

      <label>
        Photos <span className="hint">(optional, up to 3)</span>
        <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple />
        <span className="hint">A photo or two helps people understand the job. JPG, PNG or WebP, under 5 MB each.</span>
      </label>

      {isFullTime ? (
        <p className="notice">Full-time listings cost {listingFee}. You’ll pay on the next screen, then your job goes live.</p>
      ) : (
        <p className="hint">
          Posting is free. When you accept an offer, you pay through GigPop and the money is held until you mark the job complete.
        </p>
      )}

      <SubmitButton pendingText={isFullTime ? 'Opening payment…' : 'Posting your job…'}>
        {isFullTime ? 'Continue to payment' : 'Post job'}
      </SubmitButton>
    </form>
  );
}
