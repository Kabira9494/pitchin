export default function Stars({ rating }) {
  const r = Math.round(rating);
  return (
    <span className="stars" aria-label={`${r} out of 5 stars`}>
      {'★'.repeat(r)}
      {'☆'.repeat(5 - r)}
    </span>
  );
}
