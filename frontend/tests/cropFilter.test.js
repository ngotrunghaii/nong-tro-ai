import { test, before, after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CROP_TYPES } from '../../backend/src/models/CultivationArea.js';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { CROP_OPTIONS, CROP_DEFINITIONS, cropLabelToCode } from '../src/utils/cropTypes.js';

const { chromium } = createRequire(new URL('../../qa/browser/package.json', import.meta.url))('playwright');
const origin = 'http://127.0.0.1:19426';
const mocks = {
  '../contexts/AuthContext': 'export const useAuth = () => ({user:{id:"A"}, sessionRevision:1});',
  '../utils/authStorage': 'export const authStorage = {getRevision:()=>1, getToken:()=>null};',
  '../services/apiClient': `export default {async get(path) {
    const response = await fetch('/api' + path);
    if (!response.ok) throw Error('QA request failed');
    return { data: await response.json() };
  }};`,
};

async function compilePage() {
  const result = await build({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false, envDir: false, publicDir: false, logLevel: 'error',
    build: { write: false, minify: false },
    plugins: [{
      name: 'qa-crop-filter', enforce: 'pre',
      resolveId(id) {
        if (Object.hasOwn(mocks, id)) return '\0qa:' + id;
      },
      load(id) {
        if (id.startsWith('\0qa:')) return mocks[id.slice(4)];
        if (id.endsWith('/src/main.jsx')) return `
          import { createRoot } from 'react-dom/client';
          import { MemoryRouter } from 'react-router-dom';
          import ListPage from './pages/CultivationAreaListPage';
          import './index.css';
          createRoot(document.getElementById('root')).render(<MemoryRouter><ListPage /></MemoryRouter>);`;
      },
      transform(code, id) {
        if (id.endsWith('/src/index.css')) return code.replace('@import "tailwindcss";',
          '@import "tailwindcss" source(none);\n@source "./**/*.{js,jsx}";');
      },
    }, react(), tailwindcss()],
  });
  const files = new Map();
  for (const output of [result].flat()) {
    for (const asset of output.output) files.set('/' + asset.fileName, asset.code ?? asset.source);
  }
  return files;
}
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' };
function fixture(count, codes) {
  return Array.from({length: count}, (_, i) => ({
    id: 'a' + i, user: 'A', name: 'Khu ' + String(i + 1).padStart(2, '0'),
    cropType: codes[i % codes.length], areaSize: (i * 7) % 101 + 1, areaUnit: 'ha',
    location: 'QA', currentStage: 'growing', createdAt: '2026-12-01',
    status: i % 3 === 0 ? 'paused' : 'active',
  }));
}

async function openPage(t, width, rows) {
  const context = await browser.newContext({ viewport: {width, height: 900}, serviceWorkers: 'block' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [], queries = [];
  const state = { rows, fault: null };
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (url.origin === origin && request.method() === 'GET') {
      const file = files.get(path === '/' ? '/index.html' : path);
      if (file) return route.fulfill({body: file, contentType: types[path.split('.').pop()] || 'text/html'});
      if (path === '/favicon.svg' || path === '/pwa/icon-192x192.png') return route.fulfill({status:204});
      const all = state.rows.filter(row => row.user === 'A' && row.status !== 'archived');
      const send = data => route.fulfill({json: { success:true, data }});
      if (path === '/api/cultivation-areas/stats') {
        return send({totalAreas:all.length, totalAreaHa:10, uniqueCropTypes:new Set(all.map(a => a.cropType)).size});
      }
      if (path === '/api/cultivation-areas') {
        const q = Object.fromEntries(url.searchParams);
        queries.push(q);
        if (state.fault === 503) return route.fulfill({status:503});
        if (state.fault) return send(state.fault);
        const filtered = all.filter(a => (!q.cropType || a.cropType === q.cropType)
          && (!q.status || a.status === q.status) && (!q.search || a.name.includes(q.search)));
        if (q.sort === 'name_asc') filtered.sort((a,b) => a.name.localeCompare(b.name));
        if (q.sort === 'area_desc') filtered.sort((a,b) => b.areaSize - a.areaSize);
        const page = Number(q.page), limit = Number(q.limit);
        return send({ items: filtered.slice((page-1)*limit,page*limit),
          pagination: {page,limit,totalItems:filtered.length,totalPages:Math.ceil(filtered.length/limit)} });
      }
    }
    errors.push('Unexpected request: ' + path);
    return route.abort();
  });
  await page.goto(origin);
  if (width < 1024) await page.getByLabel('Mở bộ lọc').click();
  const crop = page.locator('select').filter({ has: page.locator('option', {hasText:'Tất cả loại cây'}) });
  const names = page.locator('h3[title]');
  await crop.waitFor();
  t.after(() => assert.deepEqual(errors, []));
  return {page, state, queries, crop, names};
}

let files, browser;
before(async () => {
  files = await compilePage();
  browser = await chromium.launch({args:['--disable-background-networking']});
});
after(async () => browser?.close());

async function checkRows(ui, expected, query = {}, page = 1) {
  const visible = expected.slice((page - 1) * 10, page * 10).map(row => row.name);
  await ui.page.waitForFunction(({visible, total}) => {
    const names = [...document.querySelectorAll('h3[title]')].map(el => el.title);
    return document.body.innerText.includes('Tìm thấy ' + total + ' khu canh tác')
      && JSON.stringify(names) === JSON.stringify(visible);
  }, {visible, total: expected.length});
  assert.deepEqual(ui.queries.at(-1), {sort:'newest', page:String(page), limit:'10', ...query});
  if (expected.length) assert.equal(await ui.page.locator('[aria-current="page"]').innerText(), String(page));
}

