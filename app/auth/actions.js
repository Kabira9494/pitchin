'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site';

const enc = encodeURIComponent;

function safeNext(value) {
  const next = String(value || '/');
  return next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export async function signIn(formData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const next = safeNext(formData.get('next'));

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/login?error=${enc('That email and password do not match. Try again.')}&next=${enc(next)}`);
  redirect(next);
}

export async function signUp(formData) {
  const full_name = String(formData.get('full_name') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  if (full_name.length < 2) redirect(`/signup?error=${enc('Enter your name.')}`);
  if (password.length < 8) redirect(`/signup?error=${enc('Use a password with at least 8 characters.')}`);

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name }, emailRedirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error) redirect(`/signup?error=${enc(error.message)}`);

  if (!data.session) {
    redirect(`/login?notice=${enc('Check your email and click the link to confirm your account.')}`);
  }
  redirect('/dashboard');
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/');
}
