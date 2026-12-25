import { test, before, after } from 'node:test';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const { chromium } = createRequire(new URL('../../qa/browser/package.json', import.meta.url))('playwright');
const origin = 'http://127.0.0.1:19426';
const mocks = {
  'AuthContext': `import {createContext,useContext} from 'react';
    export const Account = createContext('A');
    export function useAuth() {
      const id = useContext(Account);
      return {user: {_id:id}, token:true, sessionRevision:id};
    }`,
  'authStorage': 'export const authStorage = {getRevision:()=>1, getToken:()=>null};',
  'apiClient': `import axios from 'axios';
    export default axios.create({baseURL:'/api',timeout:1500});`,
};

async function compilePage() {
  const result = await build({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false, envDir: false, publicDir: false, logLevel: 'error',
    build: { write: false, minify: false },
    plugins: [{
      name: 'qa-history', enforce: 'pre',
      resolveId(id) {
        const name = id.split('/').at(-1);
        if (Object.hasOwn(mocks, name)) return fileURLToPath(new URL('../src/qa/' + name + '.js', import.meta.url)).replaceAll('\\', '/');
      },
      load(id) {
        if (id.includes('/src/qa/')) return mocks[id.split('/').at(-1).slice(0,-3)];
        if (id.endsWith('/src/main.jsx')) return `
          import { createRoot } from 'react-dom/client';
          import { useState } from 'react';
          import { MemoryRouter, Link, Route, Routes } from 'react-router-dom';
          import { Account } from './contexts/AuthContext';
          import Diagnosis from './pages/Diagnosis';
          import Overview from './pages/OverviewPage';
          import './index.css';
          function App(){
            const [id, setId] = useState('A');
            return <Account.Provider value={id}><MemoryRouter>
              <button onClick={()=>setId('B')}>QA B</button>
              <Link to="/overview">QA Overview</Link><Link to="/">QA History</Link>
              <Routes><Route path="/" element={<Diagnosis/>}/><Route path="/overview" element={<Overview/>}/></Routes>
            </MemoryRouter></Account.Provider>;
          }
          createRoot(document.getElementById('root')).render(<App/>);`;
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

const empty = 'Chưa có lịch sử chẩn đoán nào.';
const failure = 'Không thể tải lịch sử chẩn đoán. Vui lòng thử lại.';
function record(id) {
  return { _id:id, source:'ai-vision', cropType:'Lúa', cultivationArea:{name:'Ruộng QA'},
    createdAt:'2026-12-10T02:30:00Z', result:{status:'QA', mainDiagnosis:'Kết quả ' + id,
      possibleCause:'QA', whenToAskExpert:'QA', disclaimer:'QA', confidence:88, severity:'low',
      observations:[], diseaseCandidates:[], recommendations:[], preventionTips:[]} };
}
function ok(...items) {
  return {success:true, data:{items, pagination:{page:1, limit:10, total:items.length, totalPages:Math.ceil(items.length/10)}}};
}
async function open(width, initial) {
  const context = await browser.newContext({viewport:{width,height:900}, timezoneId:'Asia/Ho_Chi_Minh', serviceWorkers:'block'});
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const history = page.locator('#history-section');
  const errors = [], requests = [], logs = [];
  const state = { reply: initial, overview:0 };
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (['warning','error'].includes(msg.type())) {
      if (msg.text().startsWith('Failed to load resource:')) logs.push(msg.text());
      else errors.push(msg.text());
    }
  });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (request.method() === 'GET' && url.origin === origin) {
      const file = files.get(path === '/' ? '/index.html' : path);
      if (file) return route.fulfill({body: file, contentType: types[path.split('.').pop()] || 'text/html'});
      if (path === '/favicon.svg' || path === '/pwa/icon-192x192.png') return route.fulfill({status:204});
      const send = data => route.fulfill({json:{success:true,data}});
      if (path === '/api/ai-diagnosis/health') return send({available:true});
      if (path === '/api/cultivation-areas') return send({items:[]});
      if (path === '/api/weather/overview') return send(null);
      if (path === '/api/dashboard/overview') {
        state.overview++;
        return send({stats:{totalAreas:0,totalCost:0,totalHarvest:0,totalHarvestQuantity:0,harvestQuantities:[],estimatedProfit:0},recentDiagnoses:[record('Dashboard')]});
      }
      if (path === '/api/ai-diagnosis') {
        requests.push(url.search);
        const reply = await state.reply;
        if (reply === 'offline') return route.abort('internetdisconnected');
        if (typeof reply === 'number') return route.fulfill({status:reply,json:{message:'QA_INTERNAL_ERROR'}});
        return route.fulfill({contentType:'application/json',body:JSON.stringify(reply)});
      }
    }
    if (url.href === 'https://qa.invalid/broken.webp') return route.fulfill({status:404});
    if (url.href === 'https://qa.invalid/leaf.svg') {
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="green"/></svg>'});
    }
    errors.push('Unexpected request: ' + path);
    await route.abort();
  });
  await page.goto(origin);
  const see = text => history.getByText(text,{exact:true}).first().waitFor();
  const retry = history.getByRole('button',{name:'Thử lại', exact:true});
  const refresh = history.getByRole('button',{name:'Làm mới', exact:true});
  return {context, page, history, requests, errors, state, logs, see, retry, refresh};
}

let files, browser;
before(async () => {
  files = await compilePage();
  browser = await chromium.launch({args:['--disable-background-networking']});
});
after(async () => browser?.close());

async function setup(t, reply, width = 1440) {
  const ui = await open(width, reply);
  t.after(async () => {
    await ui.context.close();
    assert.deepEqual(ui.errors, []);
    assert.ok(ui.requests.length > 0 && ui.requests.every(q => q === '?limit=10'));
    for (const log of ui.logs) assert.match(log, /401|403|404|500|502|503|504|ERR_INTERNET_DISCONNECTED|ERR_FAILED/);
  });
  return ui;
}
async function errorVisible(ui, message = failure) {
  await ui.see(message);
  await ui.retry.waitFor();
  assert.equal(await ui.history.locator('table').count(), 0);
  assert.doesNotMatch(await ui.history.innerText(), /Chưa có lịch sử|QA_INTERNAL_ERROR|AxiosError/);
}
async function checkWidth(ui) {
  assert.ok(await ui.history.evaluate(el => el.getBoundingClientRect().right <= window.innerWidth &&
    document.documentElement.scrollWidth <= window.innerWidth && el.scrollWidth <= el.clientWidth));
}

for (const width of [1440, 375]) {
  test(width + 'px: slow response, empty, success, detail, refresh failure and retry', async t => {
    const slow = Promise.withResolvers();
    const ui = await setup(t, slow.promise, width);
    const {page, history, requests, state, refresh, retry} = ui;
    await history.getByRole('status').waitFor();
    assert.equal(await refresh.isDisabled(), true);
    assert.equal(await history.getByText(empty).count(), 0);
    slow.resolve(ok());
    await ui.see(empty);
    await checkWidth(ui);
    const row = {...record('A'), images:[{url:'https://qa.invalid/leaf.svg'}]};
    state.reply = ok(row);
    await refresh.click();
    for (const value of ['Ruộng QA','Lúa','10/12/2026 09:30','Kết quả A','88%']) await ui.see(value);
    await page.waitForFunction(() => document.querySelector('#history-section img')?.naturalWidth === 8);
    await checkWidth(ui);
    state.reply = 503;
    await history.getByText('Làm mới lịch sử').click();
    await errorVisible(ui);
    await checkWidth(ui);
    state.reply = ok(record('B'));
    await retry.click();
    await ui.see('Kết quả B');
    assert.equal(await history.getByRole('alert').count(),0);
    assert.equal(requests.length,4);
    await history.getByText('Xem chi tiết').click();
    await page.getByText('Chi tiết chẩn đoán',{exact:true}).waitFor();
    assert.equal(await page.getByText('Kết quả B',{exact:true}).count(),2);
  });
}

for (const code of [500, 502, 503, 504, 401, 403]) {
  test('HTTP ' + code + ' never displays an empty list or internal details', async t => {
    const ui = await setup(t, code);
    await errorVisible(ui);
    assert.equal(ui.requests.length,1);
  });
}

test('Network failure and Axios timeout recover only on explicit retry', async t => {
  const ui = await setup(t, 'offline', 375);
  await errorVisible(ui, 'Không có kết nối mạng. Vui lòng thử lại khi có mạng.');
  const stalled = Promise.withResolvers();
  ui.state.reply = stalled.promise;
  await ui.retry.click();
  await errorVisible(ui, 'Tải lịch sử chẩn đoán quá lâu. Vui lòng kiểm tra kết nối và thử lại.');
  stalled.resolve(ok(record('expired')));
  await ui.page.waitForTimeout(2100);
  assert.equal(ui.requests.length,2);
  ui.state.reply = ok(record('recovered'));
  await ui.retry.click();
  await ui.see('Kết quả recovered');
  assert.equal(ui.requests.length,3);
});

test('Malformed successful responses never become empty history', async t => {
  const ui = await setup(t, null);
  await errorVisible(ui);
  const invalid = [{}, {success:false,data:{items:[]}}, {success:true,data:{items:{}}},
    ok(null), ok({}), ok(record('X'),record('X')), {...ok(),data:{...ok().data,pagination:null}},
    {success:true,data:{items:[],pagination:{page:1,limit:10,total:1,totalPages:1}}}];
  for (const reply of invalid) {
    ui.state.reply = reply;
    await ui.retry.click();
    await errorVisible(ui);
  }
  ui.state.reply = ok();
  await ui.retry.click();
  await ui.see(empty);
  assert.equal(ui.requests.length, invalid.length + 2);
});

test('Repeated retry clicks share one pending read, then allow another try', async t => {
  const ui = await setup(t, 503);
  await errorVisible(ui);
  const pending = Promise.withResolvers();
  ui.state.reply = pending.promise;
  const started = ui.page.waitForRequest(r => new URL(r.url()).pathname === '/api/ai-diagnosis');
  await ui.retry.evaluate(button => {
    for (let i=0; i<6; i++) button.click();
  });
  await started;
  await ui.history.getByRole('status').waitFor();
  assert.equal(await ui.refresh.isDisabled(),true);
  assert.equal(ui.requests.length,2);
  pending.resolve(502);
  await errorVisible(ui);
  assert.equal(ui.requests.length,2);
  ui.state.reply = ok(record('retry'));
  await ui.retry.click();
  await ui.see('Kết quả retry');
  assert.equal(ui.requests.length,3);
});

test('Switching accounts clears visible history and ignores late A replies', async t => {
  const ui = await setup(t, ok(record('A')));
  await ui.see('Kết quả A');
  const slowA = Promise.withResolvers();
  ui.state.reply = slowA.promise;
  await ui.refresh.click();
  await ui.history.getByRole('status').waitFor();
  assert.equal(ui.requests.length,2);
  const slowB = Promise.withResolvers();
  ui.state.reply = slowB.promise;
  const started = ui.page.waitForRequest(r => new URL(r.url()).pathname === '/api/ai-diagnosis');
  await ui.page.getByText('QA B',{exact:true}).click();
  await started;
  assert.equal(await ui.history.getByText('Kết quả A').count(),0);
  slowB.resolve(ok(record('B')));
  await ui.see('Kết quả B');
  const finished = ui.page.waitForEvent('requestfinished', r => new URL(r.url()).pathname === '/api/ai-diagnosis');
  slowA.resolve(ok(record('late A')));
  await finished;
  await ui.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await ui.history.locator('tbody tr').count(),1);
  assert.ok(await ui.history.getByText('Kết quả B').isVisible());
  assert.equal(ui.requests.length,3);
});

test('More than ten records: keep the first ten in server order', async t => {
  const first = ok(...Array.from({length:10}, (_,i) => record(String(i))));
  first.data.pagination = {page:1, limit:10, total:23, totalPages:3};
  const ui = await setup(t, first);
  await ui.see('Kết quả 9');
  const rows = await ui.history.locator('tbody tr').allInnerTexts();
  assert.equal(rows.length,10);
  rows.forEach((row,i) => assert.ok(row.includes('Kết quả ' + i)));
  assert.equal(ui.requests.length,1);
});

test('An earlier refresh cannot bring back an archived record', async t => {
  const ui = await setup(t, ok(record('A'), record('B')));
  await ui.see('Kết quả A');
  const archive = Promise.withResolvers(), started = Promise.withResolvers();
  await ui.page.route(origin + '/api/ai-diagnosis/A/archive', async route => {
    assert.equal(route.request().method(), 'PATCH');
    started.resolve();
    await archive.promise;
    await route.fulfill({json:{success:true}});
  }, {times:1});
  ui.page.once('dialog', dialog => dialog.accept());
  await ui.history.getByTitle('Xóa lịch sử').first().click();
  await started.promise;
  const old = Promise.withResolvers();
  ui.state.reply = old.promise;
  const read = ui.page.waitForRequest(r => new URL(r.url()).pathname === '/api/ai-diagnosis');
  await ui.refresh.click();
  await read;
  await ui.history.getByRole('status').waitFor();
  ui.state.reply = ok(record('B'));
  archive.resolve();
  await ui.see('Kết quả B');
  const finished = ui.page.waitForEvent('requestfinished', r => new URL(r.url()).pathname === '/api/ai-diagnosis');
  old.resolve(ok(record('A'), record('B')));
  await finished;
  await ui.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await ui.history.locator('tbody tr').count(),1);
  assert.ok(await ui.history.getByText('Kết quả B').isVisible());
  assert.equal(ui.requests.length,3);
});

