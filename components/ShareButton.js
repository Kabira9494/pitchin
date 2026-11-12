'use client';

import { useState } from 'react';

// Uses the phone's native share sheet when available, otherwise copies the link.
export default function ShareButton({ url, title }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return; // user closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked — nothing we can do, leave the button as is.
    }
  }

  return (
    <button type="button" className="btn btn-quiet btn-small" onClick={share}>
      {copied ? 'Link copied' : 'Share'}
    </button>
  );
}
