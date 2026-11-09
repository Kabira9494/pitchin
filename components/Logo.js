// The GigPop mark: a friendly kangaroo head. Used in the header next to the
// wordmark, and mirrored in app/icon.svg for the favicon.
export function RooMark({ size = 30, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="GigPop"
      focusable="false"
    >
      <defs>
        <linearGradient id="rooGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#12cc6a" />
          <stop offset="1" stopColor="#43ea8b" />
        </linearGradient>
      </defs>
      <ellipse cx="16.5" cy="12" rx="3" ry="8" fill="url(#rooGrad)" transform="rotate(-14 16.5 12)" />
      <ellipse cx="31.5" cy="12" rx="3" ry="8" fill="url(#rooGrad)" transform="rotate(14 31.5 12)" />
      <path
        d="M24 16c-6.2 0-10 4.2-10 9.6 0 3.8 2 6.9 5 8.8l5 4.6 5-4.6c3-1.9 5-5 5-8.8C34 20.2 30.2 16 24 16Z"
        fill="url(#rooGrad)"
      />
      <ellipse cx="20" cy="24" rx="3.1" ry="3.7" fill="#fff" />
      <ellipse cx="28" cy="24" rx="3.1" ry="3.7" fill="#fff" />
      <circle cx="20.7" cy="25.2" r="1.6" fill="#0a3a22" />
      <circle cx="28.7" cy="25.2" r="1.6" fill="#0a3a22" />
      <ellipse cx="24" cy="33.5" rx="2.4" ry="1.9" fill="#0a3a22" />
    </svg>
  );
}
