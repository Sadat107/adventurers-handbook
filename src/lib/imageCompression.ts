// Zero-dependency client-side WebP image compression using native Canvas / ImageBitmap APIs

export interface CompressionPreset {
  maxWidth: number;
  maxHeight: number;
  primaryQuality: number;
  fallbackQuality: number;
  softMaxBytes: number;
  skipMaxBytes: number;
}

export const PIN_COMPRESSION_PRESET: CompressionPreset = {
  maxWidth: 1600,
  maxHeight: 3200,
  primaryQuality: 0.82,
  fallbackQuality: 0.7,
  softMaxBytes: 450 * 1024,
  skipMaxBytes: 120 * 1024,
};

export const AVATAR_COMPRESSION_PRESET: CompressionPreset = {
  maxWidth: 512,
  maxHeight: 512,
  primaryQuality: 0.8,
  fallbackQuality: 0.68,
  softMaxBytes: 120 * 1024,
  skipMaxBytes: 40 * 1024,
};

interface DecodedImageSource {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}

async function decodeImageSource(file: File): Promise<DecodedImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => {
          try {
            bitmap.close();
          } catch {
            // Ignore already-closed bitmap
          }
        },
      };
    } catch {
      // Fall back to HTMLImageElement decoding
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image file'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise(resolve => {
    try {
      canvas.toBlob(blob => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

async function encodeCanvasWithFallback(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob | null> {
  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  if (webpBlob && webpBlob.type === 'image/webp') {
    return webpBlob;
  }
  return canvasToBlob(canvas, 'image/jpeg', quality);
}

function replaceFileExtension(originalName: string, mimeType: string): string {
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const base = originalName.replace(/\.[^/.]+$/, '').trim() || 'image';
  return `${base}.${ext}`;
}

async function compressWithPreset(file: File, preset: CompressionPreset): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }
  if (!file.type.startsWith('image/')) {
    return file;
  }
  // Preserve animated GIFs and vector SVGs untouched
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  let source: DecodedImageSource | null = null;
  try {
    source = await decodeImageSource(file);
    const origWidth = source.width;
    const origHeight = source.height;
    if (origWidth <= 0 || origHeight <= 0) {
      return file;
    }

    const exceedsDimensions = origWidth > preset.maxWidth || origHeight > preset.maxHeight;

    // Skip re-encoding small, already-optimized WebP files
    if (file.type === 'image/webp' && !exceedsDimensions && file.size <= preset.skipMaxBytes) {
      return file;
    }

    const scale = Math.min(1, preset.maxWidth / origWidth, preset.maxHeight / origHeight);
    const targetWidth = Math.max(1, Math.round(origWidth * scale));
    const targetHeight = Math.max(1, Math.round(origHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    source.draw(ctx, targetWidth, targetHeight);

    let bestBlob = await encodeCanvasWithFallback(canvas, preset.primaryQuality);
    if (bestBlob && bestBlob.size > preset.softMaxBytes) {
      const retryBlob = await encodeCanvasWithFallback(canvas, preset.fallbackQuality);
      if (retryBlob && retryBlob.size < bestBlob.size) {
        bestBlob = retryBlob;
      }
    }

    if (!bestBlob) {
      return file;
    }

    if (bestBlob.size < file.size || exceedsDimensions) {
      const outputMime = bestBlob.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const nextName = replaceFileExtension(file.name, outputMime);
      return new File([bestBlob], nextName, {
        type: outputMime,
        lastModified: Date.now(),
      });
    }

    return file;
  } catch {
    return file;
  } finally {
    source?.cleanup();
  }
}

/**
 * Compresses Pin / Hybrid images to WebP while preserving sharp tall vertical pins (up to 1600x3200).
 */
export function compressPinImage(file: File): Promise<File> {
  return compressWithPreset(file, PIN_COMPRESSION_PRESET);
}

/**
 * Compresses profile avatar images to WebP within 512x512.
 */
export function compressAvatarImage(file: File): Promise<File> {
  return compressWithPreset(file, AVATAR_COMPRESSION_PRESET);
}
