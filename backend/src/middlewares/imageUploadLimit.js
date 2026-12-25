// Multer keeps uploads in memory, so bound how much of it all requests of this process may hold.
// Per-file and per-form limits stay with each route's Multer configuration.
// One account may use half of the memory and fewer requests than the decode queue has places, so it cannot block
// everyone else. 10 requests also match the AI quota per window.
export const IMAGE_UPLOAD_LIMIT = Object.freeze({ totalBytes: 100 * 1024 * 1024, userBytes: 50 * 1024 * 1024, userRequests: 10 });
const FORM_OVERHEAD = 512 * 1024;

let heldBytes = 0;
const heldByUser = new Map();

/** Reserve memory for an upload of at most `maxFiles` 5 MiB images. Use after `protect`, before Multer. */
export const limitImageUploads = maxFiles => (req, res, next) => {
  if (!req.is('multipart/form-data')) return next();
  if (res.destroyed) return; // the client left during authentication, so 'close' would never release a reservation
  const maxBytes = maxFiles * 5 * 1024 * 1024 + FORM_OVERHEAD;
  const declared = Number(req.headers['content-length'] ?? NaN);
  const bytes = declared >= 0 ? Math.min(declared, maxBytes) : maxBytes;
  const user = String(req.user._id), current = heldByUser.get(user) ?? { bytes: 0, requests: 0 };

  const refuse = (status, message) => res.set('Retry-After', '10').status(status).json({ success: false, code: 'IMAGE_BUSY', message });
  if (current.requests >= IMAGE_UPLOAD_LIMIT.userRequests || current.bytes + bytes > IMAGE_UPLOAD_LIMIT.userBytes) return refuse(429, 'Bạn đang tải lên nhiều ảnh cùng lúc. Vui lòng chờ lượt trước hoàn tất rồi thử lại.');
  if (heldBytes + bytes > IMAGE_UPLOAD_LIMIT.totalBytes) return refuse(503, 'Hệ thống đang nhận nhiều ảnh. Vui lòng thử lại sau ít phút.');

  heldBytes += bytes;
  current.bytes += bytes; current.requests++;
  heldByUser.set(user, current);
  let released = false;
  // A long request calls this once its images are no longer in memory; otherwise it runs when the response ends.
  req.releaseImageUpload = () => {
    if (released) return;
    released = true;
    heldBytes -= bytes;
    current.bytes -= bytes;
    if (!--current.requests) heldByUser.delete(user);
  };
  res.once('close', req.releaseImageUpload);
  next();
};
