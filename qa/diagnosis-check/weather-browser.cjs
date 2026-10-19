'use strict';
const s=require('../independent-codex/session.cjs'),h=require('../independent-codex/browser-helpers.cjs'),{expect}=s.qr('@playwright/test'),{nav,login}=require('./ledger-browser.cjs').helpers;
expect.configure({timeout:5000});
const areaSelect=(p,f)=>p.page.locator('select').filter({has:p.page.locator('option[value="'+f.area._id+'"]')}).first();
async function done(p,n){await expect.poll(()=>p.page.evaluate(()=>window.__weatherDone.filter(x=>x.name==='fetchWeather').length),{timeout:10000}).toBeGreaterThanOrEqual(n);}
async function doneCount(p){return p.page.evaluate(()=>window.__weatherDone.filter(x=>x.name==='fetchWeather').length);}
async function newPage(f,viewport){
 const p=await h.newPage();if(viewport)await p.page.setViewportSize(viewport);p.plans=[];p.logsWeather=[];p.gates=new Set();
 await p.context.addInitScript(()=>{window.__weatherSeq=0;window.__weatherEvents=[];window.__weatherDone=[];window.__geoPending=[];Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(ok,error)=>window.__geoPending.push({ok,error})}});});
 await p.context.route('**',async route=>{const req=route.request(),u=new URL(req.url());
  if(u.origin==='http://127.0.0.1:'+s.frontendPort&&['/weather','/profile'].includes(u.pathname))return route.continue();
  if(u.origin!=='http://127.0.0.1:'+s.backendPort||!/^\/api\/(?:weather\/|cultivation-areas$)/.test(u.pathname))return route.fallback();
  const plan=p.plans.find(x=>(!x.used||x.repeat)&&(!x.match||x.match(u,req)))||{};plan.used=true;
  const log={path:u.pathname,query:u.search,pending:true,userId:s.jwt.decode((req.headers().authorization||'').replace(/^Bearer /,''))?.id};p.logsWeather.push(log);if(plan.gate)p.gates.add(plan.gate);
  let response,text;
  if(plan.network){log.pending=false;plan.seen?.release();return route.abort('failed');}
  if(plan.status){response={status:plan.status};text=JSON.stringify({success:false,message:'QA weather transient error'});}
  else{response=await fetch(u.href,{headers:req.headers().authorization?{Authorization:req.headers().authorization}:{},redirect:'error'});text=await response.text();}
  log.status=response.status;log.backendCompleted=true;try{log.body=JSON.parse(text);}catch{}
  plan.seen?.release();if(plan.gate)await plan.gate.promise;log.pending=false;
  try{return await route.fulfill({status:response.status,contentType:'application/json',body:text});}catch(e){if(!p.contextClosed)throw e;}
 });
 await h.seed(p,f.token,(await s.request('GET','/api/auth/me',undefined,f.token)).data.data.user);await nav(p,'/weather');
 await expect(areaSelect(p,f)).toBeVisible();await expect.poll(()=>p.logsWeather.filter(x=>x.path.endsWith('/forecast')&&!x.pending).length).toBeGreaterThan(0);
 await areaSelect(p,f).selectOption(String(f.area._id));await expect(p.page.getByText('26\u00b0',{exact:true})).toBeVisible();
 return p;
}
async function finish(p){
 for(const g of p.gates)g.release();
 const body=await p.page.locator('body').innerText(),observations=await p.page.evaluate(()=>({setters:window.__weatherEvents,handlers:window.__weatherDone})),shot=s.path.join(s.work,'runtime/screenshots',s.current.id+'.png');
 await p.page.screenshot({path:shot,fullPage:true});s.browserEvidence.push({case:s.current.id,body,observations,logs:p.logsWeather,pageerrors:p.pageerrors,consoleErrors:p.consoleErrors,blocked:p.blocked,screenshot:shot});
 p.contextClosed=true;await p.context.close();s.assert.deepEqual(p.pageerrors,[],'Unexpected pageerror');s.assert.deepEqual(p.blocked,[],'Undeclared browser API');s.assert.ok(!/ErrorBoundary|Something went wrong/.test(body));s.assert.ok(!p.consoleErrors.some(x=>/TypeError|ReferenceError|Maximum update depth|same key/.test(x)),'Render error');
}
const forecast=u=>u.pathname.endsWith('/forecast'),refresh=p=>p.page.getByRole('button',{name:'L\u00e0m m\u1edbi',exact:true});
module.exports=async()=>{
 await s.run('UI-LIVE','Real API UI metrics/forecast and no pageerror; source identity displayed',async()=>{const f=await s.fixture(),p=await newPage(f);try{await expect(p.page.getByText('26\u00b0',{exact:true})).toBeVisible();await expect(p.page.getByText('QA provider clear',{exact:true})).toBeVisible();await expect(p.page.getByText('D\u1eef li\u1ec7u m\u00f4 ph\u1ecfng',{exact:true})).toHaveCount(0);s.assert.ok(p.logsWeather.some(x=>x.body?.data?.location?.cultivationAreaId===String(f.area._id)));}finally{await finish(p);}});
 await s.run('UI-MIXED-SOURCE','Forecast failure keeps actual current but UI explicitly labels simulated forecast',async()=>{const f=await s.fixture();s.providerMode.forecast={error:500};const p=await newPage(f);try{await expect(p.page.getByText('D\u1eef li\u1ec7u m\u00f4 ph\u1ecfng',{exact:true})).toBeVisible();s.assert.equal(p.logsWeather.filter(x=>x.path.endsWith('/forecast')).at(-1).body.data.current.temperature,26);}finally{await finish(p);}});
 for(const fault of [500,429,'network'])await s.run('UI-RETRY-'+fault,'Transient API failure unlocks refresh; retry finishes real UI and keeps session',async()=>{const f=await s.fixture(),p=await newPage(f);try{p.plans=[{match:forecast,...(fault==='network'?{network:true}:{status:fault})}];await refresh(p).click();await expect(p.page.getByRole('button',{name:'Th\u1eed l\u1ea1i',exact:true})).toBeVisible();await refresh(p).click();await expect(p.page.getByText('26\u00b0',{exact:true})).toBeVisible();await expect(refresh(p)).toBeEnabled();s.assert.equal((await h.snapshot(p)).tokenPresent,true);}finally{await finish(p);}});
 await s.run('UI-DUPLICATE-REFRESH','Pending refresh latch counts exactly one request under rapid repeated clicks',async()=>{const f=await s.fixture(),p=await newPage(f),gate=s.latch(),seen=s.latch();try{p.plans=[{match:forecast,gate,seen}];const n=p.logsWeather.length,c=await doneCount(p);await refresh(p).evaluate(b=>{b.click();b.click();b.click();});await s.wait(seen);s.observe({pending:p.logsWeather.slice(n)});s.assert.equal(p.logsWeather.slice(n).filter(x=>x.path.endsWith('/forecast')).length,1);gate.release();await done(p,c+1);await expect(refresh(p)).toBeEnabled();}finally{gate.release();await finish(p);}});
 await s.run('UI-QUICK-ONE','Quick location click triggers one API, not direct plus effect duplicate',async()=>{const f=await s.fixture(),p=await newPage(f);try{await p.page.getByRole('button',{name:'T\u00ecm / Ch\u1ecdn \u0111\u1ecba ph\u01b0\u01a1ng',exact:true}).click();await expect(p.page.getByPlaceholder('Ho\u1eb7c g\u00f5 Huy\u1ec7n / X\u00e3 / T\u1ec9nh (VD: T\u00e2n Ch\u00e2u...)')).toBeVisible();await expect.poll(()=>p.logsWeather.filter(x=>x.pending&&forecast(new URL('http://qa'+x.path))).length).toBe(0);const n=p.logsWeather.length,c=await doneCount(p);await p.page.getByRole('button',{name:'\u0110\u1eafk L\u1eafk',exact:true}).click();await done(p,c+1);await expect.poll(()=>p.logsWeather.filter(x=>x.pending).length).toBe(0);s.observe(p.logsWeather.slice(n));s.assert.equal(p.logsWeather.slice(n).filter(x=>x.path.endsWith('/forecast')).length,1);}finally{await finish(p);}});
 for(const relation of ['AREA','SESSION'])for(const fault of ['SUCCESS','ERROR'])await s.run('UI-'+relation+'-STALE-'+fault,'B weather pending before A released; A cannot write, unlock B or remove new session; B eventually finishes',async()=>{
  const f=await s.fixture(),b=relation==='SESSION'?await s.fixture():f,p=await newPage(f),ag=s.latch(),as=s.latch(),bg=s.latch(),bs=s.latch();
  try{p.plans=[{match:forecast,gate:ag,seen:as,...(fault==='ERROR'?{status:500}:{})}];const c=await doneCount(p);await refresh(p).click();await s.wait(as);
   p.plans.push({match:forecast,gate:bg,seen:bs});if(relation==='SESSION')await login(p,b);else await areaSelect(p,f).selectOption(String(f.areaB._id));
   await s.wait(bs);await p.page.evaluate(()=>{window.__weatherEvents=[];});ag.release();await done(p,c+1);
   s.assert.deepEqual(await p.page.evaluate(()=>window.__weatherEvents),[],'Old handler wrote after resource/session changed');
   await expect(p.page.getByText('26\u00b0',{exact:true})).toHaveCount(0);
   s.assert.equal(p.logsWeather.filter(x=>forecast(new URL('http://qa'+x.path))&&x.pending).length,1);
   await expect(p.page.getByText('\u0110ang c\u1eadp nh\u1eadt th\u1eddi ti\u1ebft & khuy\u1ebfn c\u00e1o canh t\u00e1c...',{exact:true})).toBeVisible();
   const snap=await h.snapshot(p);s.assert.equal(String(snap.user._id||snap.user.id),String(b.user._id));
   bg.release();await done(p,c+2);await expect(p.page.getByText('31\u00b0',{exact:true})).toBeVisible();await expect(refresh(p)).toBeEnabled();
  }finally{ag.release();bg.release();await finish(p);}
 });
 for(const fault of ['SUCCESS','ERROR'])await s.run('UI-UNMOUNT-'+fault,'Actual mounted response exercises setter; departed response handler completes with zero unmounted setters',async()=>{
  const f=await s.fixture(),p=await newPage(f),gate=s.latch(),seen=s.latch();try{
   s.assert.ok(await p.page.evaluate(()=>window.__weatherEvents.some(x=>x.name==='setWeatherData'&&x.mounted)),'Mounted real-response positive control');
   p.plans=[{match:forecast,gate,seen,...(fault==='ERROR'?{status:500}:{})}];const c=await doneCount(p);await refresh(p).click();await s.wait(seen);await nav(p,'/profile');await expect(p.page.getByText('26\u00b0',{exact:true})).toHaveCount(0);await p.page.evaluate(()=>window.__weatherEvents=[]);gate.release();await done(p,c+1);
   s.assert.deepEqual(await p.page.evaluate(()=>window.__weatherEvents.filter(x=>!x.mounted)),[]);s.assert.equal(new URL(p.page.url()).pathname,'/profile');
  }finally{gate.release();await finish(p);}
 });
 for(const code of [1,2,3])await s.run('UI-GPS-'+code,'GPS denial/unavailable/timeout stops loading, no false default data, choosing area still works',async()=>{const f=await s.fixture(),p=await newPage(f);try{await p.page.getByRole('button',{name:'D\u00f9ng v\u1ecb tr\u00ed hi\u1ec7n t\u1ea1i',exact:true}).click();await p.page.evaluate(code=>window.__geoPending.at(-1).error({code}),code);await expect(p.page.getByRole('button',{name:'\u0110\u1ecbnh v\u1ecb l\u1ea1i',exact:true})).toBeEnabled();s.assert.equal(await p.page.getByText('26\u00b0',{exact:true}).count(),0);s.assert.ok(!(await p.page.locator('body').innerText()).includes('V\u1ecb tr\u00ed m\u1eb7c \u0111\u1ecbnh / D\u1eef li\u1ec7u c\u0169'));await p.page.getByRole('button',{name:/^Khu canh t\u00e1c/}).click();await expect(p.page.getByText('31\u00b0',{exact:true})).toBeVisible();}finally{await finish(p);}});
 for(const mode of ['success','error'])await s.run('UI-GPS-LATE-'+mode,'GPS callback after selecting B cannot replace B or show late warning',async()=>{const f=await s.fixture(),p=await newPage(f);try{await p.page.getByRole('button',{name:'D\u00f9ng v\u1ecb tr\u00ed hi\u1ec7n t\u1ea1i',exact:true}).click();await p.page.getByRole('button',{name:/^Khu canh t\u00e1c/}).click();await areaSelect(p,f).selectOption(String(f.areaB._id));await expect(p.page.getByText('31\u00b0',{exact:true})).toBeVisible();await p.page.evaluate(mode=>{const r=window.__geoPending.at(-1);if(mode==='success')r.ok({coords:{latitude:20,longitude:105}});else r.error({code:1});},mode);await expect(p.page.getByText('31\u00b0',{exact:true})).toBeVisible();s.assert.equal(await p.page.getByText('L\u01b0u \u00fd \u0111\u1ecbnh v\u1ecb v\u1ecb tr\u00ed',{exact:true}).count(),0);await p.page.getByRole('button',{name:'D\u00f9ng v\u1ecb tr\u00ed hi\u1ec7n t\u1ea1i',exact:true}).click();s.assert.equal(await p.page.evaluate(()=>window.__geoPending.length),2);}finally{await finish(p);}});
 await s.run('UI-MOBILE','390px weather controls usable without overflow or pageerror',async()=>{const f=await s.fixture(),p=await newPage(f,{width:390,height:844});try{await p.page.setViewportSize({width:390,height:844});await expect.poll(()=>p.page.locator('aside').evaluate(e=>e.getBoundingClientRect().right)).toBeLessThanOrEqual(0);await expect(p.page.getByText('26\u00b0',{exact:true})).toBeVisible();s.assert.ok(await p.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}finally{await finish(p);}});
};

module.exports.helpers={newPage,finish,done,doneCount,nav,login,areaSelect,refresh};
