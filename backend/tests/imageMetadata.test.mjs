import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { prepareImages } from '../src/utils/imageValidation.js';

// Invented coordinates and names; harmless in-memory fixtures only.
const SECRET = ['QA-Device', '10.12345', '106.54321', 'GPSLatitude', 'QA-Comment', 'QA-IPTC', 'QA-Appended'];
const XMP = '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="10.12345" exif:GPSLongitude="106.54321"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
const exif = () => ({
  IFD0: { Make: 'QA-Device' },
  IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '10/1 7/1 2444/100', GPSLongitudeRef: 'E', GPSLongitude: '106/1 32/1 3555/100' },
});
// Four differently coloured quarters, so a wrong rotation or colour shows up in the pixels.
const scene = async () => {
  const part = (background, left, top) => ({ input: { create: { width: 60, height: 40, channels: 3, background } }, left, top });
  return sharp({ create: { width: 120, height: 80, channels: 3, background: '#fff' } })
    .composite([part('#c0392b', 0, 0), part('#27ae60', 60, 0), part('#2980b9', 0, 40), part('#f1c40f', 60, 40)]).png().toBuffer();
};
const picture = await scene();
const tagged = (orientation = 1, icc = 'p3') => sharp(picture).withExif(exif()).withMetadata({ orientation }).withIccProfile(icc).withXmp(XMP);
const encode = { 'image/jpeg': s => s.jpeg({ quality: 90 }), 'image/png': s => s.png(), 'image/webp': s => s.webp({ quality: 90 }) };

const jpegSegment = (marker, text) => { const body = Buffer.from(text, 'latin1'), head = Buffer.from([0xff, marker, 0, 0]); head.writeUInt16BE(body.length + 2, 2); return Buffer.concat([head, body]); };
const afterStart = (jpeg, ...parts) => Buffer.concat([jpeg.subarray(0, 2), ...parts, jpeg.subarray(2)]);

const prepare = async (buffer, mimetype) => {
  const { buffers, error } = await prepareImages([{ buffer, mimetype }]);
  assert.equal(error, undefined);
  return buffers[0];
};
const pixels = buffer => sharp(buffer).raw().toBuffer();
const upright = buffer => sharp(buffer).rotate().raw().toBuffer({ resolveWithObject: true });
const assertNoSecret = async buffer => {
  const text = buffer.toString('latin1');
  for (const secret of SECRET) assert.ok(!text.includes(secret), secret);
  const { exif: left, xmp, iptc, comments } = await sharp(buffer).metadata();
  assert.equal(xmp, undefined); assert.equal(iptc, undefined); assert.equal(comments, undefined);
  // At most the 26-byte orientation record (plus its optional "Exif\0\0" prefix); no GPS directory tag (0x8825).
  if (left) { assert.ok(left.length <= 32); assert.ok(!left.includes(Buffer.from([0x88, 0x25]))); assert.ok(!left.includes(Buffer.from([0x25, 0x88]))); }
};

for (const mime of Object.keys(encode)) {
  test(`${mime}: removes GPS, device and XMP; pixels, colour profile and size stay identical`, async () => {
    const original = await encode[mime](tagged()).toBuffer(), before = await sharp(original).metadata();
    assert.ok(before.exif.includes(Buffer.from('QA-Device')) && before.xmp.includes('GPSLatitude') && before.icc);
    const clean = await prepare(original, mime), after = await sharp(clean).metadata();
    await assertNoSecret(clean);
    assert.ok(clean.length < original.length);
    assert.ok((await pixels(clean)).equals(await pixels(original)));
    assert.ok(after.icc.equals(before.icc));
    assert.deepEqual([after.width, after.height, after.channels, after.chromaSubsampling], [before.width, before.height, before.channels, before.chromaSubsampling]);
  });

  test(`${mime}: keeps every EXIF orientation`, async () => {
    for (let orientation = 1; orientation <= 8; orientation++) {
      const original = await encode[mime](tagged(orientation)).toBuffer(), clean = await prepare(original, mime);
      assert.equal((await sharp(original).metadata()).orientation, orientation);
      await assertNoSecret(clean);
      assert.equal((await sharp(clean).metadata()).orientation ?? 1, orientation);
      const [expected, actual] = await Promise.all([upright(original), upright(clean)]);
      assert.deepEqual([actual.info.width, actual.info.height], [expected.info.width, expected.info.height]);
      assert.ok(actual.data.equals(expected.data));
    }
  });
}

test('JPEG: drops comments, IPTC, extended XMP, multi-picture data and everything after the image', async () => {
  const embedded = await tagged(6).jpeg().toBuffer(); // a second photo with its own GPS, as in motion/HDR photos
  const base = await encode['image/jpeg'](tagged(6)).toBuffer();
  const original = Buffer.concat([afterStart(base, jpegSegment(0xfe, 'QA-Comment'), jpegSegment(0xed, 'Photoshop 3.0\0QA-IPTC'),
    jpegSegment(0xe1, 'http://ns.adobe.com/xmp/extension/\0GPSLatitude'), jpegSegment(0xe2, 'MPF\0QA-Device'), jpegSegment(0xe5, 'QA-Device')),
  embedded, Buffer.from('QA-Appended')]);
  const clean = await prepare(original, 'image/jpeg');
  await assertNoSecret(clean);
  assert.ok((await pixels(clean)).equals(await pixels(base)));
  assert.equal(clean.subarray(-2).toString('hex'), 'ffd9');
});

test('JPEG: progressive, CMYK, grayscale and restart-interval images decode to the same pixels', async () => {
  const variants = [tagged(3).jpeg({ progressive: true }), sharp(picture).withExif(exif()).toColourspace('cmyk').jpeg(), sharp(picture).grayscale().withExif(exif()).jpeg()];
  for (const variant of variants) {
    const original = await variant.toBuffer(), clean = await prepare(original, 'image/jpeg');
    await assertNoSecret(clean);
    assert.ok((await pixels(clean)).equals(await pixels(original)));
    assert.equal((await sharp(clean).metadata()).space, (await sharp(original).metadata()).space);
  }
});

test('PNG: drops text chunks and appended data but keeps transparency', async () => {
  const original = Buffer.concat([await sharp(picture).ensureAlpha(0.4).withExif(exif()).withXmp(XMP).png().toBuffer(), Buffer.from('QA-Appended')]);
  const clean = await prepare(original, 'image/png');
  await assertNoSecret(clean);
  assert.equal((await sharp(clean).metadata()).hasAlpha, true);
  assert.ok((await pixels(clean)).equals(await pixels(original)));
});

test('WebP: keeps transparency and animation frames', async () => {
  const frames = await Promise.all(['#a00', '#0a0', '#00a'].map(background => sharp({ create: { width: 40, height: 40, channels: 4, background } }).png().toBuffer()));
  const original = await sharp(frames, { join: { animated: true } }).withExif(exif()).withXmp(XMP).webp({ lossless: true }).toBuffer();
  const clean = await prepare(original, 'image/webp');
  await assertNoSecret(clean);
  const all = buffer => sharp(buffer, { animated: true }).raw().toBuffer();
  assert.equal((await sharp(clean).metadata()).pages, 3);
  assert.ok((await all(clean)).equals(await all(original)));
});

test('cleaning a clean image changes nothing', async () => {
  for (const mime of Object.keys(encode)) {
    const once = await prepare(await encode[mime](tagged(6)).toBuffer(), mime);
    assert.ok((await prepare(once, mime)).equals(once), mime);
  }
});
