import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import SubmitButton from '@/components/SubmitButton';
import { markAllRead } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notifications | GigPop' };

const ICON = {
  offer: '📩',
  accepted: '✅',
  paid: '💰',
  completed: '🎉',
  message: '💬',
};

export default async function NotificationsPage() {
  const { supabase, user } = await requireUser('/notifications');

  const { data: rows } = await supabase
    .from('notifications')
    .select('id, type, body, link, read, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const notifications = rows || [];
  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div>
      <div className="page-head">
        <h1>Notifications</h1>
        {hasUnread && (
          <form action={markAllRead}>
            <SubmitButton className="linklike" pendingText="Marking…">Mark all read</SubmitButton>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="empty">
          <p>Nothing yet. We’ll let you know when there’s an offer, a message, or a payment on one of your jobs.</p>
          <Link href="/" className="btn">Find work</Link>
        </div>
      ) : (
        <ul className="notif-list">
          {notifications.map((n) => {
            const inner = (
              <>
                <span className="notif-icon" aria-hidden="true">{ICON[n.type] || '🔔'}</span>
                <span className="notif-body">
                  <span>{n.body}</span>
                  <time className="notif-time" dateTime={n.created_at}>{timeAgo(n.created_at)}</time>
                </span>
              </>
            );
            return (
              <li key={n.id} className={n.read ? 'notif' : 'notif is-unread'}>
                {n.link ? (
                  <Link href={n.link} className="notif-link">{inner}</Link>
                ) : (
                  <div className="notif-link">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
