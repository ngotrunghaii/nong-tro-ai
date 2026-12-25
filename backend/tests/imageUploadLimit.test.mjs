import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { IMAGE_UPLOAD_LIMIT, limitImageUploads } from '../src/middlewares/imageUploadLimit.js';

const MB = 1024 * 1024;
const send = (user, bytes, maxFiles = 5, multipart = true) => {
  const req = { user: { _id: user }, headers: bytes === undefined ? {} : { 'content-length': String(bytes) }, is: () => multipart };
  const res = Object.assign(new EventEmitter(), {
    set() { return this; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; },
  });
  let passed = false;
  limitImageUploads(maxFiles)(req, res, () => { passed = true; });
  return { req, res, passed, end: () => res.emit('close') };
};

test('limits parallel uploads per account and frees the place when a response ends', () => {
  const held = Array.from({ length: IMAGE_UPLOAD_LIMIT.userRequests }, () => send('a', MB));
  const refused = send('a', MB);
  assert.equal(refused.passed, false);
  assert.deepEqual([refused.res.statusCode, refused.res.body.code], [429, 'IMAGE_BUSY']);
  assert.match(refused.res.body.message, /Vui lòng/);
  assert.equal(send('a', MB, 5, false).passed, true, 'JSON requests are not counted');
  held[0].end(); held[0].end(); // closing twice must not free two places
  const next = send('a', MB);
  assert.equal(next.passed, true);
  assert.equal(send('a', MB).passed, false);
  [next, ...held].forEach(upload => upload.end());
});

test('one account cannot hold more than half of the memory', () => {
  const held = [send('a', 25 * MB), send('a', 24 * MB)];
  assert.ok(held.every(upload => upload.passed));
  const refused = send('a', 2 * MB), other = send('b', 25 * MB);
  assert.deepEqual([refused.passed, refused.res.statusCode, other.passed], [false, 429, true]);
  held[0].end();
  const next = send('a', 25 * MB);
  assert.equal(next.passed, true);
  [held[1], other, next].forEach(upload => upload.end());
});

test('bounds the memory of all uploads, counts unknown sizes as the maximum and recovers', () => {
  const held = [];
  for (let i = 0; ; i++) { const upload = send('user' + i); if (!upload.passed) { assert.equal(upload.res.statusCode, 503); break; } held.push(upload); }
  assert.equal(held.length, Math.floor(IMAGE_UPLOAD_LIMIT.totalBytes / (25.5 * MB)));
  held[0].req.releaseImageUpload(); held[0].end();
  const next = send('again');
  assert.equal(next.passed, true);
  assert.equal(send('more').passed, false, 'an early release must not be counted twice');
  [next, ...held].forEach(upload => upload.end());
  assert.equal(send('last', 1).passed, true);
});

test('a client that disconnects during authentication does not keep its reservation', async () => {
  const continued = [];
  const attempt = () => new Promise(resolve => {
    const server = http.createServer((req, res) => {
      Object.assign(req, { user: { _id: 'gone' }, is: () => true }); // Express and `protect` add these
      res.once('close', () => setImmediate(() => {
        limitImageUploads(5)(req, res, () => continued.push(req));
        server.close(resolve);
      }));
      request.destroy(); // only once the server has the request, so the order does not depend on timing
    });
    let request;
    server.listen(0, '127.0.0.1', () => {
      request = http.request({ port: server.address().port, host: '127.0.0.1', method: 'POST', headers: { 'content-length': 25 * MB } });
      request.on('error', () => {});
      request.flushHeaders();
    });
  });
  await attempt();
  await attempt();
  assert.equal(continued.length, 0);
  const next = send('gone', 25 * MB);
  assert.equal(next.passed, true);
  next.end();
});
