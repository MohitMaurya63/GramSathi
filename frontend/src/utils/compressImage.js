import imageCompression from 'browser-image-compression';

/**
 * Compress phone camera images before upload (~350KB, max 1280px).
 * Non-image files (e.g. PDFs) or failed compressions fall back to the original File.
 */
export async function compressImageFile(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) return file;
  if (file.size <= 300 * 1024) return file; // Already small enough
  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.35,
      maxWidthOrHeight: 1280,
      useWebWorker: true,
    });
    return compressed || file;
  } catch {
    return file;
  }
}
