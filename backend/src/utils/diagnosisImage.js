import { supportedImageMime } from './supportedImageMime.js';
import sharp from 'sharp';
export const MAX_DIAGNOSIS_IMAGE_BYTES = 5 * 1024 * 1024;
export const validateDiagnosisImage = async file => {
  if (!supportedImageMime(file?.buffer) || supportedImageMime(file.buffer) !== file.mimetype) return 'Ảnh không hợp lệ hoặc không giải mã được. Vui lòng chọn JPG, PNG hoặc WEBP.';
  if (file.buffer.length > MAX_DIAGNOSIS_IMAGE_BYTES) return 'Maximum: 5 MiB (5.242.880 byte).';
  try {
    const image = sharp(file.buffer, { failOn: 'warning' });
    const metadata = await image.metadata();
    const mime = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[metadata.format];
    if (!mime || file.mimetype !== mime) return 'Ảnh không hợp lệ hoặc không giải mã được. Vui lòng chọn JPG, PNG hoặc WEBP.';
    // Decode the pixels; a plausible header/container is insufficient.
    await image.stats();
    return null;
  } catch { return 'Ảnh không hợp lệ hoặc không giải mã được. Vui lòng chọn JPG, PNG hoặc WEBP.'; }
};
