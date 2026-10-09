import { createClient } from '@supabase/supabase-js';

// Server-only client with full database access. Only use it after you have
// checked in code that the current user is allowed to do the thing.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
