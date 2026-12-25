import { Buffer } from 'node:buffer';
import { test, before, after } from 'node:test';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const { chromium } = createRequire(new URL('../../qa/browser/package.json', import.meta.url))('playwright');
const origin = 'http://127.0.0.1:19429';
const mocks = {
  'AuthContext': `import {createContext,useContext} from 'react';
    export const Account = createContext('A');
    export function useAuth() {
      const id = useContext(Account);
      return {user: {_id:id}, token:true, sessionRevision:id};
    }`,
  'authStorage': 'export const authStorage = {getRevision:()=>window.account || "A", getToken:()=>null};',
  'apiClient': `import axios from 'axios';
    export default axios.create({baseURL:'/api',timeout:1500});`,
};

async function compilePage() {
  const result = await build({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false, envDir: false, publicDir: false, logLevel: 'error',
    build: { write: false, minify: false },
    plugins: [{
      name: 'qa-draft-exit', enforce: 'pre',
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
          import Costs from './pages/CostsHarvestsPage';
          import Logs from './pages/FarmingLogsPage';
          import Drafts from './pages/DraftsPage';
          import {indexedDBService} from './utils/indexedDB';
          import './index.css';
          window.store = indexedDBService;
          window.reads = 0;
          const read = indexedDBService.getDraft;
          indexedDBService.getDraft = async (...args) => {
            const value = await read(...args);
            window.reads++;
            return value;
          };
          function App() {
            const [id,setId] = useState('A');
            const path = location.search === '?FARMING_LOG' ? '/farming-logs' : '/costs-harvests';
            window.changeAccount = next => {window.account=next; setId(next)};
            return <Account.Provider value={id}><MemoryRouter initialEntries={[path]}>
              <Link id="drafts" to="/drafts">QA drafts</Link>
              <Link id="home" to={path}>QA form</Link>
              <Routes>
                <Route path="/costs-harvests" element={<Costs/>}/>
                <Route path="/farming-logs" element={<Logs/>}/>
                <Route path="/drafts" element={<Drafts/>}/>
              </Routes>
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

const forms = [
  ['EXPENSE','Ghi chi phí','Mua phân bón','title','expenses'],
  ['HARVEST','Ghi thu hoạch','Thu hoạch đợt 2','title','harvests'],
  ['FARMING_LOG','Ghi nhật ký','Mô tả chi tiết','content','farming-logs'],
];
async function setup(form, width = 1440) {
  const [kind,label,placeholder,key,endpoint] = form;
  const context = await browser.newContext({viewport:{width,height:900}, serviceWorkers:'block'});
  const page = await context.newPage();
  const state = {posts:0, reply:201, errors:[], logs:[]};
  page.setDefaultTimeout(4500);
  page.on('pageerror', err => state.errors.push(err.message));
  page.on('console', msg => {
    if (['error','warning'].includes(msg.type())) state.logs.push(msg.text());
  });
  await context.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    if (url.origin === origin && req.method() === 'GET') {
      const file = files.get(path === '/' ? '/index.html' : path);
      if (file) return route.fulfill({body:file,contentType:types[path.split('.').pop()] || 'text/html'});
      if (['/favicon.svg','/pwa/icon-192x192.png'].includes(path)) return route.fulfill({status:204});
      const send = data => route.fulfill({json:{success:true,data}});
      if (path === '/api/cultivation-areas') return send({items:[{id:'field',name:'Khu QA'}],pagination:{totalPages:1}});
      if (path === '/api/cultivation-areas/ledger-summary') return send({areas:[{id:'field',totalExpenses:0,totalRevenue:0,
        monthlyComparison:Array.from({length:6},(_,i)=>({month:'2026-0'+(i+1),revenue:0,expenses:0}))}]});
      if (['seasons','expenses','harvests','farming-logs'].some(s => path === '/api/cultivation-areas/field/'+s)) {
        return send({items:[],pagination:{totalPages:1,totalItems:0},summary:{}});
      }
    }
    if (url.origin === origin && req.method() === 'POST' && path === '/api/cultivation-areas/field/'+endpoint) {
      state.posts++;
      const status = await state.reply;
      return route.fulfill({status,json:{success:status===201,data:{id:'saved'},message:'QA ' + status}});
    }
    state.errors.push('Unexpected request: '+path);
    return route.abort();
  });
  await page.goto(origin + '/?' + kind);
  const input = page.getByPlaceholder(placeholder);
  const button = name => page.getByRole('button',{name,exact:true});
  const open = async () => {
    await page.locator('option').filter({hasText:'Khu QA'}).first().waitFor({state:'attached'});
    const n = await page.evaluate(() => window.reads);
    await button(label).first().click();
    await input.waitFor();
    await page.waitForFunction(n => window.reads > n, n);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const rows = () => page.evaluate(() => window.store.getDraftsByUser(window.account || 'A'));
  const read = async () => (await rows()).map(row => row.formData[key]);
  const leave = async (text, action, delay = 0) => {
    const ms = await input.evaluate(async (el,{text,action,delay}) => {
      const start = performance.now();
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,text);
      el.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(resolve => setTimeout(resolve,delay));
      if (action === 'close') [...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Hủy').click();
      else if (action === 'escape') window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
      else document.querySelector('#drafts').click();
      return performance.now()-start;
    },{text,action,delay});
    await input.waitFor({state:'detached'});
    return ms;
  };
  return {context,page,open,button,rows,read,input,leave,state};
}

let files, browser;
before(async () => {
  files = await compilePage();
  browser = await chromium.launch({args:['--disable-background-networking']});
});
after(async () => browser?.close());

async function start(t, form, width) {
  const ui = await setup(form,width);
  t.after(async () => {
    await ui.context.close();
    assert.deepEqual(ui.state.errors,[]);
    assert.deepEqual(ui.state.logs.filter(msg => !/503|Lỗi khi lưu|submit error|thu hoạch/i.test(msg)),[]);
  });
  await ui.open();
  return {...ui,
    saved: ui.page.getByText('Đã lưu bản nháp',{exact:false}).first(),
    restore: async text => {
      await ui.button('Khôi phục').click();
      assert.equal(await ui.input.inputValue(),text);
    },
  };
}

async function fillValid(ui, kind) {
  await ui.input.fill('QA nghiệp vụ');
  if (kind === 'EXPENSE') {
    await ui.page.locator('#expense-form select').filter({hasText:'Chọn hạng mục'}).selectOption({index:1});
    await ui.page.locator('#field-amount').fill('10000');
  } else if (kind === 'HARVEST') {
    await ui.page.locator('#field-quantity').fill('25');
    await ui.page.locator('#field-unitPrice').fill('6000');
  } else {
    await ui.button('Tưới nước').click();
  }
}

for (const form of forms) {
  const [kind] = form;
  for (const width of [1440,375]) {
    test(kind + ' ' + width + 'px: empty, autosave, immediate close, reopen, quick navigation', async t => {
      const ui = await start(t,form,width);
      const {page,button,input,open,read,leave,restore,saved} = ui;
      await button('Hủy').click();
      await input.waitFor({state:'detached'});
      assert.deepEqual(await read(),[]);
      await open();
      await input.pressSequentially('abcdefghijk');
      await saved.waitFor();
      assert.deepEqual(await read(),['abcdefghijk']);
      const version = (await ui.rows())[0].revision;
      await page.waitForTimeout(1150);
      assert.equal((await ui.rows())[0].revision,version);
      await input.fill('edit one');
      await input.fill('edit two');
      const times = [await leave('latest','close')];
      assert.deepEqual(await read(),['latest']);
      await open();
      await restore('latest');
      for (const delay of [40,375]) {
        const value = 'quick ' + delay;
        times.push(await leave(value,'nav',delay));
        await page.getByText(value,{exact:false}).first().waitFor();
        assert.deepEqual(await read(),[value]);
        await button('Mở form tiếp tục').click();
        await restore(value);
      }
      assert.ok(times[0] < 100 && times[1] < 100 && times[2] < 500, JSON.stringify(times));
      console.log(kind,width,'exit ms',times);
      await leave('again',kind==='FARMING_LOG'?'close':'escape');
      await open();
      await restore('again');
      await saved.waitFor();
      await page.reload();
      await open();
      await restore('again');
      assert.equal(ui.state.posts,0);
    });
  }

  test(kind + ': offline local changes, pending reload, no automatic POST', async t => {
    const {page,input,open,saved,restore,read,state,context} = await start(t,form,375);
    await context.setOffline(true);
    await input.fill('offline');
    await saved.waitFor();
    assert.deepEqual(await read(),['offline']);
    await context.setOffline(false);
    await input.fill('pending');
    assert.equal(await saved.count(),0);
    await page.reload();
    await open();
    const [value] = await read();
    assert.ok(['offline','pending'].includes(value));
    console.log(kind, 'pending reload restored:',value);
    await restore(value);
    await page.waitForTimeout(1200);
    assert.equal(state.posts,0);
  });

  test(kind + ': writing errors, rollback after put, storage quota and retry', async t => {
    const {page,input,button,saved,read} = await start(t,form);
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        if (window.fault==='quota') throw new DOMException('QA','QuotaExceededError');
        const req = put.apply(this,args);
        if (window.fault==='rollback') req.onsuccess = () => req.transaction.abort();
        return req;
      };
    });
    for (const mode of ['rollback','quota']) {
      await page.evaluate(v => {window.fault=v},mode);
      await input.fill('latest ' + mode);
      await button('Hủy').click();
      await button('Thử lưu lại bản nháp').waitFor();
      assert.equal(await saved.count(),0);
      assert.equal(await input.inputValue(),'latest ' + mode);
      assert.deepEqual(await read(),[]);
    }
    await page.evaluate(() => {window.fault=null});
    await button('Thử lưu lại bản nháp').click();
    await saved.waitFor();
    assert.deepEqual(await read(),['latest quota']);
  });


  test(kind + ': pagehide starts one local write and never submits', async t => {
    const {page,input,read,saved,state} = await start(t,form);
    await page.evaluate(() => {
      window.writeCount = 0;
      const write = window.store.saveDraft;
      window.store.saveDraft = (...args) => {
        window.writeCount++;
        return write(...args);
      };
    });
    await input.fill('last visible edit');
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
    });
    await saved.waitFor();
    await page.waitForTimeout(1050);
    assert.deepEqual(await read(),['last visible edit']);
    assert.equal(await page.evaluate(() => window.writeCount),1);
    assert.equal(state.posts,0);
  });

  test(kind + ': late draft from another view wins over the pending editor', async t => {
    const {page,input,read,button,saved} = await start(t,form);
    await input.fill('old');
    await saved.waitFor();
    await input.fill('pending here');
    await page.evaluate(async key => {
      const [row] = await window.store.getDraftsByUser('A');
      await window.store.saveDraft({...row, revision:'external', formData:{...row.formData,[key]:'newer elsewhere'}});
    },form[3]);
    await button('Hủy').click();
    await button('Thử lưu lại bản nháp').waitFor();
    assert.deepEqual(await read(),['newer elsewhere']);
    assert.equal(await input.inputValue(),'pending here');
    assert.equal(await saved.count(),0);
  });

  test(kind + ': an invalid row or failed read cannot be overwritten', async t => {
    const {page,button,open,input,rows} = await start(t,form);
    await button('Hủy').click();
    await input.waitFor({state:'detached'});
    await page.evaluate(async type => {
      const draftId = 'A_'+type+'_FORM';
      const draft = {draftId,userId:'A',type,formData:{unknown:42},revision:'bad'};
      const db = await new Promise(resolve => {
        const req=indexedDB.open('NongTroAIDB');
        req.onsuccess=()=>resolve(req.result);
      });
      await new Promise(resolve=>{
        const tx=db.transaction('drafts','readwrite');
        tx.objectStore('drafts').put(draft);
        tx.oncomplete=resolve;
      });
      db.close();
      const original=window.store.getDraft;
      window.store.getDraft=async ()=>{
        window.store.getDraft=original;
        throw new Error('QA read');
      };
    },kind);
    await button(form[1]).first().click();
    await button('Thử đọc lại bản nháp').click();
    await button('Xóa bản nháp hỏng').waitFor();
    await button('Hủy').click();
    await open();
    await button('Xóa bản nháp hỏng').waitFor();
    assert.deepEqual((await rows())[0].formData,{unknown:42});
  });

  test(kind + ': discard or delete while a write is scheduled does not resurrect the row', async t => {
    const {page,input,read,button,open,saved} = await start(t,form);
    await input.fill('discard');
    await saved.waitFor();
    await button('Hủy').click();
    await open();
    await button('Bỏ bản nháp').click();
    await button('Khôi phục').waitFor({state:'detached'});
    assert.deepEqual(await read(),[]);
    await input.fill('new');
    await saved.waitFor();
    await input.fill('pending');
    assert.equal(await page.evaluate(async () => {
      const [row] = await window.store.getDraftsByUser('A');
      return window.store.deleteDraft(row.draftId,{userId:'A',revision:row.revision});
    }),true);
    await page.waitForTimeout(1150);
    assert.deepEqual(await read(),[]);
    assert.equal(await saved.count(),0);
    await page.locator('#drafts').evaluate(el=>el.click());
    await page.getByText('Không có bản nháp nào',{exact:true}).waitFor();
    assert.deepEqual(await read(),[]);
  });

  test(kind + ': input typed while a discard fails is neither saved over the old draft nor blocks the next discard', async t => {
    const {page,input,read,button,open,saved} = await start(t,form);
    await input.fill('old');
    await saved.waitFor();
    await button('Hủy').click();
    await open();
    await page.evaluate(() => {
      const remove = IDBObjectStore.prototype.delete;
      window.hold = true;
      IDBObjectStore.prototype.delete = function(key) {
        const store = this, req = remove.call(store,key);
        const wait = () => { if (window.hold) store.count().onsuccess = wait; else if (!window.allow) store.transaction.abort(); };
        wait();
        return req;
      };
    });
    await button('Bỏ bản nháp').click();
    await input.focus();
    await page.keyboard.type('new');
    await page.waitForTimeout(200);
    await page.evaluate(() => {window.hold=false});
    await button('Khôi phục').waitFor();
    await input.focus();
    await page.keyboard.press('End');
    await page.keyboard.type(' text');
    await page.waitForTimeout(1250);
    assert.deepEqual(await read(),['old']);
    assert.equal(await input.inputValue(),'new text');
    await page.evaluate(() => {window.allow=true});
    await button('Bỏ bản nháp').click();
    await saved.waitFor();
    assert.equal(await button('Khôi phục').count(),0);
    assert.deepEqual(await read(),['new text']);
  });

  test(kind + ': switch during debounce isolates both accounts', async t => {
    const {page,input,read,open,restore,saved} = await start(t,form);
    await input.fill('A saved');
    await saved.waitFor();
    await input.fill('A pending');
    await page.evaluate(()=>window.changeAccount('B'));
    await input.waitFor({state:'detached'});
    await open();
    assert.equal(await input.inputValue(),'');
    assert.deepEqual(await read(),[]);
    await input.fill('B saved');
    await saved.waitFor();
    assert.deepEqual(await read(),['B saved']);
    await page.evaluate(()=>window.changeAccount('A'));
    await input.waitFor({state:'detached'});
    await open();
    await restore('A saved');
  });

  test(kind + ': API 503 keeps the draft, success consumes only the submitted revision', async t => {
    const ui = await start(t,form);
    const {page,input,read,state}=ui;
    await fillValid(ui,kind);
    state.reply=503;
    const submit=page.locator('button[type=submit]:visible').last();
    await submit.click();
    await page.getByText('QA 503',{exact:true}).first().waitFor();
    assert.deepEqual(await read(),['QA nghiệp vụ']);
    assert.equal(state.posts,1);
    state.reply=201;
    await submit.click();
    await input.waitFor({state:'detached'});
    assert.deepEqual(await read(),[]);
    assert.equal(state.posts,2);
  });

  test(kind + ': late API success cannot delete a newer revision', async t => {
    const ui=await start(t,form);
    await fillValid(ui,kind);
    const gate=Promise.withResolvers();
    ui.state.reply=gate.promise;
    const sent=ui.page.waitForRequest(r=>r.method()==='POST');
    await ui.page.locator('button[type=submit]:visible').last().click();
    await sent;
    await ui.page.evaluate(async key=>{
      const [row]=await window.store.getDraftsByUser('A');
      await window.store.saveDraft({...row,revision:'new',formData:{...row.formData,[key]:'new value'}});
    },form[3]);
    gate.resolve(201);
    await ui.input.waitFor({state:'detached'});
    assert.deepEqual(await ui.read(),['new value']);
    assert.equal(ui.state.posts,1);
  });
}

test('FARMING_LOG: attached image survives an immediate exit and restore',async t=>{
  const {page,rows,leave,open,restore}=await start(t,forms[2],375);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  await page.locator('input[type=file]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:image});
  await leave('with photo','close');
  assert.equal((await rows()).length,1);
  const bytes=await page.evaluate(async()=>{
    const [row]=await window.store.getDraftsByUser('A');
    return Array.from(new Uint8Array(await row.images[0].arrayBuffer()));
  });
  assert.deepEqual(bytes,[...image]);
  await open();
  await restore('with photo');
  await page.waitForFunction(()=>document.querySelector('img[src^="blob:"]')?.naturalWidth===1);
});
