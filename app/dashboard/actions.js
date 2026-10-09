'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';

export async function updateProfile(formData) {
  const { supabase, user } = await requireUser('/dashboard');
  const full_name = String(formData.get('full_name') || '').trim().slice(0, 80);
  const suburb = String(formData.get('suburb') || '').trim().slice(0, 60);
  const bio = String(formData.get('bio') || '').trim().slice(0, 1000);
  if (full_name.length < 2) redirect(`/dashboard?error=${encodeURIComponent('Enter your name.')}`);

  const { error } = await supabase.from('profiles').update({ full_name, suburb, bio }).eq('id', user.id);
  if (error) redirect(`/dashboard?error=${encodeURIComponent('Your profile could not be saved.')}`);
  revalidatePath('/dashboard');
  redirect('/dashboard?saved=1');
}
