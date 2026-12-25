import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Area from '../src/models/CultivationArea.js';
import Expense from '../src/models/Expense.js';
import Harvest from '../src/models/Harvest.js';
import { getSummaryReportData } from '../src/services/reportService.js';
import { getLedgerSummary, ledgerMonths, ledgerSummary } from '../src/controllers/ledgerSummary.controller.js';

const now = new Date('2027-01-09T12:00:00Z');
const id = () => new mongoose.Types.ObjectId();

test('Vietnam calendar rolls into January even before UTC midnight', () => {
  const months = ledgerMonths(new Date('2026-12-31T17:00:00Z'));
  assert.deepEqual(months, ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
});

test('Rejects a malformed search before accessing the database', async () => {
  const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
  await ledgerSummary({ query: { q: [] } }, res, assert.fail);
  assert.equal(res.code, 400);
  assert.equal(res.data.success, false);
});

test('Ledger aggregates agree with the report on a fresh, loopback-only QA instance', async t => {
  const qa = createRequire(new URL('../../qa/browser/package.json', import.meta.url));
  const binary = fileURLToPath(new URL('../../qa/browser/node_modules/.cache/mongodb-memory-server/mongod-x64-win32-8.2.6.exe', import.meta.url));
  assert.ok(existsSync(binary), 'Requires the cached QA MongoDB binary');
  for (const key of Object.keys(process.env)) if (key.startsWith('MONGOMS_')) delete process.env[key];
  process.env.MONGOMS_RUNTIME_DOWNLOAD = 'false';
  process.env.MONGOMS_SYSTEM_BINARY_VERSION_CHECK = 'false';
  const { MongoMemoryServer } = qa('mongodb-memory-server-core');
  const server = await MongoMemoryServer.create({
    binary: { systemBinary: binary, version: '8.2.6' }, instance: { ip: '127.0.0.1' },
  });
  t.after(async () => {
    try { await mongoose.disconnect(); } finally { await server.stop(); }
  });
  const port = server.instanceInfo.port;
  assert.ok(Number.isInteger(port));
  await mongoose.connect('mongodb://127.0.0.1:' + port + '/ledger_summary_qa', { directConnection: true });
  assert.equal(mongoose.connection.name, 'ledger_summary_qa');
  assert.equal(mongoose.connection.host, '127.0.0.1');
  assert.equal(mongoose.connection.port, port);

  const user = id(), other = id(), a = id(), b = id(), foreign = id(), archived = id();
  const load = (q = '') => getLedgerSummary(user, q, now);
  const area = (_id, name, owner = user) => ({ _id, name, user: owner, status: 'active' });
  const entry = (cultivationArea, extra) => ({
    user, cultivationArea, createdAt: new Date('2024-03-03'), ...extra,
  });
  const cost = (areaId, amount, date = '2026-12-31') =>
    entry(areaId, { amount, expenseDate: new Date(date), category: 'seed' });
  const sale = (areaId, totalRevenue, date = '2027-01-01') =>
    entry(areaId, { totalRevenue, harvestDate: new Date(date), quantity: 3, unitPrice: 10, unit: 'kg' });

  assert.deepEqual(await load(), []);
  await Area.collection.insertOne(area(a, 'Khu A'));
  const [empty] = await load();
  assert.equal(empty.totalRevenue, 0);
  assert.equal(empty.totalExpenses, 0);
  assert.equal(empty.monthlyComparison.length, 6);
  assert.ok(empty.monthlyComparison.every(m => m.expenses === 0 && m.revenue === 0));
  await Expense.collection.insertMany(Array.from({ length: 150 }, () => cost(a, 10000)));
  assert.equal((await load())[0].totalExpenses, 1500000);
  await Area.collection.insertOne({ ...area(b, 'Khu B'), status: 'paused' });
  await Harvest.collection.insertMany([sale(a, 6660000), sale(b, 10350000)]);
  await Expense.collection.insertOne(cost(b, 600000));

  const pair = await load();
  const report = await getSummaryReportData({ userId: user, dateFrom: '2026-08-01', dateTo: '2027-01-31' });
  const totals = [0, 0, 0];
  for (const [areaId, expected] of [[a, [1500000, 6660000, 5160000]], [b, [600000, 10350000, 9750000]]]) {
    const row = pair.find(x => x.id === String(areaId));
    const { totalExpenses, totalRevenue, monthlyComparison } = row;
    const values = [totalExpenses, totalRevenue, totalRevenue - totalExpenses];
    const single = await getSummaryReportData({ userId: user, cultivationAreaId: String(areaId) });
    assert.deepEqual(values, expected);
    assert.deepEqual(values, [single.summary.totalExpenses, single.summary.totalRevenue, single.summary.projectedProfit]);
    assert.deepEqual(monthlyComparison.slice(-2), single.monthlyComparison);
    values.forEach((n, i) => { totals[i] += n; });
    console.log('QA area', values);
  }
  assert.deepEqual(totals, [2100000, 17010000, 14910000]);
  assert.deepEqual(totals, [report.summary.totalExpenses, report.summary.totalRevenue, report.summary.projectedProfit]);
  console.log('QA combined', totals);

  const extra = Array.from({ length: 59 }, () => area(id(), 'Khu QA'));
  const x = extra.at(-1)._id;
  await Area.collection.insertMany([...extra, area(foreign, 'Khác', other), { ...area(archived, 'Cũ'), status: 'archived' }]);
  await Expense.collection.insertMany([
    cost(foreign, 100), cost(archived, 100), { ...cost(a, 80), user: other },
    { ...cost(a, 90), archivedAt: now }, { ...cost(a, 20, '2026-07-31'), supplier: 'QA[1]' },
    cost(a, 30, '2027-02-01'), { ...cost(a, 50, '2026-08-01'), note: 'NPK' },
  ]);
  await Harvest.collection.insertMany([
    { ...sale(a, 90), archivedAt: now }, { ...sale(a, 80), user: other },
    { ...sale(x, null), buyer: 'qa[1]' }, sale(x, 0),
  ]);
  const all = await load();
  assert.equal(all.length, 61);
  assert.equal(new Set(all.map(r => r.id)).size, 61);
  assert.ok(!all.some(r => [String(foreign), String(archived)].includes(r.id)));
  const first = all.find(r => r.id === String(a));
  assert.equal(first.totalExpenses, 1500100);
  assert.equal(first.totalRevenue, 6660000);
  assert.deepEqual(first.monthlyComparison.map(m => m.expenses), [50, 0, 0, 0, 1500000, 0]);
  const last = all.find(r => r.id === String(x));
  assert.equal(last.totalRevenue, 30);
  assert.equal(last.totalExpenses, 0);
  const filtered = await load('QA[1]');
  assert.equal(filtered.find(r => r.id === String(a)).totalExpenses, 20);
  assert.equal(filtered.find(r => r.id === String(x)).totalRevenue, 30);
  assert.equal((await load('npk')).find(r => r.id === String(a)).totalExpenses, 50);
});