test('Broken image and malformed AI results preserve rows without false diagnoses', async t => {
  const missing = {...record('missing'), result:undefined};
  const bad = {...record('invalid'), result:{mainDiagnosis:{}}};
  const image = {...record('image'), image:{url:'https://qa.invalid/broken.webp'}};
  const ui = await setup(t, ok(missing,bad,image),375);
  await ui.see('Kết quả image');
  assert.equal(await ui.history.locator('tbody tr').count(),3);
  assert.equal(await ui.history.getByText('Dữ liệu chẩn đoán không hợp lệ').count(),2);
  await ui.page.waitForFunction(() => document.querySelector('#history-section img')?.complete);
  assert.equal(await ui.history.locator('img').evaluate(el => el.naturalWidth),0);
  await checkWidth(ui);
});

test('Overview is independent of history failure, return and reload fetch fresh rows', async t => {
  const ui = await setup(t, 503);
  await errorVisible(ui);
  await ui.page.getByText('QA Overview',{exact:true}).click();
  await ui.page.getByText('Kết quả Dashboard',{exact:true}).waitFor();
  assert.equal(ui.state.overview,1);
  assert.equal(ui.requests.length,1);
  ui.state.reply = ok(record('return'));
  await ui.page.getByText('QA History',{exact:true}).click();
  await ui.see('Kết quả return');
  ui.state.reply = ok(record('reload'));
  await ui.page.reload();
  await ui.see('Kết quả reload');
  assert.equal(ui.requests.length,3);
});
