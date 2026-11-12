import { createAdminClient } from '@/lib/supabase/admin';

// Records an in-app notification (the header bell). Written with the service
// role, so it works no matter who triggered the event. Never throws — a
// notification failing must not break the action that caused it.
export async function createNotification(admin, { user_id, type, body, link }) {
  if (!user_id) return;
  try {
    const client = admin || createAdminClient();
    await client.from('notifications').insert({ user_id, type, body, link: link || null });
  } catch (e) {
    console.error('createNotification failed', e);
  }
}
