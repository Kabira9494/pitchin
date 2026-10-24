import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// cache() means the header and the page share one login check per page load,
// instead of each asking Supabase separately.
export const getUser = cache(async () => {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});

export async function requireUser(next = '/') {
  const result = await getUser();
  if (!result.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return result;
}