test('Form options match the schema and all supported aliases resolve to one code', () => {
  assert.deepEqual(CROP_OPTIONS.map(option => option.value), CROP_TYPES);
  assert.equal(new Set(CROP_OPTIONS.map(option => option.label)).size, CROP_TYPES.length);
  for (const {code, label, aliases} of CROP_DEFINITIONS) {
    for (const alias of [label, ...aliases]) assert.equal(cropLabelToCode(alias), code);
  }
  assert.equal(cropLabelToCode('QA không có trong danh mục'), null);
});

for (const width of [1440, 375]) {
  test(width + 'px: all crops, grid and list, counts, combined filters and reset', async t => {
    const rows = fixture(61, ['rice']);
    CROP_TYPES.forEach((code, i) => { rows[60-i].cropType = code; });
    const ui = await openPage(t, width, [...rows, {...rows[0], user:'B', id:'b', name:'Khu B'}]);
    const {page, crop} = ui;
    await checkRows(ui, rows);
    const options = await crop.locator('option').evaluateAll(nodes =>
      nodes.map(node => ({value:node.value, label:node.textContent})));
    assert.deepEqual(options, [{value:'all',label:'Tất cả loại cây'}, ...CROP_OPTIONS]);
    assert.equal(ui.queries.length, 1);
    assert.ok(await crop.evaluate(el => el.getBoundingClientRect().right <= window.innerWidth));
    for (const [title,layout] of [['Dạng lưới','grid'], ['Dạng danh sách','flex']]) {
      await page.locator('button[title="' + title + '"]:visible').click();
      for (const cropType of CROP_TYPES) {
        await crop.selectOption(cropType);
        await checkRows(ui, rows.filter(row => row.cropType === cropType), {cropType});
        assert.equal(await page.locator('div.gap-6.grid,div.gap-4.flex.flex-col').filter({
          has: ui.names,
        }).last().evaluate(el => getComputedStyle(el).display), layout);
      }
    }

    await crop.selectOption('rice');
    const rice = rows.filter(r => r.cropType === 'rice');
    await checkRows(ui, rice, {cropType:'rice'});
    await page.getByLabel('Trang sau').click();
    await checkRows(ui, rice, {cropType:'rice'}, 2);
    await crop.selectOption('fruit');
    await checkRows(ui, rows.filter(r => r.cropType === 'fruit'), {cropType:'fruit'});
    await crop.selectOption('all');
    await checkRows(ui, rows);
    await crop.selectOption('rice');
    await page.locator('select').first().selectOption('paused');
    const paused = rice.filter(r => r.status === 'paused');
    await checkRows(ui, paused, {cropType:'rice',status:'paused'});
    await page.locator('select').nth(2).selectOption('area');
    await checkRows(ui, [...paused].sort((a,b) => b.areaSize - a.areaSize),
      {cropType:'rice',status:'paused',sort:'area_desc'});
    await page.getByPlaceholder('Tìm khu canh tác...').fill('Khu 1');
    const results = paused.filter(r => r.name.startsWith('Khu 1'));
    const query = {cropType:'rice',status:'paused',search:'Khu 1'};
    await checkRows(ui, [...results].sort((a,b) => b.areaSize - a.areaSize), {...query,sort:'area_desc'});
    await page.locator('select').nth(2).selectOption('name');
    await checkRows(ui, results, {...query,sort:'name_asc'});
    await crop.selectOption('fruit');
    await checkRows(ui, [], {...query,sort:'name_asc',cropType:'fruit'});
    await page.getByText('Xóa bộ lọc').click();
    await checkRows(ui, rows, {sort:'name_asc'});
    assert.equal(await crop.inputValue(), 'all');
  });
}

for (const count of [11, 26, 51]) {
  test('Last area is the only vegetable crop among ' + count, async t => {
    const rows = fixture(count, ['durian']);
    rows.at(-1).cropType = 'vegetable';
    const ui = await openPage(t, 1440, rows);
    await checkRows(ui, rows);
    await ui.crop.selectOption('vegetable');
    await checkRows(ui, rows.slice(-1), {cropType:'vegetable'});
  });
}

test('Empty account, unknown crops, failed requests, invalid results and recovery', async t => {
  const ui = await openPage(t, 375, []);
  await ui.page.getByText('Bạn chưa có khu canh tác nào').waitFor();
  await ui.crop.selectOption('rice');
  await checkRows(ui, [], {cropType:'rice'});
  const rows = fixture(4, [null, {invalid:true}, 'unrecognized', 'Ngô']);
  ui.state.rows = rows;
  await ui.crop.selectOption('all');
  await checkRows(ui, rows);
  assert.equal(await ui.page.getByText('Chưa cập nhật',{exact:true}).count() >= 2, true);
  assert.equal(await ui.page.getByText('Bắp',{exact:true}).filter({visible:true}).count(), 1);
  for (const fault of [503, {items:null}, {items:[],pagination:{totalItems:'bad'}},
    {items:[rows[3]],pagination:{totalItems:1,totalPages:1}}]) {
    ui.state.fault = fault;
    await ui.crop.selectOption('rice');
    await ui.page.getByText('Không thể tải danh sách', {exact:false}).waitFor();
    assert.equal(await ui.names.count(), 0);
    ui.state.fault = null;
    await ui.crop.selectOption('all');
    await checkRows(ui, rows);
  }
});
