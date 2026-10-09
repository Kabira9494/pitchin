import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function getUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function requireUser(next = '/') {
  const result = await getUser();
  if (!result.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return result;
}
