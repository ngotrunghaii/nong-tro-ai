export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export function checkImageFile(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.');
  if (file.size === 0) throw new Error('Ảnh rỗng (0 byte). Vui lòng chọn ảnh khác.');
  if (file.size > MAX_IMAGE_SIZE) throw new Error('Mỗi ảnh không được vượt quá 5 MiB (5.242.880 byte).');
}

// Keep the URL only after the browser has decoded the image successfully.
export async function createDiagnosisPreview(file, signal) {
  checkImageFile(file);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const matchesType = file.type === 'image/png' ? signature.startsWith('89504e470d0a1a0a')
    : file.type === 'image/webp' ? signature.startsWith('52494646') && signature.slice(16, 24) === '57454250'
      : signature.startsWith('ffd8ff');
  if (!matchesType) throw new Error('Ảnh bị hỏng hoặc không đọc được. Vui lòng chọn ảnh JPG, PNG hoặc WEBP khác.');
  if (signal?.aborted) throw new DOMException('Image validation cancelled', 'AbortError');
  let abort;
  try {
    const bitmap = await new Promise((resolve, reject) => {
      abort = () => reject(new DOMException('Image validation cancelled', 'AbortError'));
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) { abort(); return; }
      Promise.resolve().then(() => createImageBitmap(file)).then((decoded) => {
        if (signal?.aborted) { decoded.close(); return; }
        resolve(decoded);
      }, () => reject(new Error('Ảnh bị hỏng hoặc không đọc được. Vui lòng chọn ảnh JPG, PNG hoặc WEBP khác.')));
    });
    try {
      if (signal?.aborted) throw new DOMException('Image validation cancelled', 'AbortError');
      if (!bitmap.width || !bitmap.height) throw new Error('Ảnh bị hỏng hoặc không đọc được. Vui lòng chọn ảnh khác.');
      return URL.createObjectURL(file);
    } finally {
      bitmap.close();
    }
  } finally {
    signal?.removeEventListener('abort', abort);
  }
}
