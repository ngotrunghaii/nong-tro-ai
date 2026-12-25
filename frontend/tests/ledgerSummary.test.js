import assert from 'node:assert/strict';
import test from 'node:test';
import { readLedgerSummary } from '../src/utils/ledgerSummary.js';

const areas = [{ id: 'a', name: 'QA' }, { _id: 'b', name: 'QA' }];
const makeRow = (id, totalExpenses, totalRevenue) => ({
  id, totalExpenses, totalRevenue,
  monthlyComparison: ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']
    .map((month, i) => ({ month, expenses: i === 4 ? totalExpenses : 0, revenue: i === 5 ? totalRevenue : 0 })),
});
const parse = rows => readLedgerSummary({ success: true, data: { areas: rows } }, areas);

test('Matches duplicate names by ID, across years, independent of server order', () => {
  const [a, b] = parse([makeRow('b', 600000, 10350000), makeRow('a', 1500000, 6660000)]);
  assert.deepEqual([a.profit, b.profit], [5160000, 9750000]);
  assert.deepEqual([a.rate.toFixed(2), b.rate.toFixed(2)], ['77.48', '94.20']);
  assert.deepEqual(a.months.map(m => m.month), ['08/26','09/26','10/26','11/26','12/26','01/27']);
  assert.equal(a.months[4].cost, 1500000);
  assert.equal(a.months[5].revenue, 6660000);
});

test('Preserves losses, zero revenue, no transactions and revenue without costs', () => {
  const [a, b] = parse([makeRow('a', 200, 50), makeRow('b', 120, 0)]);
  assert.equal(a.rate, -300);
  assert.equal(a.profit, -150);
  assert.equal(b.rate, null);
  assert.equal(b.profit, -120);
  const [empty, sales] = parse([makeRow('a', 0, 0), makeRow('b', 0, 500)]);
  assert.equal(empty.rate, null);
  assert.equal(empty.profit, 0);
  assert.equal(sales.rate, 100);
  assert.ok(empty.months.every(m => m.cost === 0 && m.revenue === 0));
});

test('Rejects broken, duplicate, foreign and incomplete responses instead of fabricating zeros', () => {
  const a = makeRow('a', 10, 100);
  const b = makeRow('b', 20, 30);
  for (const rows of [null, [], [a], [a, a], [a, null], [a, makeRow('foreign', 0, 0)],
    [a, makeRow('b', null, 2)], [a, makeRow('b', 9, Infinity)], [a, { ...b, monthlyComparison: [] }]]) {
    assert.throws(() => parse(rows));
  }
  b.monthlyComparison[2].revenue = 'bad';
  assert.throws(() => parse([a, b]));
  b.monthlyComparison[2] = b.monthlyComparison[1];
  assert.throws(() => parse([a, b]));
  assert.throws(() => readLedgerSummary({ success: false }, areas));
});
