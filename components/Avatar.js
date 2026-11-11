// A round profile picture, or a coloured initial when there's no photo yet.
export default function Avatar({ src, name, size = 40 }) {
  const initial = (name || '').trim().charAt(0).toUpperCase() || '?';
  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className="avatar avatar-fallback"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
