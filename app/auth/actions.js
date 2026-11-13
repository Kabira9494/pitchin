'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site';

const enc = encodeURIComponent;

function safeNext(value) {
  const next = String(value || '/');
  return next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

function callbackUrl(next) {
  return `${siteUrl()}/auth/callback?next=${enc(next)}`;
}

export async function signIn(formData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const next = safeNext(formData.get('next'));

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const back = `&next=${enc(next)}&email=${enc(email)}`;
    if (/confirm/i.test(error.message)) {
      redirect(`/login?unconfirmed=1&error=${enc('Your email address isn’t confirmed yet. Open the link we emailed you (check your spam folder too), or send a new one below.')}${back}`);
    }
    redirect(`/login?error=${enc('That email and password don’t match. Check them and try again.')}${back}`);
  }
  redirect(next);
}

export async function resendConfirmation(formData) {
  const email = String(formData.get('email') || '').trim();
  const next = safeNext(formData.get('next'));
  const supabase = createClient();
  const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: callbackUrl(next) } });
  if (error) {
    redirect(`/login?unconfirmed=1&email=${enc(email)}&next=${enc(next)}&error=${enc('We couldn’t send the email right now. Wait a few minutes and try again.')}`);
  }
  redirect(`/login?email=${enc(email)}&next=${enc(next)}&notice=${enc('Sent. Check your inbox for the confirmation link.')}`);
}

export async function signUp(formData) {
  const full_name = String(formData.get('full_name') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const next = safeNext(formData.get('next') || '/dashboard');
  const back = `&next=${enc(next)}&email=${enc(email)}&name=${enc(full_name)}`;

  if (full_name.length < 2) redirect(`/signup?error=${enc('Enter your name.')}${back}`);
  if (password.length < 8) redirect(`/signup?error=${enc('Use a password with at least 8 characters.')}${back}`);

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name }, emailRedirectTo: callbackUrl(next) },
  });

  if (error) {
    let message = 'Your account couldn’t be created. Please try again.';
    if (/registered|exists/i.test(error.message)) message = 'There’s already an account with this email. Log in instead.';
    else if (/rate limit|too many/i.test(error.message)) message = 'Lots of people are signing up right now. Please try again in a few minutes.';
    else if (/password/i.test(error.message)) message = error.message;
    else if (/email/i.test(error.message)) message = 'That email address doesn’t look right. Check it and try again.';
    redirect(`/signup?error=${enc(message)}${back}`);
  }

  // Supabase returns a user with no identities when the email is already taken.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    redirect(`/login?email=${enc(email)}&next=${enc(next)}&error=${enc('There’s already an account with this email. Log in below.')}`);
  }

  if (!data.session) {
    redirect(`/login?email=${enc(email)}&next=${enc(next)}&unconfirmed=1&notice=${enc('Almost done. We’ve emailed you a link to confirm your account. Open it, then you can post jobs.')}`);
  }
  redirect(next);
}

export async function requestPasswordReset(formData) {
  const email = String(formData.get('email') || '').trim();
  const supabase = createClient();
  // Supabase emails a recovery link. It lands on /auth/callback (same handler as
  // the signup confirmation), which swaps the code for a session and sends them
  // to /reset-password to choose a new one.
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: callbackUrl('/reset-password') });
  // Always report success, so the page never reveals which emails have accounts.
  redirect(`/forgot-password?sent=1`);
}

export async function updatePassword(formData) {
  const password = String(formData.get('password') || '');
  if (password.length < 8) {
    redirect(`/reset-password?error=${enc('Use a password with at least 8 characters.')}`);
  }
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/reset-password?error=${enc('Your reset link has expired or was already used. Ask for a new one.')}`);
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect(`/reset-password?error=${enc('That didn’t work. Your link may have expired — ask for a new one.')}`);
  }
  redirect(`/dashboard?pw=1`);
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/');
}
