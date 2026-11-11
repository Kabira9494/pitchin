'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { uploadImage } from '@/lib/uploads';

export async function updateProfile(formData) {
  const { supabase, user } = await requireUser('/dashboard');
  const full_name = String(formData.get('full_name') || '').trim().slice(0, 80);
  const suburb = String(formData.get('suburb') || '').trim().slice(0, 60);
  const bio = String(formData.get('bio') || '').trim().slice(0, 1000);
  if (full_name.length < 2) redirect(`/dashboard?error=${encodeURIComponent('Enter your name.')}`);

  const patch = { full_name, suburb, bio };
  try {
    const avatarUrl = await uploadImage(`avatars/${user.id}`, formData.get('avatar'));
    if (avatarUrl) patch.avatar_url = avatarUrl;
  } catch (e) {
    redirect(`/dashboard?error=${encodeURIComponent(e.message || 'Your photo could not be uploaded.')}`);
  }

  const { error } = await supabase.from('profiles').update(patch).eq('id', user.id);
  if (error) redirect(`/dashboard?error=${encodeURIComponent('Your profile could not be saved.')}`);
  revalidatePath('/dashboard');
  redirect('/dashboard?saved=1');
}
