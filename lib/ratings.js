// Someone with a strong, established track record. Used for the "Top rated" badge.
export function isTopRated(rating) {
  return !!rating && rating.count >= 3 && rating.avg >= 4.8;
}

// Average star rating and review count for a set of people, in one query.
// Reviews are public, so this works for anyone viewing the site.
export async function ratingsFor(supabase, userIds) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return {};

  const { data } = await supabase.from('reviews').select('reviewee_id, rating').in('reviewee_id', ids);

  const tally = {};
  for (const r of data || []) {
    const t = (tally[r.reviewee_id] ||= { sum: 0, count: 0 });
    t.sum += r.rating;
    t.count += 1;
  }

  const out = {};
  for (const [id, t] of Object.entries(tally)) {
    out[id] = { avg: t.sum / t.count, count: t.count };
  }
  return out;
}
