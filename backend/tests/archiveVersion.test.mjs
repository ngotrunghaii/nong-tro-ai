import test from 'node:test';
import assert from 'node:assert/strict';
import { checkArchiveVersion } from '../src/utils/recordVersion.js';

test('a delete is refused when the listed version is out of date', () => {
  assert.equal(checkArchiveVersion({ __v: 2 }, { version: 1 }).statusCode, 409);
  assert.equal(checkArchiveVersion({ __v: 2 }, { version: 2 }), null);
  assert.equal(checkArchiveVersion({ __v: 2 }, { version: 'abc' }).statusCode, 400);
});

test('a client released before the check may still delete', () => {
  for (const body of [undefined, null, {}]) assert.equal(checkArchiveVersion({ __v: 2 }, body), null);
});

test('an old record without a version is written only while it still has none', () => {
  const doc = {};
  assert.equal(checkArchiveVersion(doc, { version: 0 }), null);
  assert.deepEqual(doc.$where, { __v: null });
});
