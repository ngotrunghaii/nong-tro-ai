'use strict';
const s=require('../independent-codex/session.cjs'),h=require('../independent-codex/browser-helpers.cjs'),api=require('./api-cases.cjs'),{expect}=s.qr('@playwright/test');
const front=()=> 'http://127.0.0.1:'+s.frontendPort,back=()=> 'http://127.0.0.1:'+s.backendPort;
const latch=()=>{let release;const promise=new Promise(r=>release=r);return {promise,release};};
async function newPage(options={}){
 const p=await h.newPage();p.changeLogs=[];p.options=options;p.page.setDefaultTimeout(7000);
 await p.context.addInitScript(()=>{
  const set=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window);window.__qaChangeTimers=[];
  window.setTimeout=(fn,delay,...args)=>{
   if(delay!==2000||typeof fn!=='function'||!fn.toString().includes('logout'))return set(fn,delay,...args);
   const item={delay,fired:false,cleared:false};const id=set((...values)=>{item.fired=true;fn(...values);},delay,...args);item.id=id;window.__qaChangeTimers.push(item);return id;
  };
  window.clearTimeout=id=>{const t=window.__qaChangeTimers.find(x=>x.id===id);if(t)t.cleared=true;return clear(id);};
 });
 await p.context.route('**',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===front()&&['/change-password','/profile'].includes(u.pathname))return route.continue();
  if(u.origin!==back()||u.pathname!=='/api/auth/change-password'||req.method()!=='PATCH')return route.fallback();
  const mode=options.mode;options.mode=null;const log={method:'PATCH',path:u.pathname,pending:true,mode:mode||'real'};p.changeLogs.push(log);p.logs.push(log);
  if(mode==='network-before'){log.pending=false;log.failure='before-forward';return route.abort('failed');}
  if(mode==='db500')await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['update'],errorCode:2}});
  const r=await fetch(u.href,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:req.headers().authorization||''},body:req.postDataBuffer(),redirect:'error'}),text=await r.text();
  log.backendStatus=r.status;log.body=s.redact(JSON.parse(text));log.backendCompleted=true;
  if(options.gate)await options.gate.promise;
  if(mode==='network-after'){log.pending=false;log.failure='response-lost-after-commit';return route.abort('failed');}
  log.pending=false;try{await route.fulfill({status:r.status,contentType:'application/json',body:text});}catch(e){log.deliveryError=e.message;}
 });
 return p;
}
async function boot(p,f){
 await p.page.goto(front()+'/login');await expect.poll(async()=>(await h.snapshot(p)).context?.isLoading).toBe(false);
 await p.page.evaluate(({token,user})=>{localStorage.setItem('nong_tro_ai_token',token);localStorage.setItem('nong_tro_ai_user',JSON.stringify(user));},{token:f.token,user:f.sessionUser});
 await p.page.goto(front()+'/change-password');await expect(p.page.getByRole('heading',{name:'Đổi mật khẩu',exact:true})).toBeVisible();
 await expect(p.page.locator('input[name=currentPassword]')).toBeVisible();
 await p.page.evaluate(async()=>{
  const {default:client}=await import('/src/services/apiClient.js');const patch=client.patch.bind(client);
  window.__qaChangeSettled=[];let sequence=0;
  client.patch=(...args)=>{const id=++sequence;return patch(...args).then(response=>{
   setTimeout(()=>window.__qaChangeSettled.push({id,status:response.status}),0);return response;
  },error=>{setTimeout(()=>window.__qaChangeSettled.push({id,status:error.response?.status||'network'}),0);throw error;});};
 });

}
async function fill(p,f,newPassword=api.nextPassword,confirm=newPassword){
 await p.page.locator('input[name=currentPassword]').fill(f.password);await p.page.locator('input[name=newPassword]').fill(newPassword);await p.page.locator('input[name=confirmPassword]').fill(confirm);
}
async function finish(p){
 if(new URL(p.page.url()).pathname==='/login')await expect(p.page.getByRole('heading',{name:'Đăng nhập Nông Trợ AI'})).toBeVisible();
 const body=await p.page.locator('body').innerText(),snapshot=await h.snapshot(p),timers=await p.page.evaluate(()=>window.__qaChangeTimers);
 s.fs.mkdirSync(s.path.join(s.work,'runtime/screenshots'),{recursive:true});const screenshot=s.path.relative(s.root,s.work).replaceAll('\\','/')+'/runtime/screenshots/'+s.current.id+'.png';await p.page.screenshot({path:s.path.join(s.root,screenshot),fullPage:true});
 s.browserEvidence.push({case:s.current.id,url:p.page.url(),body,logs:p.logs,blocked:p.blocked,pageerrors:p.pageerrors,consoleErrors:p.consoleErrors,snapshot,timers,screenshot});
 await p.context.close();s.assert.deepEqual(p.blocked,[]);s.assert.deepEqual(p.pageerrors,[]);s.assert.ok(body.length>50);s.assert.ok(!body.includes('Đã xảy ra sự cố hiển thị'));s.assert.deepEqual(p.consoleErrors.filter(x=>/TypeError|ReferenceError|ErrorBoundary|error occurred/i.test(x)),[]);
}
async function ui(id,expected,fn,options={}){
 if(s.onlyIds&&!s.onlyIds.includes(id))return;
 await s.caseRun(id,'Clean Chromium context + actual guarded HTTP/MongoDB','Fill change-password form; inspect Context/storage/DOM/request latch/database',expected,async()=>{
  s.freshWindow();const f=await api.fixture(),p=await newPage(options);
  try{await boot(p,f);return await fn(p,f);}finally{options.gate?.release();await finish(p);}
 });
}
async function contextLogin(p,f){
 await p.page.evaluate(({user,token})=>{
  const stack=[window.__qaFiberRoot?.current];while(stack.length){const node=stack.pop();if(!node)continue;const v=node.memoizedProps?.value;if(v&&typeof v.login==='function'&&typeof v.logout==='function'){v.login(user,token);return;}if(node.child)stack.push(node.child);if(node.sibling)stack.push(node.sibling);}throw Error('Context unavailable');
 },{user:f.sessionUser,token:f.token});
}
module.exports=async()=>{
 await ui('UI-SUCCESS','Correct success toast then logout/login screen; new credential usable',async(p,f)=>{
  await fill(p,f);await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
  const beforeLogout=await h.snapshot(p);await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});await expect(p.page.getByRole('heading',{name:'Đăng nhập Nông Trợ AI'})).toBeVisible();
  const after=await h.snapshot(p),doc=await s.User.findById(f.user._id),newLogin=await s.request('POST','/api/auth/login',{email:f.email,password:api.nextPassword});
  s.observe({beforeLogout,after,requests:p.changeLogs.length,newMatches:await doc.matchPassword(api.nextPassword),newLogin:newLogin.status});
  s.assert.equal(after.tokenPresent,false);s.assert.equal(after.context.tokenPresent,false);s.assert.equal(newLogin.status,200);s.assert.equal(await doc.matchPassword(f.password),false);
 });
 await ui('UI-WRONG-CURRENT-SESSION','Credential error displayed; valid session must stay on form and allow retry',async(p,f)=>{
  await fill(p,f);await p.page.locator('input[name=currentPassword]').fill('wrong-current');const before=await api.state(f.user._id);
  await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('Mật khẩu hiện tại không đúng.',{exact:true})).toBeVisible();await p.page.waitForTimeout(150);
  const after=await h.snapshot(p),me=await s.request('GET','/api/auth/me',undefined,f.token);
  s.observe({snapshot:after,response:p.changeLogs[0],backendMeStatus:me.status,dbUnchanged:JSON.stringify(before)===JSON.stringify(await api.state(f.user._id))});
  s.assert.equal(me.status,200);s.assert.equal(after.path,'/change-password');s.assert.equal(after.tokenPresent,true);s.assert.equal(after.context.tokenPresent,true);s.assert.deepEqual(await api.state(f.user._id),before);
  await p.page.locator('input[name=currentPassword]').fill(f.password);await p.page.locator('button[type=submit]').click();
  await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});s.assert.equal(p.changeLogs[1].backendStatus,200);
 });
 await ui('UI-CONFIRM-MISMATCH','Clear mismatch toast and no request',async(p,f)=>{await fill(p,f,api.nextPassword,'different');await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('Mật khẩu mới và xác nhận không khớp',{exact:true})).toBeVisible();s.assert.equal(p.changeLogs.length,0);return {requests:0};});
 for(const field of ['currentPassword','newPassword','confirmPassword']){
  await ui('UI-REQUIRED-'+field,'Native required validation identifies missing field; no request',async(p,f)=>{
   await fill(p,f);await p.page.locator('input[name='+field+']').fill('');await p.page.locator('button[type=submit]').click();const validity=await p.page.locator('input[name='+field+']').evaluate(e=>({missing:e.validity.valueMissing,message:e.validationMessage,focused:document.activeElement===e}));s.observe({field,validity,requests:p.changeLogs.length});s.assert.equal(validity.missing,true);s.assert.equal(validity.focused,true);s.assert.equal(p.changeLogs.length,0);
  });
 }
 await ui('UI-MINIMUM-CONSISTENCY','Frontend and API agree on password at their supported minimum',async(p,f)=>{
  await fill(p,f,'a'.repeat(6));await p.page.locator('button[type=submit]').click();
  await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
  s.observe({frontendRequests:p.changeLogs.length,frontendMinimum:6,backendStatus:p.changeLogs[0]?.backendStatus});s.assert.equal(p.changeLogs.length,1);s.assert.equal(p.changeLogs[0].backendStatus,200);
 });
 const gate=latch();
 await ui('UI-PENDING-CLICK-LATCH','One request while real response held; submit disabled; continuous clicks cannot resubmit',async(p,f)=>{
  await fill(p,f);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);
  await expect(p.page.locator('button[type=submit]')).toBeDisabled();const rect=await p.page.locator('button[type=submit]').boundingBox();for(let i=0;i<6;i++)await p.page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
  const actual={requestsWhilePending:p.changeLogs.length,pending:p.changeLogs.every(x=>x.pending),disabledInputs:await p.page.locator('input:disabled').count(),dbNewMatches:await (await s.User.findById(f.user._id)).matchPassword(api.nextPassword)};s.observe(actual);s.assert.equal(actual.requestsWhilePending,1);s.assert.equal(actual.pending,true);
  gate.release();await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});
 },{gate});
 const submitGate=latch();
 await ui('UI-PENDING-SUBMIT-EVENTS','Loading handler ignores repeated form submit events, not only disabled-button clicks',async(p,f)=>{
  await fill(p,f);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);
  await p.page.locator('form').evaluate(form=>{for(let i=0;i<4;i++)form.requestSubmit();});await p.page.waitForTimeout(400);
  s.observe({requestsWhilePending:p.changeLogs.length,backendStatuses:p.changeLogs.map(x=>x.backendStatus),method:'Native form.requestSubmit events; distinct from physical disabled-button clicks'});
  s.assert.equal(p.changeLogs.length,1);submitGate.release();await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});s.assert.equal(await(await s.User.findById(f.user._id)).matchPassword(api.nextPassword),true);
 },{gate:submitGate});
 for(const mode of ['db500','network-before']){
  await ui('UI-ERROR-'+mode,'Failure toast; form usable; retry succeeds with real update',async(p,f)=>{
   const before=await api.state(f.user._id);await fill(p,f);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.pending).toBe(false);
   await expect(p.page.locator('button[type=submit]')).toBeEnabled();const afterError=await api.state(f.user._id);s.assert.deepEqual(afterError,before);
   const body=await p.page.locator('body').innerText();await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});s.observe({before,afterError,bodyAfterError:body,logs:p.changeLogs,newMatches:await (await s.User.findById(f.user._id)).matchPassword(api.nextPassword)});
  },{mode});
 }
 await ui('UI-LOSS-AFTER-COMMIT','Document committed DB despite lost response; retry does not apply second update',async(p,f)=>{
  await fill(p,f);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.pending).toBe(false);await expect(p.page.locator('button[type=submit]')).toBeEnabled();
  const committed=await api.state(f.user._id),doc=await s.User.findById(f.user._id);s.assert.equal(await doc.matchPassword(api.nextPassword),true);
  await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[1]?.backendStatus).toBe(401);await expect(p.page).toHaveURL(front()+'/login');const after=await api.state(f.user._id),newLogin=await s.request('POST','/api/auth/login',{email:f.email,password:api.nextPassword});
  s.observe({committed,after,logs:p.changeLogs,snapshot:await h.snapshot(p),newLogin:newLogin.status});s.assert.deepEqual(after,committed);s.assert.equal(newLogin.status,200);
 },{mode:'network-after'});
 const timeout=latch();
 await ui('UI-TIMEOUT','Actual Axios10s timeout leaves usable form; observe committed state and retry',async(p,f)=>{
  await fill(p,f);const start=s.realNow();await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);
  await expect(p.page.getByText('Đổi mật khẩu thất bại',{exact:true})).toBeVisible({timeout:15000});await expect(p.page.locator('button[type=submit]')).toBeEnabled();const elapsed=s.realNow()-start,committed=await api.state(f.user._id);
  timeout.release();p.options.gate=null;await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL(front()+'/login');
  s.observe({elapsed,committed,after:await api.state(f.user._id),logs:p.changeLogs});s.assert.ok(elapsed>=9500);s.assert.deepEqual(await api.state(f.user._id),committed);
 },{gate:timeout});
 await ui('UI-RATE-429','Actual authLimiter429 feedback; form recovers after quota expiry',async(p,f)=>{
  for(let i=0;i<10;i++)s.assert.equal((await s.change(api.body(f,{confirmPassword:'mismatch'}),f.token)).status,400);
  await fill(p,f);await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('Bạn đã thực hiện quá nhiều yêu cầu, vui lòng thử lại sau.',{exact:true})).toBeVisible();await expect(p.page.locator('button[type=submit]')).toBeEnabled();s.assert.equal(p.changeLogs[0].backendStatus,429);
  s.freshWindow();await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});s.observe({statuses:p.changeLogs.map(x=>x.backendStatus),quotaRecovery:'Date.now offset >15min, original limiter unchanged'});
 });
 for(const phase of ['pending','after-success']){
  const late=latch();
  await ui('UI-LATE-'+phase,'Leaving form and establishing another valid session must survive old response/timer',async(p,f)=>{
   await fill(p,f);await p.page.locator('button[type=submit]').click();
   if(phase==='pending')await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);else await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
   await p.page.getByRole('button',{name:'Quay lại Hồ sơ',exact:true}).click();await expect(p.page).toHaveURL(front()+'/profile');await expect(p.page.locator('input[name=currentPassword]')).toHaveCount(0);
   const replacement=await api.fixture();await contextLogin(p,replacement);const before=await h.snapshot(p);late.release();await expect.poll(()=>p.page.evaluate(()=>window.__qaChangeSettled.length)).toBe(1);await p.page.waitForTimeout(2400);
   const after=await h.snapshot(p),timers=await p.page.evaluate(()=>window.__qaChangeTimers);s.observe({before,after,timers,oldAccountNewPasswordMatches:await (await s.User.findById(f.user._id)).matchPassword(api.nextPassword)});
   s.assert.equal(after.path,'/profile');s.assert.equal(after.tokenPresent,true);s.assert.equal(after.context.user._id,replacement.sessionUser._id);
  },phase==='pending'?{gate:late}:{});
 }
 await ui('UI-LABELS','Each visible label associated with input; eye controls have accessible names',async p=>{
  const inputs=await p.page.locator('form input').evaluateAll(es=>es.map(e=>({name:e.name,labels:e.labels.length,ariaLabel:e.getAttribute('aria-label')}))),eyes=await p.page.locator('form button[type=button]').evaluateAll(es=>es.map(e=>({text:e.innerText,ariaLabel:e.getAttribute('aria-label'),title:e.getAttribute('title')})));
  s.observe({inputs,eyes});s.assert.ok(inputs.every(e=>e.labels>0||e.ariaLabel));s.assert.ok(eyes.every(e=>e.text||e.ariaLabel||e.title));
 });
 for(const width of [1440,375,320]){
  await ui('UI-LAYOUT-KEYBOARD-'+width,'Layout controls fit viewport; keyboard reaches fields and Enter changes password',async(p,f)=>{
   await p.page.setViewportSize({width,height:width===1440?1000:812});await p.page.getByRole('heading',{name:'Đổi mật khẩu',exact:true}).waitFor();
   const layout=await p.page.locator('form').evaluate(form=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,controls:[...form.querySelectorAll('input,button[type=submit]')].map(e=>{const r=e.getBoundingClientRect();return {name:e.name||'submit',left:r.left,right:r.right,width:r.width,height:r.height};})}));s.observe(layout);
   const imagePath=s.path.join(s.work,'runtime/screenshots/FORM-'+width+'.png');await p.page.screenshot({path:imagePath,fullPage:true});s.assert.ok(layout.scrollWidth<=width);s.assert.ok(layout.controls.every(e=>e.left>=0&&e.right<=width&&e.width>30));
   await fill(p,f);await p.page.locator('input[name=currentPassword]').focus();const focus=[];for(let i=0;i<7;i++){focus.push(await p.page.evaluate(()=>document.activeElement.name||document.activeElement.type));await p.page.keyboard.press('Tab');}
   s.observe({layout,focus});s.assert.deepEqual(focus,['currentPassword','button','newPassword','button','confirmPassword','button','submit']);
   await p.page.locator('input[name=confirmPassword]').press('Enter');await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});await expect(p.page.getByRole('heading',{name:'Đăng nhập Nông Trợ AI'})).toBeVisible();
  });
 }
};


module.exports.helpers={ui,fill,contextLogin,latch};
