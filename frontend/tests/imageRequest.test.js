import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { imageRequestConfig } from '../src/utils/imageRequest.js';

// Same defaults as apiClient; the adapter only captures what would be sent.
const send = async (file) => {
  const client = axios.create({ timeout: 10000, headers: { 'Content-Type': 'application/json' }, adapter: async config => ({ config, data: null, status: 200, headers: {} }) });
  const form = new FormData();
  form.append('areaSize', '1.25');
  if (file) form.append('image', file);
  return (await client.post('/cultivation-areas', form, imageRequestConfig(file))).config;
};

test('an attached image is sent as multipart, not turned into JSON', async () => {
  const file = new File(['fixture'], 'a.jpg', { type: 'image/jpeg' });
  const config = await send(file);
  assert.ok(config.data instanceof FormData);
  assert.equal(config.data.get('image'), file);
  assert.equal(config.data.get('areaSize'), '1.25');
  assert.ok(!/json/.test(config.headers['Content-Type'] || ''));
  assert.equal(config.timeout, 60000);
});

test('several photos get more time, and only their own request', () => {
  assert.deepEqual([1, 3, 5].map(n => imageRequestConfig(true, n).timeout), [60000, 120000, 180000]);
  assert.deepEqual(imageRequestConfig(false, 0), {});
});

test('a form without an image keeps the existing JSON request', async () => {
  const config = await send(null);
  assert.deepEqual(JSON.parse(config.data), { areaSize: '1.25' });
  assert.equal(config.timeout, 10000);
});
