'use strict';
const s=require('../independent-codex/session.cjs'),h=require('../independent-codex/browser-helpers.cjs');
const {expect}=s.qr('@playwright/test');
const front=()=> 'http://127.0.0.1:'+s.frontendPort;
const back=()=> 'http://127.0.0.1:'+s.backendPort;
const latch=()=>{let release;const promise=new Promise(r=>release=r);return {promise,release};};
async function newPage(options={}){
 const p=await h.newPage();p.options=options;p.registerLogs=[];p.page.setDefaultTimeout(8000);
 // Extend the audited default-deny router for registration only.
 await p.context.route('**',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===front()&&['/register','/forgot-password'].includes(u.pathname))return route.continue();
  if(u.origin!==back()||u.pathname!=='/api/auth/register'||req.method()!=='POST')return route.fallback();
  const log={method:'POST',path:u.pathname,pending:true,transport:options.mode||'real',at:new Date().toISOString()};p.logs.push(log);p.registerLogs.push(log);
  const mode=options.mode;options.mode=null;
  if(mode==='network-before'){log.pending=false;log.failure='before-backend';return route.abort('internetdisconnected');}
  if(mode==='db500'){
   await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['insert'],errorCode:2}});
  }
  const response=await fetch(u.href,{method:'POST',headers:{'Content-Type':'application/json'},body:req.postDataBuffer(),redirect:'error'}),text=await response.text();
  log.backendStatus=response.status;log.body=s.redact(JSON.parse(text));log.backendCompleted=true;
  if(options.gate)await options.gate.promise;
  if(mode==='network-after'){log.pending=false;log.failure='response-lost-after-commit';return route.abort('failed');}
  log.pending=false;
  try{await route.fulfill({status:response.status,contentType:'application/json',body:text});}catch(e){log.deliveryError=e.message;}
 });
 return p;
}
async function fill(p,email){
 await p.page.locator('input[name=fullName]').fill('QA Browser');
 await p.page.locator('input[name=email]').fill(email);
 await p.page.locator('input[name=phone]').fill('0900000000');
 await p.page.locator('input[name=password]').fill(s.password);
}
async function clean(p){
 const body=await p.page.locator('body').innerText();s.assert.ok(body.length>50);s.assert.ok(!body.includes('Đã xảy ra sự cố hiển thị'));s.assert.deepEqual(p.pageerrors,[]);s.assert.deepEqual(p.consoleErrors.filter(x=>/TypeError|ReferenceError|ErrorBoundary|error occurred/i.test(x)),[]);s.assert.deepEqual(p.blocked,[]);
}
async function finish(p){
 const id=s.current.id;let failure;
 try{await clean(p);}catch(e){failure=e;}
 const screenshot=s.path.join(s.work,'runtime/screenshots',id+'.png');
 try{
  s.fs.mkdirSync(s.path.dirname(screenshot),{recursive:true});
  await p.page.screenshot({path:screenshot,fullPage:true});
  s.browserEvidence.push({case:id,url:p.page.url(),body:await p.page.locator('body').innerText(),logs:p.logs,blocked:p.blocked,pageerrors:p.pageerrors,consoleErrors:p.consoleErrors,screenshot:s.path.relative(s.root,screenshot).replaceAll('\\','/')});
 }finally{await p.context.close();}
 if(failure)throw failure;
}
async function ui(id,expected,fn,options={}){
 await s.caseRun(id,'Clean Chromium context; original React + real QA registration backend','Interact with registration form; inspect DOM, requests, database, screenshot',expected,async()=>{
  const p=await newPage(options);try{return await fn(p);}finally{options.gate?.release();await finish(p);}
 });
}
module.exports=async()=>{
 await ui('UI-SUCCESS','One real account; success feedback; login page prefilled; no auto session; new account logs in',async p=>{
  const email='ui-success@codex-qa.invalid';await p.page.goto(front()+'/register');await fill(p,email);
  await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-emerald-50')).toBeVisible();
  const successBody=await p.page.locator('body').innerText();await p.page.screenshot({path:s.path.join(s.work,'runtime/success-feedback.png'),fullPage:true});
  await expect(p.page).toHaveURL(front()+'/login');await expect(p.page.locator('h1')).toHaveText('Đăng nhập Nông Trợ AI');
  await expect(p.page.locator('input[name=email]')).toHaveValue(email);
  const storage=await p.page.evaluate(()=>({token:!!localStorage.getItem('nong_tro_ai_token'),user:!!localStorage.getItem('nong_tro_ai_user')}));
  s.assert.deepEqual(storage,{token:false,user:false});s.assert.equal(await s.User.countDocuments({email}),1);
  await p.page.locator('input[name=password]').fill(s.password);await p.page.locator('button[type=submit]').click();
  await expect(p.page).toHaveURL(front()+'/overview');await expect(p.page.locator('h1').first()).toBeVisible();
  const finalBody=await p.page.locator('body').innerText();s.assert.match(finalBody,/Tổng quan/);
  s.observe({successBody,storageAfterRegistration:storage,finalUrl:p.page.url(),accountCount:await s.User.countDocuments({email}),registerRequests:p.registerLogs.length});
 });
 for(const field of ['fullName','email','password']){
  await ui('UI-MISSING-'+field,'Clear required-field feedback; zero registration requests; usable form',async p=>{
   await p.page.goto(front()+'/register');await fill(p,'ui-missing@codex-qa.invalid');await p.page.locator('input[name='+field+']').fill('');await p.page.locator('button[type=submit]').click();
   await expect(p.page.locator('.bg-red-50')).toContainText('Vui lòng điền đầy đủ');s.assert.equal(p.registerLogs.length,0);await expect(p.page.locator('button[type=submit]')).toBeEnabled();return {message:await p.page.locator('.bg-red-50').innerText(),requests:0};
  });
 }
 await ui('UI-SHORT-PASSWORD','Length 5 rejected locally with explanation',async p=>{await p.page.goto(front()+'/register');await fill(p,'ui-short@codex-qa.invalid');await p.page.locator('input[name=password]').fill('12345');await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-red-50')).toContainText('ít nhất 6');s.assert.equal(p.registerLogs.length,0);});
 await ui('UI-INVALID-EMAIL','Native email validation; zero network calls',async p=>{await p.page.goto(front()+'/register');await fill(p,'invalid-email');await p.page.locator('button[type=submit]').click();const validity=await p.page.locator('input[name=email]').evaluate(e=>({valid:e.validity.valid,message:e.validationMessage}));s.observe(validity);s.assert.equal(validity.valid,false);s.assert.ok(validity.message);s.assert.equal(p.registerLogs.length,0);});
 const pending=latch();
 await ui('UI-PENDING-LATCH','Count exactly one request while actual backend response is held; disable submit/fields; recover',async p=>{
  const email='ui-pending@codex-qa.invalid';await p.page.goto(front()+'/register');await fill(p,email);await p.page.locator('button[type=submit]').click();
  await expect.poll(()=>p.registerLogs.filter(x=>x.backendCompleted).length).toBe(1);
  await expect(p.page.locator('button[type=submit]')).toBeDisabled();await expect(p.page.locator('button[type=submit]')).toContainText('Đang xử lý');
  const box=await p.page.locator('button[type=submit]').boundingBox();for(let i=0;i<5;i++)await p.page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await p.page.locator('form').evaluate(f=>{for(let i=0;i<5;i++)f.requestSubmit();});
  await p.page.waitForTimeout(350);
  const actual={requestsWhilePending:p.registerLogs.length,pending:p.registerLogs.every(x=>x.pending),disabledInputs:await p.page.locator('input:disabled').count(),dbCount:await s.User.countDocuments({email})};s.observe(actual);
  s.assert.equal(actual.requestsWhilePending,1);s.assert.equal(actual.pending,true);s.assert.equal(actual.disabledInputs,4);
  pending.release();await expect(p.page).toHaveURL(front()+'/login');s.assert.equal(await s.User.countDocuments({email}),1);
 },{gate:pending});
 await ui('UI-DUPLICATE-RETRY','409 message; retry same email stays one record; new email succeeds',async p=>{
  await p.page.goto(front()+'/register');await fill(p,s.createdEmail);
  for(let i=0;i<2;i++){await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-red-50')).toContainText('đã được đăng ký');await expect(p.page.locator('button[type=submit]')).toBeEnabled();}
  const count=await s.User.countDocuments({email:s.createdEmail});s.assert.equal(count,1);
  await p.page.locator('input[name=email]').fill('ui-retry@codex-qa.invalid');await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL(front()+'/login');return {originalEmailCount:count,statuses:p.registerLogs.map(x=>x.backendStatus)};
 });
 for(const mode of ['db500','network-before','network-after']){
  await ui('UI-ERROR-'+mode,'Error message; enabled form; retry creates at most one account',async p=>{
   const email='ui-'+mode+'@codex-qa.invalid';await p.page.goto(front()+'/register');await fill(p,email);await p.page.locator('button[type=submit]').click();
   await expect(p.page.locator('.bg-red-50')).toBeVisible();await expect(p.page.locator('button[type=submit]')).toBeEnabled();
   const message=await p.page.locator('.bg-red-50').innerText(),beforeRetry=await s.User.countDocuments({email});
   await p.page.locator('button[type=submit]').click();
   if(mode==='network-after')await expect(p.page.locator('.bg-red-50')).toContainText('đã được đăng ký');else await expect(p.page).toHaveURL(front()+'/login');
   const afterRetry=await s.User.countDocuments({email});s.observe({message,beforeRetry,afterRetry,logs:p.registerLogs});s.assert.equal(beforeRetry,mode==='network-after'?1:0);s.assert.equal(afterRetry,1);
   if(mode==='db500')s.assert.equal(p.registerLogs[0].backendStatus,500);
  },{mode});
 }
 const timeout=latch();
 await ui('UI-TIMEOUT','Actual Axios 10000ms timeout; form usable; retry after committed response cannot duplicate',async p=>{
  const email='ui-timeout@codex-qa.invalid';await p.page.goto(front()+'/register');await fill(p,email);const started=Date.now();await p.page.locator('button[type=submit]').click();
  await expect.poll(()=>p.registerLogs[0]?.backendCompleted).toBe(true);await expect(p.page.locator('.bg-red-50')).toBeVisible({timeout:15000});const elapsed=Date.now()-started;await expect(p.page.locator('button[type=submit]')).toBeEnabled();
  timeout.release();p.options.gate=null;await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-red-50')).toContainText('đã được đăng ký');s.observe({elapsed,dbCount:await s.User.countDocuments({email}),message:await p.page.locator('.bg-red-50').innerText()});s.assert.ok(elapsed>=9500);s.assert.equal(await s.User.countDocuments({email}),1);
 },{gate:timeout});
 const late=latch();
 await ui('UI-LATE-UNMOUNT','Response after leaving registration must not redirect the newly visited page',async p=>{
  await p.page.goto(front()+'/login');await p.page.locator('a[href="/register"]').click();await fill(p,'ui-late@codex-qa.invalid');await p.page.locator('button[type=submit]').click();
  await expect.poll(()=>p.registerLogs[0]?.backendCompleted).toBe(true);await p.page.goBack();await expect(p.page).toHaveURL(front()+'/login');
  await p.page.locator('a[href="/forgot-password"]').click();await expect(p.page).toHaveURL(front()+'/forgot-password');const before=p.page.url();late.release();await p.page.waitForTimeout(2200);
  s.observe({before,after:p.page.url(),body:await p.page.locator('body').innerText(),dbCount:await s.User.countDocuments({email:'ui-late@codex-qa.invalid'})});s.assert.equal(p.page.url(),before);
 },{gate:late});
 await ui('UI-SUCCESS-MESSAGE','Success text accurately describes available login',async p=>{
  await p.page.goto(front()+'/register');await fill(p,'ui-copy@codex-qa.invalid');await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-emerald-50')).toBeVisible();const message=await p.page.locator('.bg-emerald-50').innerText();s.observe({message});s.assert.equal(message,'Đăng ký thành công. Vui lòng đăng nhập để sử dụng hệ thống.');
 });
 await ui('UI-SUCCESS-RESUBMIT','Repeated submit after success does not replace success with a validation error',async p=>{
  await p.page.goto(front()+'/register');await fill(p,'ui-success-repeat@codex-qa.invalid');await p.page.locator('button[type=submit]').click();await expect(p.page.locator('.bg-emerald-50')).toBeVisible();
  await expect(p.page.locator('button[type=submit]')).toBeDisabled();
  const button=await p.page.locator('button[type=submit]').boundingBox();await p.page.mouse.click(button.x+5,button.y+5);
  await p.page.locator('form').evaluate(f=>{for(let i=0;i<5;i++)f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
  const body=await p.page.locator('body').innerText();s.observe({body,requests:p.registerLogs.length,errorVisible:await p.page.locator('.bg-red-50').count()});s.assert.equal(await p.page.locator('.bg-red-50').count(),0);s.assert.equal(p.registerLogs.length,1);
 });
 for(const viewport of [{width:1440,height:1000},{width:375,height:812},{width:320,height:640}]){
  await ui('UI-LAYOUT-'+viewport.width,'No horizontal overflow or clipped controls; keyboard Tab order and Enter submit',async p=>{
   await p.page.setViewportSize(viewport);await p.page.goto(front()+'/register');await expect(p.page.locator('input[name=fullName]')).toBeVisible();await expect(p.page.locator('h1')).toHaveText('Đăng ký tài khoản');await p.page.screenshot({path:s.path.join(s.work,'runtime/screenshots/REGISTER-'+viewport.width+'.png'),fullPage:true});
   const layout=await p.page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('input,button[type=submit]')].map(e=>{const r=e.getBoundingClientRect();return {name:e.name||'submit',x:r.x,right:r.right,width:r.width,height:r.height};})}));
   const focus=[];for(let i=0;i<5;i++){await p.page.keyboard.press('Tab');focus.push(await p.page.evaluate(()=>document.activeElement.name||document.activeElement.type));}
   s.observe({viewport,layout,focus});s.assert.ok(layout.scrollWidth<=viewport.width);s.assert.ok(layout.controls.every(x=>x.x>=0&&x.right<=viewport.width&&x.height>=44));s.assert.deepEqual(focus,['fullName','email','phone','password','submit']);
   await fill(p,'ui-keyboard-'+viewport.width+'@codex-qa.invalid');await p.page.locator('input[name=password]').press('Enter');await expect(p.page).toHaveURL(front()+'/login');
  });
 }
 await ui('UI-ACCESSIBLE-LABELS','Visible labels are programmatically associated with each input',async p=>{
  await p.page.goto(front()+'/register');await expect(p.page.locator('input[name=fullName]')).toBeVisible();const labels=await p.page.locator('input').evaluateAll(es=>es.map(e=>({name:e.name,labels:e.labels?.length||0,ariaLabel:e.getAttribute('aria-label')})));s.observe(labels);s.assert.ok(labels.every(x=>x.labels>0||x.ariaLabel));
 });
 await ui('UI-429','Real registration limit: Vietnamese message, all fields kept, button usable, no account; retry succeeds after the window',async p=>{
  s.offset+=61*60000;for(let i=0;i<20;i++)s.assert.equal((await s.register({fullName:'QA',email:'ui-limit-'+i+'@codex-qa.invalid',password:s.password},false,'127.0.0.1')).status,201);
  const email='ui-429@codex-qa.invalid',button=p.page.locator('button[type=submit]');await p.page.goto(front()+'/register');await fill(p,email);const values=()=>p.page.locator('form input').evaluateAll(es=>es.map(e=>e.value)),typed=await values();await button.click();
  await expect(p.page.locator('.bg-red-50')).toContainText(/quá nhiều yêu cầu đăng ký, vui lòng thử lại sau \d+ phút/);await expect(button).toBeEnabled();s.assert.deepEqual(await values(),typed);s.assert.equal(await s.User.countDocuments({email}),0);
  s.offset+=61*60000;await button.click();await expect(p.page).toHaveURL(front()+'/login');s.assert.equal(await s.User.countDocuments({email}),1);s.observe({message:'shown',fieldsKept:typed.length,createdAfterWindow:1});
 });
 s.results.push({id:'UI-CONFIRM-MISMATCH',status:'NOT RUN',condition:'No confirm-password field or validation at registration',steps:'Source + UI inspection; API-CONFIRM-UNSUPPORTED',actual:'UI_DESIGN says optional if needed; no new mandatory product rule inferred.'});
};


module.exports.helpers={ui,fill,newPage,finish,front,back,latch};
