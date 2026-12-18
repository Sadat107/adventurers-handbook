import { getSupabaseClient, isMockMode } from './client';
import { compressAvatarImage, compressPinImage } from '@/lib/imageCompression';

export const POST_IMAGES_BUCKET = 'post-images';
export const AVATARS_BUCKET = 'avatars';
export const MAX_RAW_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_COMPRESSED_IMAGE_BYTES = 5 * 1024 * 1024;

const MOCK_AVATARS_KEY = 'handbook-mock-avatars';
const signedAvatarCache = new Map<string, { url: string; expiresAt: number }>();

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function getExtensionFromFile(file: File): string {
  switch (file.type) {
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/gif':
      return 'gif';
    case 'image/svg+xml':
      return 'svg';
    default: {
      const fromName = file.name.split('.').pop()?.toLowerCase();
      return fromName && /^[a-z0-9]+$/.test(fromName) ? fromName : 'webp';
    }
  }
}

function readMockAvatars(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MOCK_AVATARS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeMockAvatars(map: Record<string, string>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_AVATARS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getMockAvatarDataUrl(userId: string): string | undefined {
  return readMockAvatars()[userId];
}

export function invalidateAvatarCache(pathOrUserId?: string | null) {
  if (!pathOrUserId) {
    signedAvatarCache.clear();
    return;
  }
  for (const key of Array.from(signedAvatarCache.keys())) {
    if (key === pathOrUserId || key.startsWith(`${pathOrUserId}/`)) {
      signedAvatarCache.delete(key);
    }
  }
}

/**
 * Extracts the exact Supabase Storage object key for `bucket` from either a raw key
 * (`userId/file.webp`) or a full public/signed Supabase Storage URL.
 * Returns `null` for external third-party URLs, `data:`, `blob:`, other buckets, or empty inputs.
 */
export function extractStoragePath(
  urlOrPath: string | null | undefined,
  bucket: string,
): string | null {
  if (!urlOrPath || typeof urlOrPath !== 'string' || !bucket) return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return null;
  }

  const withoutQuery = trimmed.split('?')[0]?.split('#')[0] ?? '';
  if (!withoutQuery) return null;

  const escapedBucket = bucket.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  if (/^https?:\/\//i.test(withoutQuery)) {
    const storageMatch = withoutQuery.match(
      new RegExp(`/storage/v1/object/(?:(?:public|sign|authenticated)/)?${escapedBucket}/(.+)$`),
    );
    if (!storageMatch?.[1]) return null;
    try {
      const decoded = decodeURIComponent(storageMatch[1]).replace(/^\/+/, '');
      return decoded && !decoded.includes('..') ? decoded : null;
    } catch {
      return null;
    }
  }

  if (withoutQuery.includes('://')) {
    return null;
  }

  let relative = withoutQuery.replace(/^\/+/, '');
  if (relative.startsWith(`${bucket}/`)) {
    relative = relative.slice(bucket.length + 1);
  }

  try {
    const decoded = decodeURIComponent(relative).replace(/^\/+/, '');
    return decoded && !decoded.includes('..') ? decoded : null;
  } catch {
    return null;
  }
}

/**
 * Best-effort removal of a Supabase Storage object via `supabase.storage.from(bucket).remove(...)`.
 * Logs a warning on failure without blocking caller workflows.
 */
export async function deleteStorageFile(
  bucket: string,
  urlOrPath: string | null | undefined,
): Promise<void> {
  if (isMockMode) return;
  const path = extractStoragePath(urlOrPath, bucket);
  if (!path) return;

  try {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.storage.from(bucket).remove([path]);
    if (error) {
      console.warn(`[storage] Failed to remove ${bucket}/${path}:`, error.message);
    }
  } catch (err) {
    console.warn(`[storage] Error removing ${bucket}/${path}:`, err);
  }
}

/**
 * Compresses and uploads an image file (up to 25 MB raw, <= 5 MB compressed)
 * to the public `post-images` Supabase Storage bucket, or returns a local preview in Demo Mode.
 */
export async function uploadPostImage(
  file: File,
  userId: string,
): Promise<{ url: string | null; error: Error | null }> {
  if (!file.type.startsWith('image/')) {
    return { url: null, error: new Error('Please choose a valid image file.') };
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    return { url: null, error: new Error('Image must be smaller than 25 MB.') };
  }

  const optimizedFile = await compressPinImage(file);
  if (optimizedFile.size > MAX_COMPRESSED_IMAGE_BYTES) {
    return {
      url: null,
      error: new Error('Compressed image still exceeds 5 MB. Try a slightly smaller photo.'),
    };
  }

  if (isMockMode) {
    try {
      const dataUrl = await fileToDataUrl(optimizedFile);
      return { url: dataUrl, error: null };
    } catch {
      try {
        const objectUrl = URL.createObjectURL(optimizedFile);
        return { url: objectUrl, error: null };
      } catch (err) {
        return { url: null, error: err instanceof Error ? err : new Error('Upload failed') };
      }
    }
  }

  const client = getSupabaseClient()!;
  const ext = getExtensionFromFile(optimizedFile);
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const contentType = optimizedFile.type || 'image/webp';

  const { error: uploadError } = await client.storage
    .from(POST_IMAGES_BUCKET)
    .upload(filePath, optimizedFile, {
      cacheControl: '31536000',
      upsert: false,
      contentType,
    });

  if (uploadError) {
    return { url: null, error: new Error(uploadError.message) };
  }

  const { data } = client.storage.from(POST_IMAGES_BUCKET).getPublicUrl(filePath);
  return { url: data.publicUrl, error: null };
}

/**
 * Compresses and uploads a user avatar into `{userId}/avatar.{ext}` in the private `avatars` bucket,
 * cleaning up any previous avatar object strictly after the profile update succeeds.
 */
export async function uploadProfileAvatar(
  file: File,
  userId: string,
  previousAvatarPath?: string | null,
): Promise<{ path: string | null; previewUrl: string | null; error: Error | null }> {
  if (!file.type.startsWith('image/')) {
    return { path: null, previewUrl: null, error: new Error('Please choose a valid image file.') };
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    return { path: null, previewUrl: null, error: new Error('Image must be smaller than 25 MB.') };
  }

  const optimizedFile = await compressAvatarImage(file);
  if (optimizedFile.size > MAX_COMPRESSED_IMAGE_BYTES) {
    return {
      path: null,
      previewUrl: null,
      error: new Error('Compressed avatar still exceeds 5 MB. Please choose another image.'),
    };
  }

  const ext = getExtensionFromFile(optimizedFile);
  const avatarPath = `${userId}/avatar.${ext}`;
  const contentType = optimizedFile.type || 'image/webp';
  const previewDataUrl = await fileToDataUrl(optimizedFile);

  if (isMockMode) {
    const map = readMockAvatars();
    map[userId] = previewDataUrl;
    writeMockAvatars(map);
    invalidateAvatarCache(userId);
    return { path: avatarPath, previewUrl: previewDataUrl, error: null };
  }

  const client = getSupabaseClient()!;

  const { error: uploadError } = await client.storage
    .from(AVATARS_BUCKET)
    .upload(avatarPath, optimizedFile, {
      cacheControl: '3600',
      upsert: true,
      contentType,
    });

  if (uploadError) {
    return { path: null, previewUrl: null, error: new Error(uploadError.message) };
  }

  invalidateAvatarCache(userId);

  const { error: profileErr } = await client
    .from('profiles')
    .update({
      avatar_path: avatarPath,
      avatar_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (profileErr) {
    if (previousAvatarPath !== avatarPath) {
      await deleteStorageFile(AVATARS_BUCKET, avatarPath);
    }
    return { path: avatarPath, previewUrl: previewDataUrl, error: new Error(profileErr.message) };
  }

  // Delete previous avatar path strictly after profile update succeeds
  if (previousAvatarPath && previousAvatarPath !== avatarPath) {
    await deleteStorageFile(AVATARS_BUCKET, previousAvatarPath);
  }

  const signed = await getSignedAvatarUrl(avatarPath);
  return { path: avatarPath, previewUrl: signed || previewDataUrl, error: null };
}

/**
 * Clears `avatar_path` on the user's profile and removes the stored avatar object(s)
 * from the private `avatars` bucket once the profile update succeeds.
 */
export async function removeProfileAvatar(
  userId: string,
  existingAvatarPath?: string | null,
): Promise<{ error: Error | null }> {
  invalidateAvatarCache(userId);

  if (isMockMode) {
    const map = readMockAvatars();
    delete map[userId];
    writeMockAvatars(map);
    return { error: null };
  }

  const client = getSupabaseClient()!;
  const { error } = await client
    .from('profiles')
    .update({
      avatar_path: null,
      avatar_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    return { error: new Error(error.message) };
  }

  const candidates = existingAvatarPath
    ? [existingAvatarPath]
    : [`${userId}/avatar.webp`, `${userId}/avatar.jpg`, `${userId}/avatar.jpeg`, `${userId}/avatar.png`];

  await Promise.all(candidates.map(path => deleteStorageFile(AVATARS_BUCKET, path)));

  return { error: null };
}

/**
 * Creates a cached signed URL for a private `avatars` bucket object.
 * Callers must only invoke this when avatar visibility permission is verified.
 */
export async function getSignedAvatarUrl(avatarPath: string): Promise<string | undefined> {
  if (!avatarPath) return undefined;

  if (isMockMode) {
    const ownerId = avatarPath.split('/')[0];
    return ownerId ? getMockAvatarDataUrl(ownerId) : undefined;
  }

  const now = Date.now();
  const cached = signedAvatarCache.get(avatarPath);
  if (cached && cached.expiresAt > now) {
    return cached.url;
  }

  const client = getSupabaseClient();
  if (!client) return undefined;

  const { data, error } = await client.storage.from(AVATARS_BUCKET).createSignedUrl(avatarPath, 3600);
  if (error || !data?.signedUrl) {
    return undefined;
  }

  signedAvatarCache.set(avatarPath, {
    url: data.signedUrl,
    expiresAt: now + 10 * 60 * 1000,
  });

  return data.signedUrl;
}
