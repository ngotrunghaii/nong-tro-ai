// Remove metadata (EXIF, GPS, XMP, IPTC, comments, thumbnails, appended data) without re-encoding.
// Compressed pixels are copied byte for byte; only segments known to affect rendering are kept,
// so an unknown or future metadata block is dropped rather than forwarded.

// The one EXIF value that changes how a photo looks.
const orientationTiff = orientation => Buffer.from([
  0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0,
]);
const isRotated = orientation => Number.isInteger(orientation) && orientation >= 2 && orientation <= 8;

/* ── JPEG ── */
const KEPT_APP = { 0xe0: 'JFIF\0', 0xe2: 'ICC_PROFILE\0', 0xee: 'Adobe' };
const isRestart = marker => marker >= 0xd0 && marker <= 0xd7;

const cleanJpeg = (buffer, orientation) => {
  const kept = [buffer.subarray(0, 2)];
  let at = 2, scans = 0, hasJfif = false;
  while (at < buffer.length) {
    if (buffer[at] !== 0xff) return null;
    while (buffer[at] === 0xff) at++; // a marker may be preceded by fill bytes
    const marker = buffer[at++];
    if (marker === 0xd9) { kept.push(Buffer.from([0xff, 0xd9])); break; } // drops anything appended
    if (marker === undefined) break;
    if (marker <= 0x01 || marker === 0xd8 || isRestart(marker) || at + 2 > buffer.length) return null;
    let end = at + buffer.readUInt16BE(at);
    if (end < at + 2 || end > buffer.length) return null;
    if (marker === 0xda) {
      scans++;
      // Entropy-coded data runs until a marker that is neither a stuffed byte nor a restart.
      for (;;) {
        end = buffer.indexOf(0xff, end);
        if (end < 0 || end + 1 >= buffer.length) { end = buffer.length; break; }
        const next = buffer[end + 1];
        if (next === 0 || isRestart(next)) end += 2;
        else if (next === 0xff) end++;
        else break;
      }
    }
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const label = isApp && KEPT_APP[marker];
    if (isApp ? label && buffer.toString('latin1', at + 2, at + 2 + label.length) === label : marker !== 0xfe) {
      kept.push(buffer.subarray(at - 2, end));
      if (marker === 0xe0) hasJfif = true;
    }
    at = end;
  }
  if (isRotated(orientation)) {
    const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), orientationTiff(orientation)]);
    const header = Buffer.from([0xff, 0xe1, 0, body.length + 2]);
    kept.splice(hasJfif ? 2 : 1, 0, header, body);
  }
  return { buffer: Buffer.concat(kept), scans };
};

/* ── PNG ── */
// Critical, colour, transparency and animation chunks. eXIf, tEXt, zTXt, iTXt and tIME are left out.
const KEPT_PNG = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'cICP', 'mDCV', 'cLLI',
  'sBIT', 'bKGD', 'hIST', 'pHYs', 'acTL', 'fcTL', 'fdAT']);

const crc32 = buffer => {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
};
const pngChunk = (type, data) => {
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 'latin1');
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), data.length + 8);
  return chunk;
};

const cleanPng = (buffer, orientation) => {
  const kept = [buffer.subarray(0, 8)];
  let at = 8;
  while (at + 12 <= buffer.length) {
    const end = at + 12 + buffer.readUInt32BE(at);
    if (end > buffer.length) return null;
    const type = buffer.toString('latin1', at + 4, at + 8);
    if (KEPT_PNG.has(type)) kept.push(buffer.subarray(at, end));
    else if (/^[A-Z]/.test(type)) return null; // an unknown critical chunk cannot be skipped
    if (type === 'IHDR' && isRotated(orientation)) kept.push(pngChunk('eXIf', orientationTiff(orientation)));
    at = end;
    if (type === 'IEND') return { buffer: Buffer.concat(kept) };
  }
  return null;
};

/* ── WebP ── */
const KEPT_WEBP = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);
const FRAME_HEADER = 16, FLAG_EXIF = 0x08, FLAG_XMP = 0x04;

const webpChunk = (type, data) => {
  const chunk = Buffer.alloc(8 + data.length + (data.length & 1));
  chunk.write(type, 0, 'latin1');
  chunk.writeUInt32LE(data.length, 4);
  data.copy(chunk, 8);
  return chunk;
};
const keptWebpChunks = (buffer, start, end) => {
  const kept = [];
  for (let at = start; at + 8 <= end;) {
    const type = buffer.toString('latin1', at, at + 4), size = buffer.readUInt32LE(at + 4), dataEnd = at + 8 + size;
    if (dataEnd > end) return null;
    const data = buffer.subarray(at + 8, dataEnd);
    if (type === 'ANMF') { // a frame holds its own list of chunks
      const frame = keptWebpChunks(data, FRAME_HEADER, data.length);
      if (!frame) return null;
      kept.push({ type, data: Buffer.concat([data.subarray(0, FRAME_HEADER), ...frame.map(x => webpChunk(x.type, x.data))]) });
    } else if (KEPT_WEBP.has(type)) kept.push({ type, data });
    at = dataEnd + (size & 1);
  }
  return kept;
};

const cleanWebp = (buffer, orientation) => {
  const end = 8 + buffer.readUInt32LE(4);
  const kept = end <= buffer.length && keptWebpChunks(buffer, 12, end);
  if (!kept) return null;
  const extended = kept.find(chunk => chunk.type === 'VP8X');
  if (extended) {
    extended.data = Buffer.from(extended.data);
    extended.data[0] &= ~(FLAG_EXIF | FLAG_XMP);
    if (isRotated(orientation)) {
      extended.data[0] |= FLAG_EXIF;
      kept.push({ type: 'EXIF', data: orientationTiff(orientation) });
    }
  }
  const body = Buffer.concat(kept.map(chunk => webpChunk(chunk.type, chunk.data)));
  const header = Buffer.from(buffer.subarray(0, 12));
  header.writeUInt32LE(body.length + 4, 4);
  return { buffer: Buffer.concat([header, body]) };
};

const CLEANERS = { 'image/jpeg': cleanJpeg, 'image/png': cleanPng, 'image/webp': cleanWebp };

/**
 * @param {number} [orientation] EXIF orientation of the original, kept so the photo stays upright
 * @returns {{ buffer: Buffer, scans?: number } | null} null when the container is malformed
 */
export const stripImageMetadata = (buffer, mime, orientation) => CLEANERS[mime](buffer, orientation);
