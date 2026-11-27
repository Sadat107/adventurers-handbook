import { getSupabaseClient, isMockMode } from './client';

export const POST_IMAGES_BUCKET = 'post-images';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image file to the public `post-images` Supabase Storage bucket.
 * Falls back to a local DataURL preview when running in Demo / Mock Mode.
 */
export async function uploadPostImage(
  file: File,
  userId: string,
): Promise<{ url: string | null; error: Error | null }> {
  if (!file.type.startsWith('image/')) {
    return { url: null, error: new Error('Please choose a valid image file.') };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { url: null, error: new Error('Image must be smaller than 5 MB.') };
  }

  if (isMockMode) {
    try {
      const dataUrl = await fileToDataUrl(file);
      return { url: dataUrl, error: null };
    } catch {
      try {
        const objectUrl = URL.createObjectURL(file);
        return { url: objectUrl, error: null };
      } catch (err) {
        return { url: null, error: err instanceof Error ? err : new Error('Upload failed') };
      }
    }
  }

  const client = getSupabaseClient()!;
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(POST_IMAGES_BUCKET)
    .upload(filePath, file, { cacheControl: '3600', upsert: false });

  if (uploadError) {
    return { url: null, error: new Error(uploadError.message) };
  }

  const { data } = client.storage.from(POST_IMAGES_BUCKET).getPublicUrl(filePath);
  return { url: data.publicUrl, error: null };
}
