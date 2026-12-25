import sharp from 'sharp';
import { supportedImageMime } from './supportedImageMime.js';
import { stripImageMetadata } from './imageMetadata.js';

// Each upload is decoded once, so caching cannot help. The cache also keeps finished progressive-JPEG
// decoders alive, which let memory grow with every image despite the queue below.
sharp.cache(false);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// Baseline JPEG and plain PNG are decoded line by line, so even a 108 MP phone photo needs little memory.
export const MAX_IMAGE_PIXELS = 120_000_000;
// WebP, progressive JPEG and interlaced PNG are held in memory as a whole. 52 MP covers 48-50 MP phone cameras.
export const MAX_BUFFERED_IMAGE_PIXELS = 52_000_000;
// Real progressive photos have about 10 scans. Each extra scan costs a full pass but adds only a few bytes.
const MAX_JPEG_SCANS = 100;

const FORMAT_MIME = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const invalid = message => ({ error: message, status: 400, code: 'INVALID_IMAGE' });
const UNREADABLE = invalid('Định dạng tệp ảnh không hợp lệ hoặc bị hỏng. Vui lòng chọn ảnh JPG, PNG hoặc WEBP khác.');
const BUSY = { error: 'Hệ thống đang xử lý nhiều ảnh. Vui lòng thử lại sau ít phút.', status: 503, code: 'IMAGE_BUSY' };

/* ── Decode queue, shared by every upload flow of this process ── */
export const IMAGE_QUEUE = Object.freeze({ active: 1, waiting: 20, waitMs: 15000 });
let active = 0;
const waiting = [];

const takeTurn = () => new Promise(resolve => {
  if (active < IMAGE_QUEUE.active) { active++; resolve(true); return; }
  if (waiting.length >= IMAGE_QUEUE.waiting) { resolve(false); return; }
  const entry = { resolve };
  entry.timer = setTimeout(() => { waiting.splice(waiting.indexOf(entry), 1); resolve(false); }, IMAGE_QUEUE.waitMs);
  waiting.push(entry);
});
const endTurn = () => {
  const next = waiting.shift();
  if (!next) { active--; return; }
  clearTimeout(next.timer);
  next.resolve(true); // the turn passes on directly, so `active` does not change
};

// Decode every pixel but keep a single one, so ordinary photos never sit in memory uncompressed.
// Sharp cannot interrupt a running decode (its timeout() has no effect here), so the byte, pixel and scan
// limits are what bound the time.
const decode = (buffer, failOn) => sharp(buffer, { failOn, limitInputPixels: MAX_IMAGE_PIXELS, sequentialRead: true })
  .resize(1, 1, { fit: 'fill', fastShrinkOnLoad: false }).raw().toBuffer();

const inspect = async (buffer, mime) => {
  try {
    const { format, width, height, orientation, isProgressive } =
      await sharp(buffer, { failOn: 'none', limitInputPixels: false }).metadata();
    if (FORMAT_MIME[format] !== mime) return UNREADABLE;
    const clean = stripImageMetadata(buffer, mime, orientation);
    if (!clean) return UNREADABLE;
    const buffered = mime === 'image/webp' || isProgressive || clean.scans > 1;
    const limit = buffered ? MAX_BUFFERED_IMAGE_PIXELS : MAX_IMAGE_PIXELS;
    if (width * height > limit) {
      return invalid(`Kích thước ảnh quá lớn (loại ảnh này tối đa ${limit / 1_000_000} triệu điểm ảnh). Vui lòng chọn ảnh nhỏ hơn.`);
    }
    if (clean.scans > MAX_JPEG_SCANS) return invalid('Ảnh có cấu trúc quá phức tạp để xử lý. Vui lòng chọn ảnh khác.');
    // Check the cleaned bytes: they are what storage and the AI service receive.
    try {
      await decode(clean.buffer, 'warning');
    } catch (error) {
      // Some phone cameras write this harmless header value; every decoder still reads the whole photo.
      if (!/Invalid SOS parameters for sequential JPEG/.test(error.message)) throw error;
      await decode(clean.buffer, 'error');
    }
    return { buffer: clean.buffer };
  } catch {
    return UNREADABLE;
  }
};

const prepareImage = async file => {
  const buffer = file?.buffer;
  if (!Buffer.isBuffer(buffer) || !buffer.length) return invalid('Ảnh rỗng (0 byte). Vui lòng chọn ảnh khác.');
  if (buffer.length > MAX_IMAGE_BYTES) return invalid('Ảnh vượt quá 5MB. Vui lòng chọn ảnh nhỏ hơn.');
  // Must run before Sharp, which also opens SVG, GIF and TIFF.
  const mime = supportedImageMime(buffer);
  if (!mime) return UNREADABLE;
  if (mime !== file.mimetype) return invalid('Nội dung ảnh không khớp với định dạng của tệp. Vui lòng chọn ảnh khác.');
  if (!await takeTurn()) return BUSY;
  try {
    return await inspect(buffer, mime);
  } finally {
    endTurn();
  }
};

/**
 * Check uploaded files and remove their metadata. Call before any upload and send only `buffers`.
 * @returns {Promise<{ buffers: Buffer[] } | { error: string, status: number, code: string }>}
 *   the Vietnamese error of the first unusable image, or every cleaned image in order
 */
export const prepareImages = async files => {
  const buffers = [];
  for (const [index, file] of files.entries()) {
    const result = await prepareImage(file);
    if (result.error) {
      return files.length > 1 && result !== BUSY ? { ...result, error: `Ảnh thứ ${index + 1}: ${result.error}` } : result;
    }
    buffers.push(result.buffer);
  }
  return { buffers };
};
