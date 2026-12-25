import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadAllPages } from '../src/utils/loadAllPages.js';
import { seasonOptions, seasonStatusLabel } from '../src/utils/seasonOptions.js';
import { foldText } from '../src/utils/searchText.js';

const rows = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }));
const server = (total, size = 50) => page => ({
  items: rows((page - 1) * size + 1, Math.min(page * size, total)),
  pagination: { page, totalItems: total, totalPages: Math.ceil(total / size) },
});

for (const total of [0, 1, 49, 50, 51, 100, 101]) {
  test(`loadAllPages reads all ${total} records`, async () => {
    const pages = [];
    const items = await loadAllPages(async page => { pages.push(page); return server(total)(page); });
    assert.deepEqual(items, rows(1, total));
    assert.equal(pages.length, Math.max(1, Math.ceil(total / 50)));
  });
}

test('loadAllPages starts again when the list changes while it is read', async () => {
  let calls = 0;
  const items = await loadAllPages(async page => server(++calls === 1 ? 60 : 61)(page));
  assert.equal(items.length, 61);
});

test('loadAllPages rejects instead of returning a partial list', async () => {
  let calls = 0;
  await assert.rejects(loadAllPages(async page => server(60 + ++calls)(page)));
  await assert.rejects(loadAllPages(async page => { if (page === 2) throw new Error('offline'); return server(60)(page); }), /offline/);
  await assert.rejects(loadAllPages(async () => ({ items: rows(1, 50), pagination: { totalItems: 60, totalPages: 2 } })));
  await assert.rejects(loadAllPages(async () => undefined));
});

test('loadAllPages stops when its result is no longer wanted', async () => {
  let calls = 0;
  assert.equal(await loadAllPages(async page => { calls++; return server(200)(page); }, () => calls < 2), null);
  assert.equal(calls, 2);
});

test('loadAllPages accepts a response without pagination', async () => {
  assert.deepEqual(await loadAllPages(async () => ({ items: rows(1, 3) })), rows(1, 3));
});

test('season labels follow the stored status', () => {
  assert.deepEqual(['planned', 'active', 'completed', 'cancelled', undefined, 'toString'].map(seasonStatusLabel),
    ['Đang kế hoạch', 'Đang thực hiện', 'Đã hoàn thành', 'Đã hủy', 'Không xác định', 'Không xác định']);
});

test('the selected season stays visible when the list does not contain it', () => {
  const list = [{ id: 'a', name: 'Vụ A', status: 'active' }];
  const saved = { _id: 'b', name: 'Vụ B', status: 'cancelled' };
  const shown = (...args) => seasonOptions(...args).map(option => option.label);
  assert.deepEqual(shown(list, 'a', saved, true), ['Vụ A (Đang thực hiện)']);
  assert.deepEqual(shown([], 'b', saved, false), ['Vụ B (Đã hủy)']);
  assert.deepEqual(shown(list, 'b', saved, true), ['Vụ B (Đã hủy) – đã lưu trữ', 'Vụ A (Đang thực hiện)']);
  assert.deepEqual(shown([], 'c', saved, false), ['Mùa vụ đã chọn']);
  assert.deepEqual(shown(list, '', saved, true), ['Vụ A (Đang thực hiện)']);
});

test('search text ignores Vietnamese accents and case', () => {
  assert.equal(foldText('  Vụ ĐÔNG Xuân '), 'vu dong xuan');
});
