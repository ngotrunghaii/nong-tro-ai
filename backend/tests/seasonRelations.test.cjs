const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Read only these allowlisted sources. Never import application/config modules.
const readSource = (relativePath) => fs.readFileSync(path.join(__dirname, '../src', relativePath), 'utf8');
const sources = {
  relation: readSource('utils/seasonRelation.js'),
  ledger: readSource('utils/ledgerValidation.js'),
  units: readSource('utils/harvestUnits.js'),
  money: readSource('utils/moneyValidation.js'),
  quantity: readSource('utils/harvestValidation.js'),
  version: readSource('utils/recordVersion.js'),
  logs: readSource('controllers/farmingLog.controller.js'),
  expenses: readSource('controllers/expense.controller.js'),
  harvests: readSource('controllers/harvest.controller.js'),
};

const loadWithMocks = (source, mocks) => {
  const names = [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map(match => match[1]);
  const isolated = source.replace(/^import\b[\s\S]*?;\r?\n/gm, '').replace(/^export /gm, '');
  return vm.runInNewContext(isolated + '\n;({' + names.join(',') + '});', {
    ...mocks,
    console: { error() {}, warn() {}, log() {} },
    process: { get env() { throw new Error('Environment access is forbidden in C12 tests'); } },
  });
};

const USER = '111111111111111111111111';
const AREA = '222222222222222222222222';
const SEASON = '333333333333333333333333';
const RECORD = '444444444444444444444444';
const OTHER = '555555555555555555555555';
const clone = value => JSON.parse(JSON.stringify(value));
const flows = [
  { source: 'logs', model: 'FarmingLog', create: 'createFarmingLog', update: 'updateFarmingLog', idParam: 'logId', body: { activityType: 'note', activityDate: '2026-10-05', content: 'QA synthetic log' } },
  { source: 'expenses', model: 'Expense', create: 'createExpense', update: 'updateExpense', idParam: 'expenseId', body: { title: 'QA synthetic expense', category: 'seed', amount: 100, expenseDate: '2026-10-05' } },
  { source: 'harvests', model: 'Harvest', create: 'createHarvest', update: 'updateHarvest', idParam: 'harvestId', body: { title: 'QA synthetic harvest', harvestDate: '2026-10-05', quantity: 2, unit: 'kg', unitPrice: 100 } },
];
const cases = [
  { name: 'valid planned', status: 'planned', expected: 'success' },
  { name: 'valid active', status: 'active', expected: 'success' },
  { name: 'completed is allowed', status: 'completed', expected: 'success' },
  { name: 'cancelled is allowed', status: 'cancelled', expected: 'success' },
  { name: 'wrong area', area: OTHER, expected: 404 },
  { name: 'wrong user', user: OTHER, expected: 404 },
  { name: 'archived', archivedAt: '2026-10-01T00:00:00.000Z', expected: 400 },
  { name: 'not found', missing: true, expected: 404 },
  { name: 'invalid ID', selection: 'not-an-object-id', expected: 400 },
  { name: 'empty selection', selection: '', expected: 'success' },
  { name: 'null selection', selection: null, expected: 'success' },
  { name: 'omitted selection preserves update', omitted: true, expected: 'success' },
];

async function verify(flow, mode, scenario, field = 'seasonId') {
  const queries = [];
  let writes = 0;
  let uploads = 0;
  const original = { _id: RECORD, user: USER, cultivationArea: AREA, season: OTHER, archivedAt: null, quantity: 1, unitPrice: 100, title: 'Original synthetic record', __v: 3 };
  let persisted = clone(original);
  class RecordModel {
    constructor(data) { Object.assign(this, { _id: RECORD, archivedAt: null }, clone(data)); }
    async save() { writes++; persisted = clone({ ...this }); }
    toJSON() { return clone({ ...this }); }
    static async findById() { return new RecordModel(persisted); }
    static async findOne(query) {
      return Object.entries(query).every(([key, value]) => String(persisted[key]) === String(value)) ? new RecordModel(persisted) : null;
    }
  }
  const seasonDocument = scenario.missing ? null : {
    _id: SEASON, user: scenario.user || USER, cultivationArea: scenario.area || AREA,
    archivedAt: scenario.archivedAt || null, status: scenario.status || 'active',
  };
  const mongoose = { Types: { ObjectId: { isValid: value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) } } };
  const Season = { async findOne(query) {
    queries.push(clone(query));
    if (scenario.queryError) throw new Error('Synthetic database failure');
    return seasonDocument && Object.entries(query).every(([key, value]) => String(seasonDocument[key]) === String(value)) ? clone(seasonDocument) : null;
  } };
  const relation = loadWithMocks(sources.relation, { mongoose, Season });
  const money = loadWithMocks(sources.money, {});
  const quantity = loadWithMocks(sources.quantity, {});
  const ledger = loadWithMocks(sources.ledger, {});
  const units = loadWithMocks(sources.units, {});
  const version = loadWithMocks(sources.version, {});
  const controllers = loadWithMocks(sources[flow.source], {
    mongoose, ...relation, ...money, ...quantity, ...ledger, ...units, ...version, [flow.model]: RecordModel,
    // Requests here carry no Idempotency-Key, for which the real wrapper calls the controller directly.
    withDraftCreation: (_model, _kind, controller) => controller,
    CultivationArea: { async findById() { return { _id: AREA, user: USER, status: 'active', archivedAt: null }; } },
    FARMING_LOG_ACTIVITY_TYPES: ['note'], EXPENSE_CATEGORIES: ['seed'],
    PAYMENT_STATUSES: ['paid'], PAYMENT_METHODS: ['cash'],
    async prepareImages(files) { return { buffers: files.map(file => file.buffer) }; },
    async uploadImageBuffer() { uploads++; throw new Error('External service forbidden'); },
    async deleteImageByPublicId() { throw new Error('External service forbidden'); },
  });
  const selected = Object.hasOwn(scenario, 'selection') ? scenario.selection : SEASON;
  const body = mode === 'create' ? clone(flow.body) : { version: scenario.version ?? 3 };
  if (!scenario.omitted) body[field] = selected;
  const req = { user: { _id: USER }, params: { cultivationAreaId: AREA, [flow.idParam]: RECORD }, body };
  // Rejected log creates must stop before even inspecting upload configuration.
  if (flow.source === 'logs' && mode === 'create' && typeof scenario.expected === 'number') req.files = [{ buffer: Buffer.alloc(1) }];
  const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  let nextError;
  await controllers[flow[mode]](req, res, error => { nextError = error; });
  if (scenario.queryError) {
    assert.equal(nextError?.message, 'Synthetic database failure');
    assert.equal(writes, 0);
  } else {
    assert.equal(nextError, undefined);
    const success = scenario.expected === 'success';
    assert.equal(res.statusCode, success ? (mode === 'create' ? 201 : 200) : scenario.expected);
    assert.equal(res.body.success, success);
    assert.equal(writes, success ? 1 : 0);
    if (success) {
      const expectedSeason = scenario.omitted ? (mode === 'update' ? OTHER : null) : (selected === '' || selected === null ? null : SEASON);
      assert.equal(String(persisted.season), String(expectedSeason));
    } else {
      assert.deepEqual(persisted, original);
      assert.equal(typeof res.body.message, 'string');
      if (scenario.version !== undefined) assert.match(res.body.message, scenario.expected === 409 ? /phiên khác/ : /phiên bản dữ liệu/);
      else if (scenario.expected === 400) assert.match(res.body.message, scenario.archivedAt ? /lưu trữ/ : /ID mùa vụ không hợp lệ/);
      else assert.match(res.body.message, /không tồn tại|không thuộc/);
    }
  }
  assert.equal(uploads, 0);
  const hasSelection = scenario.version === undefined && !scenario.omitted && selected !== '' && selected !== null && typeof selected === 'string' && /^[a-f\d]{24}$/i.test(selected);
  assert.equal(queries.length, hasSelection ? 1 : 0);
  if (queries.length) assert.deepEqual(queries[0], { _id: selected, user: USER, cultivationArea: AREA });
}

for (const flow of flows) for (const mode of ['create', 'update']) {
  for (const scenario of cases) test(flow[mode] + ': ' + scenario.name, () => verify(flow, mode, scenario));
  for (const scenario of [cases[1], cases[4], cases[9]]) test(flow[mode] + ': legacy season alias / ' + scenario.name, () => verify(flow, mode, scenario, 'season'));
  for (const selection of [false, 0, 123, { _id: SEASON }, [SEASON]]) test(flow[mode] + ': reject non-string ID ' + JSON.stringify(selection), () => verify(flow, mode, { selection, expected: 400 }));
  if (mode === 'update') for (const [version, expected] of [[2, 409], [4, 409], ['2', 409], ['x', 400], [-1, 400], [1.5, 400]]) test(flow[mode] + ': version ' + JSON.stringify(version) + ' does not save', () => verify(flow, mode, { version, expected }));
  test(flow[mode] + ': database query failure does not save', () => verify(flow, mode, { queryError: true }));
}
