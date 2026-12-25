import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchPattern, searchFilter } from '../src/utils/searchPattern.js';

const finds = (typed, text) => searchPattern(typed).test(text);

test('accents, case, đ and spaces do not matter', () => {
  for (const [typed, text] of [
    ['sau rieng', 'Sầu riêng Ri6'], ['SẦU RIÊNG', 'vườn sau rieng'], ['ca phe', 'Cà phê Robusta'],
    ['dong ruong', 'Đồng ruộng'], ['Đ', 'dong'], ['KHU CANH TAC', 'Khu canh tác A'],
    ['  lua dong  ', 'Lúa   đông xuân'], ['sau', 'Sầu'.normalize('NFD')], ['Sầu'.normalize('NFD'), 'sau'], ['2026', 'Vụ 2026'],
  ]) assert.ok(finds(typed, text), `${typed} → ${text}`);
  assert.ok(!finds('sau rieng', 'Sầu đâu'));
});

test('typed characters are never regex syntax', () => {
  for (const typed of ['.*', '(a+)+$', '[', '\\', '$1.000', '{2}', '^', '|', 'a/b', '100%']) {
    assert.ok(finds(typed, `x ${typed} y`), typed);
    assert.ok(!finds(typed, 'zzz'), typed);
  }
  assert.ok(!searchPattern('a\u0000b').source.includes('\u0000'));
});

test('nothing typed means no filter', () => {
  for (const typed of ['', '   ', '\u0000', undefined, null, ['a'], { $ne: 1 }]) {
    assert.equal(searchPattern(typed), null);
    assert.deepEqual(searchFilter(typed, ['name']), {});
  }
  assert.deepEqual(Object.keys(searchFilter('a', ['name', 'note'])), ['$or']);
});

test('the longest pattern stays inside the MongoDB limit and is fast', () => {
  for (const char of 'abcdefghijklmnopqrstuvwxyz') {
    assert.ok(Buffer.byteLength(searchPattern(char.repeat(500)).source) < 32764, char);
  }
  const started = performance.now();
  assert.ok(!finds('a'.repeat(100), ('a'.repeat(99) + 'b').repeat(50)));
  assert.ok(performance.now() - started < 200);
});
