import { getSupabaseClient, isMockMode } from './client';

export const POST_IMAGES_BUCKET = 'post-images';
export const AVATARS_BUCKET = 'avatars';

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
 * Compresses an image client-side before storing into the private `avatars` bucket.
 */
async function compressAvatarFile(
  file: File,
): Promise<{ blob: Blob; ext: 'webp' | 'jpg'; dataUrl: string }> {
  if (typeof document === 'undefined') {
    const dataUrl = await fileToDataUrl(file);
    return { blob: file, ext: 'jpg', dataUrl };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const maxDim = 512;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const dataUrl = await fileToDataUrl(file);
      return { blob: file, ext: 'jpg', dataUrl };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(b => resolve(b), 'image/webp', 0.85),
    );
    if (webpBlob && webpBlob.type === 'image/webp') {
      const dataUrl = await fileToDataUrl(webpBlob);
      return { blob: webpBlob, ext: 'webp', dataUrl };
    }

    const jpgBlob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(b => resolve(b), 'image/jpeg', 0.85),
    );
    if (jpgBlob) {
      const dataUrl = await fileToDataUrl(jpgBlob);
      return { blob: jpgBlob, ext: 'jpg', dataUrl };
    }

    const dataUrl = await fileToDataUrl(file);
    return { blob: file, ext: 'jpg', dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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

/**
 * Compresses and uploads a user avatar into `{userId}/avatar.{ext}` in the private `avatars` bucket.
 */
export async function uploadProfileAvatar(
  file: File,
  userId: string,
  previousAvatarPath?: string | null,
): Promise<{ path: string | null; previewUrl: string | null; error: Error | null }> {
  if (!file.type.startsWith('image/')) {
    return { path: null, previewUrl: null, error: new Error('Please choose a valid image file.') };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { path: null, previewUrl: null, error: new Error('Image must be smaller than 10 MB.') };
  }

  const { blob, ext, dataUrl } = await compressAvatarFile(file);
  const avatarPath = `${userId}/avatar.${ext}`;

  if (isMockMode) {
    const map = readMockAvatars();
    map[userId] = dataUrl;
    writeMockAvatars(map);
    invalidateAvatarCache(userId);
    return { path: avatarPath, previewUrl: dataUrl, error: null };
  }

  const client = getSupabaseClient()!;

  if (previousAvatarPath && previousAvatarPath !== avatarPath) {
    await client.storage.from(AVATARS_BUCKET).remove([previousAvatarPath]).catch(() => {});
  }

  const { error: uploadError } = await client.storage.from(AVATARS_BUCKET).upload(avatarPath, blob, {
    cacheControl: '3600',
    upsert: true,
    contentType: blob.type || (ext === 'webp' ? 'image/webp' : 'image/jpeg'),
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
    return { path: avatarPath, previewUrl: dataUrl, error: new Error(profileErr.message) };
  }

  const signed = await getSignedAvatarUrl(avatarPath);
  return { path: avatarPath, previewUrl: signed || dataUrl, error: null };
}

/**
 * Deletes the user's avatar from the private `avatars` bucket and clears `avatar_path`.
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
  const pathsToRemove = Array.from(
    new Set(
      [
        existingAvatarPath,
        `${userId}/avatar.webp`,
        `${userId}/avatar.jpg`,
        `${userId}/avatar.jpeg`,
        `${userId}/avatar.png`,
      ].filter((p): p is string => Boolean(p)),
    ),
  );

  if (pathsToRemove.length > 0) {
    await client.storage.from(AVATARS_BUCKET).remove(pathsToRemove).catch(() => {});
  }

  const { error } = await client
    .from('profiles')
    .update({
      avatar_path: null,
      avatar_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  return { error: error ? new Error(error.message) : null };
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
