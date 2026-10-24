'use client';

import { useFormStatus } from 'react-dom';

// A form button that shows it's working and can't be clicked twice.
// Pass `confirm` to ask "are you sure?" first.
export default function SubmitButton({ children, pendingText = 'Working…', confirm, className = 'btn', ...props }) {
  const { pending } = useFormStatus();

  function handleClick(e) {
    if (pending) {
      e.preventDefault();
      return;
    }
    if (confirm && !window.confirm(confirm)) e.preventDefault();
  }

  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={handleClick}
      {...props}
    >
      {pending ? pendingText : children}
    </button>
  );
}
