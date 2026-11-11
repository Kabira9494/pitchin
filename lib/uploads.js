import { createAdminClient } from '@/lib/supabase/admin';

// Uploads an image to the public "uploads" storage bucket and returns its URL.
// Writes go through the service-role client, so no storage policies are needed;
// the bucket is public-read so the URLs work for everyone.
const BUCKET = 'uploads';
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export class UploadError extends Error {}

export async function uploadImage(folder, file) {
  // An empty file input comes through as a zero-byte file — just skip it.
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) return null;
  if (!EXT[file.type]) throw new UploadError('Photos must be JPG, PNG or WebP.');
  if (file.size > MAX_BYTES) throw new UploadError('Each photo must be under 5 MB.');

  const admin = createAdminClient();
  const bytes = Buffer.from(await file.arrayBuffer());
  const path = `${folder}/${crypto.randomUUID()}.${EXT[file.type]}`;

  const { error } = await admin.storage.from(BUCKET).upload(path, bytes, { contentType: file.type, upsert: false });
  if (error) throw new UploadError('That photo could not be uploaded. Please try again.');

  return admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
