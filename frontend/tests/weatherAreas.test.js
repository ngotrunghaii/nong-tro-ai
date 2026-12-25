import assert from 'node:assert/strict';
import test from 'node:test';
import { loadWeatherAreas } from '../src/services/weatherAreas.js';

function fixture(count, changePage = () => {}, limit = 10) {
  const pages = [];
  const items = Array.from({ length: count }, (_, i) => ({
    id: String(i + 1), user: 'A', status: i === 1 ? 'paused' : 'active',
  }));
  const api = {
    async get(path, { params }) {
      assert.equal(path, '/cultivation-areas');
      const page = pages.length + 1;
      assert.deepEqual(params, { page });
      pages.push(page);
      const totalPages = Math.ceil(count / limit);
      const data = {
        items: items.slice((page - 1) * limit, page * limit),
        pagination: { page, limit, totalItems: count, totalPages, hasNextPage: page < totalPages },
      };
      changePage(data, page);
      return { data: { success: true, data } };
    },
  };
  return { items, pages, load: (current = () => true) => loadWeatherAreas(api, 'A', current) };
}

for (const count of [0, 1, 10, 11, 25, 61]) {
  test(`Weather returns all ${count} areas in order, once each`, async () => {
    const { load, items, pages } = fixture(count);
    assert.deepEqual(await load(), items);
    assert.equal(pages.length, Math.max(1, Math.ceil(count / 10)));
  });
}

test('Uses server page size and supports _id without GPS', async () => {
  const { load, pages } = fixture(11, (data, page) => {
    if (page === 3) data.items[2] = { _id: '11', user: 'A' };
  }, 4);
  const areas = await load();
  assert.deepEqual(pages, [1, 2, 3]);
  assert.equal(areas[10]._id, '11');
});

for (const [name, change] of [
  ['HTTP error', () => { throw new Error('503'); }],
  ['repeated ID', data => { data.items[0] = { id: '1' }; }],
  ['missing row', data => data.items.pop()],
  ['missing metadata', data => { delete data.pagination; }],
  ['wrong page', data => { data.pagination.page = 1; }],
  ['early end', data => { data.pagination.hasNextPage = false; }],
  ['changed total', data => { data.pagination.totalItems++; }],
  ['foreign owner', data => { data.items[0] = { id: '11', user: 'B' }; }],
]) {
  test(`Rejects a partial list on page two: ${name}`, async () => {
    const { load, pages } = fixture(25, (data, page) => {
      if (page === 2) change(data);
    });
    await assert.rejects(load());
    assert.deepEqual(pages, [1, 2]);
  });
}

test('Stops fetching if the session changes while page two is pending', async () => {
  let current = true;
  const { load, pages } = fixture(25, (_, page) => { current = page !== 2; });
  assert.equal(await load(() => current), null);
  assert.deepEqual(pages, [1, 2]);
});
