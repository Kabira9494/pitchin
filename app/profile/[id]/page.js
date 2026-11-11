import { notFound } from 'next/navigation';
import { getUser } from '@/lib/auth';
import Stars from '@/components/Stars';
import Avatar from '@/components/Avatar';
import { isTopRated } from '@/lib/ratings';
import { shortDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ params }) {
  const { supabase } = await getUser();
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', params.id).maybeSingle();
  if (!profile) notFound();

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, comment, created_at, reviewer:reviewer_id (full_name)')
    .eq('reviewee_id', profile.id)
    .order('created_at', { ascending: false });

  const count = reviews?.length || 0;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;

  const topRated = isTopRated({ avg, count });

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="profile-head">
        <Avatar src={profile.avatar_url} name={profile.full_name} size={72} />
        <div>
          <h1>
            {profile.full_name || 'GigPop member'}
            {topRated && <span className="badge badge-top"> Top rated</span>}
          </h1>
          <p className="muted">
            {profile.suburb ? `${profile.suburb}, ` : ''}member since {shortDate(profile.created_at)}
          </p>
        </div>
      </div>
      {count > 0 ? (
        <p>
          <Stars rating={avg} /> {avg.toFixed(1)} from {count} review{count === 1 ? '' : 's'}
        </p>
      ) : (
        <p className="muted">No reviews yet.</p>
      )}
      {profile.bio && <p className="description">{profile.bio}</p>}

      {count > 0 && (
        <section className="panel">
          <h2>Reviews</h2>
          {reviews.map((r) => (
            <div key={r.id} className="offer">
              <Stars rating={r.rating} />{' '}
              <span className="muted">
                {(r.reviewer?.full_name || '').trim() || 'A GigPop member'} · {shortDate(r.created_at)}
              </span>
              {r.comment && <p>{r.comment}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
