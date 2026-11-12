'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';

// Marks every one of the current user's notifications as read. RLS limits the
// update to their own rows, so there's nothing to scope by hand here.
export async function markAllRead() {
  const { supabase, user } = await requireUser('/notifications');
  await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false);
  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
}
