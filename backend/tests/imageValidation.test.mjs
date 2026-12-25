import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { IMAGE_QUEUE, MAX_IMAGE_BYTES, prepareImages } from '../src/utils/imageValidation.js';

const validateImageFiles = async files => (await prepareImages(files)).error ?? null;

// Harmless in-memory fixtures only; nothing is written, uploaded or executed.
const canvas = (width = 320, height = 240) => sharp({ create: { width, height, channels: 3, background: '#4a7c2f' } });
const [jpeg, png, webp, gif] = await Promise.all([
  canvas().jpeg().toBuffer(), canvas().png().toBuffer(), canvas().webp().toBuffer(), canvas().gif().toBuffer(),
]);
const file = (buffer, mimetype) => ({ buffer, mimetype, size: buffer.length });
const half = buffer => buffer.subarray(0, buffer.length >> 1);
const check = (buffer, mimetype) => validateImageFiles([file(buffer, mimetype)]);

test('accepts real JPEG, PNG and WebP images', async () => {
  assert.equal(await validateImageFiles([file(jpeg, 'image/jpeg'), file(png, 'image/png'), file(webp, 'image/webp')]), null);
});

test('accepts a rotated 12 MP phone photo with EXIF and leaves its bytes unchanged', async () => {
  const photo = await canvas(4032, 3024).withExif({ IFD0: { Model: 'QA', Orientation: '6' } }).jpeg().toBuffer();
  const before = Buffer.from(photo);
  assert.equal(await check(photo, 'image/jpeg'), null);
  assert.ok(photo.equals(before));
});

test('accepts the harmless scan header written by some phone cameras', async () => {
  const photo = Buffer.from(jpeg), scan = photo.indexOf(Buffer.from([0xff, 0xda]));
  photo[scan + photo.readUInt16BE(scan + 2)] = 0;
  await assert.rejects(sharp(photo, { failOn: 'warning' }).stats(), /Invalid SOS parameters/);
  assert.equal(await check(photo, 'image/jpeg'), null);
});

test('rejects files that are not a supported image', async () => {
  const text = value => Buffer.from(value);
  for (const buffer of [text('van ban vo hai'), text('<!doctype html><p>QA</p>'), text('%PDF-1.4 QA'),
    text('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'), gif]) {
    assert.match(await check(buffer, 'image/png'), /không hợp lệ/);
  }
});

test('rejects a real image declared as another format', async () => {
  assert.match(await check(jpeg, 'image/png'), /không khớp/);
});

test('rejects damaged, header-only and empty files', async () => {
  const damaged = Buffer.from(png); damaged[damaged.length >> 1] ^= 0xff;
  for (const [buffer, mime] of [[half(jpeg), 'image/jpeg'], [half(png), 'image/png'], [half(webp), 'image/webp'],
    [damaged, 'image/png'], [png.subarray(0, 8), 'image/png']]) assert.match(await check(buffer, mime), /bị hỏng/);
  assert.match(await check(Buffer.alloc(0), 'image/png'), /rỗng/);
});

test('enforces the inclusive 5 MiB limit and the pixel limit', async () => {
  const padded = size => Buffer.concat([jpeg, Buffer.alloc(size - jpeg.length)]);
  assert.equal(await check(padded(MAX_IMAGE_BYTES), 'image/jpeg'), null);
  assert.match(await check(padded(MAX_IMAGE_BYTES + 1), 'image/jpeg'), /vượt quá 5MB/);
  const huge = Buffer.from(png); huge.writeUInt32BE(20000, 16); huge.writeUInt32BE(20000, 20);
  assert.notEqual(await check(huge, 'image/png'), null);
});

test('names the position of the first bad image in a mixed selection', async () => {
  const good = file(jpeg, 'image/jpeg');
  assert.match(await validateImageFiles([good, file(half(png), 'image/png'), good]), /^Ảnh thứ 2: /);
});

test('limits whole-image formats to 52 MP and line-by-line formats to 120 MP', async () => {
  // For PNG a changed header is enough: it is read before any pixel.
  const pngHeader = (width, height, interlace) => {
    const image = Buffer.from(png); image.writeUInt32BE(width, 16); image.writeUInt32BE(height, 20); image[28] = interlace; return image;
  };
  assert.match(await check(pngHeader(12000, 10001, 0), 'image/png'), /tối đa 120 triệu/);
  assert.match(await check(pngHeader(8000, 6501, 1), 'image/png'), /tối đa 52 triệu/);
  assert.doesNotMatch(await check(pngHeader(8192, 6144, 1), 'image/png'), /triệu/);
  const webpOver = await canvas(8000, 6501).webp({ effort: 0, quality: 1 }).toBuffer();
  assert.match(await check(webpOver, 'image/webp'), /tối đa 52 triệu/);
});

test('rejects a JPEG with far more scans than any photo', async () => {
  const progressive = await canvas().jpeg({ progressive: true }).toBuffer();
  assert.equal(await check(progressive, 'image/jpeg'), null);
  const scan = progressive.subarray(progressive.lastIndexOf(Buffer.from([0xff, 0xda])), -2);
  const many = Buffer.concat([progressive.subarray(0, -2), ...Array(100).fill(scan), progressive.subarray(-2)]);
  assert.match(await check(many, 'image/jpeg'), /quá phức tạp/);
});

test('refuses new work once the decode queue is full, then recovers', async () => {
  const total = IMAGE_QUEUE.active + IMAGE_QUEUE.waiting;
  const results = await Promise.all(Array.from({ length: total + 5 }, () => prepareImages([file(jpeg, 'image/jpeg')])));
  assert.equal(results.filter(result => result.buffers).length, total);
  const refused = results.filter(result => result.error);
  assert.equal(refused.length, 5);
  for (const result of refused) assert.deepEqual([result.status, result.code], [503, 'IMAGE_BUSY']);
  assert.equal(await check(jpeg, 'image/jpeg'), null);
});

test('a failed image frees its place in the queue', async () => {
  for (let i = 0; i < IMAGE_QUEUE.waiting + 3; i++) assert.match(await check(half(jpeg), 'image/jpeg'), /bị hỏng/);
  assert.equal(await check(jpeg, 'image/jpeg'), null);
});
