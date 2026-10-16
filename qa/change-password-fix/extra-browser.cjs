'use strict';
const s=require('../independent-codex/session.cjs');
const {expect}=s.qr('@playwright/test');
const {ui,fill,contextLogin,latch}=require('./browser-cases.cjs').helpers;
const h=require('../independent-codex/browser-helpers.cjs');
const front=()=>`http://127.0.0.1:${s.frontendPort}`;
const requestMe=p=>p.page.evaluate(async()=>{const {default:client}=await import('/src/services/apiClient.js');try{const r=await client.get('/auth/me');return {status:r.status};}catch(e){return {status:e.response?.status,code:e.response?.data?.code};}});

module.exports=async(options={})=>{
 for(const mode of ['expired','revoked','locked'])await ui('UI-SESSION-'+mode,'Actual invalid/locked session clears Context and redirects to login',async(p,f)=>{
  if(mode==='expired'){
   const expired=s.jwt.sign({id:String(f.user._id),role:'farmer',authVersion:0},s.secret,{expiresIn:-10});
   await p.page.evaluate(value=>import('/src/utils/authStorage.js').then(({authStorage})=>authStorage.setToken(value)),expired);
  }else if(mode==='revoked')await s.User.updateOne({_id:f.user._id},{$inc:{authVersion:1}});
  else await s.User.updateOne({_id:f.user._id},{$set:{isActive:false}});
  const response=await requestMe(p);await expect(p.page).toHaveURL(front()+'/login');
  await expect(p.page.getByRole('heading',{name:'Đăng nhập Nông Trợ AI'})).toBeVisible();
  const snapshot=await h.snapshot(p);s.observe({mode,response,snapshot});
  s.assert.equal(response.status,mode==='locked'?403:401);s.assert.equal(response.code,mode==='locked'?'ACCOUNT_LOCKED':'SESSION_INVALID');s.assert.equal(snapshot.tokenPresent,false);s.assert.equal(snapshot.context.tokenPresent,false);
 });
 if(options.onlySession) return;
 if(options.onlySession) return;
 await ui('UI-FORBIDDEN-KEEPS-SESSION','403 FORBIDDEN from admin route does not clear the valid farmer session',async(p,f)=>{
  const response=await p.page.evaluate(async()=>{const {default:client}=await import('/src/services/apiClient.js');try{await client.get('/admin/health');return {status:200};}catch(e){return {status:e.response?.status,code:e.response?.data?.code};}});
  const snapshot=await h.snapshot(p);s.observe({response,snapshot,meStatus:(await s.request('GET','/api/auth/me',undefined,f.token)).status});
  s.assert.equal(response.status,403);s.assert.equal(response.code,'FORBIDDEN');s.assert.equal(snapshot.path,'/change-password');s.assert.equal(snapshot.tokenPresent,true);s.assert.equal(snapshot.context.tokenPresent,true);
 });
 for(const phase of ['pending','after-success']){
  const gate=latch();
  await ui('UI-INPLACE-SESSION-'+phase,'New Context session survives stale response or success timer while form remains mounted',async(p,f)=>{
   await fill(p,f);await p.page.locator('button[type=submit]').click();
   if(phase==='pending')await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);
   else await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
   const replacement=await require('./api-cases.cjs').fixture();await contextLogin(p,replacement);
   const before=await h.snapshot(p);gate.release();await p.page.waitForTimeout(2400);
   const after=await h.snapshot(p);s.observe({phase,before,after,requests:p.changeLogs.length,oldAccountUpdated:await(await s.User.findById(f.user._id)).matchPassword(require('./api-cases.cjs').nextPassword)});
   s.assert.equal(after.path,'/change-password');s.assert.equal(after.tokenPresent,true);s.assert.equal(after.context.user._id,replacement.sessionUser._id);await expect(p.page.locator('button[type=submit]')).toBeEnabled();
  },phase==='pending'?{gate}:{});
 }
 await ui('UI-SAME-TOKEN-REVISION','Reusing identical new token string as another Context login does not let old success timer logout it',async(p,f)=>{
  await fill(p,f);await p.page.locator('button[type=submit]').click();
  await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
  const fresh=await s.request('POST','/api/auth/login',{email:f.email,password:require('./api-cases.cjs').nextPassword});s.assert.equal(fresh.status,200);
  await contextLogin(p,{sessionUser:fresh.data.data.user,token:fresh.data.data.token});
  await contextLogin(p,{sessionUser:fresh.data.data.user,token:fresh.data.data.token});
  await p.page.waitForTimeout(2400);const snapshot=await h.snapshot(p);
  const submitEnabled=await p.page.locator('button[type=submit]').isEnabled();s.observe({snapshot,submitEnabled,meStatus:(await s.request('GET','/api/auth/me',undefined,fresh.data.data.token)).status});s.assert.equal(snapshot.path,'/change-password');s.assert.equal(snapshot.tokenPresent,true);s.assert.equal(snapshot.context.user._id,f.sessionUser._id);s.assert.equal(submitEnabled,true);
 });
 for(const [kind,prefix] of [['ASCII','A'.repeat(72)],['VIETNAMESE','ấ'.repeat(24)],['EMOJI','😀'.repeat(18)]])await ui('UI-MAX-BYTES-'+kind,'73-byte candidate rejected locally without request; 72-byte retry reaches actual backend',async(p,f)=>{
  const before=await require('./api-cases.cjs').state(f.user._id);await fill(p,f,prefix+'X');await p.page.locator('button[type=submit]').click();
  await expect(p.page.getByText('Mật khẩu mới không được vượt quá 72 byte UTF-8',{exact:true})).toBeVisible();
  s.assert.equal(p.changeLogs.length,0);s.assert.deepEqual(await require('./api-cases.cjs').state(f.user._id),before);
  await fill(p,f,prefix);await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',{exact:true})).toBeVisible();
  s.observe({kind,rejectedBytes:Buffer.byteLength(prefix+'X'),acceptedBytes:Buffer.byteLength(prefix),requests:p.changeLogs.length,status:p.changeLogs[0]?.backendStatus});s.assert.equal(p.changeLogs.length,1);s.assert.equal(p.changeLogs[0].backendStatus,200);
 });
 await ui('UI-EYE-ACCESSIBLE-STATE','Each eye control has a field-specific stateful accessible name and toggles visibility',async p=>{
  const observations=[];
  for(const [field,label] of [['currentPassword','mật khẩu hiện tại'],['newPassword','mật khẩu mới'],['confirmPassword','xác nhận mật khẩu mới']]){
   const button=p.page.getByRole('button',{name:`Hiện ${label}`});await expect(button).toBeVisible();await button.click();
   const input=p.page.locator(`input[name=${field}]`);await expect(input).toHaveAttribute('type','text');await expect(p.page.getByRole('button',{name:`Ẩn ${label}`})).toBeVisible();
   await p.page.getByRole('button',{name:`Ẩn ${label}`}).click();await expect(input).toHaveAttribute('type','password');observations.push({field,labels:await input.evaluate(e=>e.labels.length)});
  }
  s.observe({observations});s.assert.ok(observations.every(x=>x.labels===1));
 });
 for(const width of [375,320])await ui('UI-MOBILE-STABLE-'+width,'After sidebar animation, labels/inputs/submit centers remain visible and clickable',async(p,f)=>{
  await p.page.setViewportSize({width,height:812});await p.page.waitForTimeout(600);
  const geometry=await p.page.locator('form').evaluate(form=>({scrollWidth:document.documentElement.scrollWidth,controls:[...form.querySelectorAll('input,button[type=submit]')].map(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return {name:e.name||'submit',left:r.left,right:r.right,hit:hit===e||e.contains(hit)};})}));
  s.observe({width,geometry});s.assert.ok(geometry.scrollWidth<=width);s.assert.ok(geometry.controls.every(x=>x.left>=0&&x.right<=width&&x.hit));
  await fill(p,f);await p.page.locator('input[name=confirmPassword]').press('Enter');await expect(p.page).toHaveURL(front()+'/login',{timeout:7000});
 });
};
