import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// The confirmation email link lands here
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/dashboard`);
  }
  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent('That link has expired. Log in, or sign up again.')}`
  );
}
