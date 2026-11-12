import SubmitButton from '@/components/SubmitButton';
import { toggleSave } from '@/app/jobs/actions';

// A bookmark toggle. `path` is where to return to after saving/unsaving.
export default function SaveButton({ jobId, saved, path }) {
  return (
    <form action={toggleSave}>
      <input type="hidden" name="job_id" value={jobId} />
      <input type="hidden" name="path" value={path} />
      <SubmitButton className={`btn btn-small btn-quiet${saved ? ' is-saved' : ''}`} pendingText="…">
        {saved ? '♥ Saved' : '♡ Save'}
      </SubmitButton>
    </form>
  );
}
