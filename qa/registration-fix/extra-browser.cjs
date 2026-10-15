'use strict';
const s=require('../independent-codex/session.cjs'),{expect}=s.qr('@playwright/test');
const {ui,fill,front,latch}=require('./browser.cjs').helpers;
const instrument=async p=>p.context.addInitScript(()=>{
 const set=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window);window.__qaRegistrationTimers=[];
 window.setTimeout=(fn,delay,...args)=>{
  if(delay!==1500||typeof fn!=='function'||!fn.toString().includes('/login'))return set(fn,delay,...args);
  const item={delay,fired:false,cleared:false};const id=set((...values)=>{item.fired=true;fn(...values);},delay,...args);item.id=id;window.__qaRegistrationTimers.push(item);return id;
 };
 window.clearTimeout=id=>{const item=window.__qaRegistrationTimers.find(x=>x.id===id);if(item)item.cleared=true;return clear(id);};
});
const leave=async p=>{await p.page.goBack();await expect(p.page).toHaveURL(front()+'/login');await p.page.locator('a[href="/forgot-password"]').click();await expect(p.page).toHaveURL(front()+'/forgot-password');};
module.exports=async()=>{
 for(const [id,password]of [['ASCII','a'.repeat(73)],['UNICODE','ậ'.repeat(24)+'x'],['EMOJI','😀'.repeat(18)+'x']]){
  await ui('REG001-UI-'+id,'Local >72-byte validation; no request, form retry remains usable',async p=>{
   await p.page.goto(front()+'/register');await fill(p,'ui-limit-'+id.toLowerCase()+'@codex-qa.invalid');await p.page.locator('input[name=password]').fill(password);
   await p.page.locator('button[type=submit]').click();await expect(p.page.getByRole('alert')).toContainText('72 byte UTF-8');await expect(p.page.locator('button[type=submit]')).toBeEnabled();
   s.assert.equal(p.registerLogs.length,0);s.observe({bytes:Buffer.byteLength(password),jsLength:password.length,requests:0,message:await p.page.getByRole('alert').innerText()});
   await p.page.locator('input[name=password]').fill(password.slice(0,-1));await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL(front()+'/login');
  });
 }
 await ui('REG003-UI-NAME-SPACES','Whitespace name rejected locally without API500',async p=>{await p.page.goto(front()+'/register');await fill(p,'ui-name-space@codex-qa.invalid');await p.page.locator('input[name=fullName]').fill('   ');await p.page.locator('button[type=submit]').click();await expect(p.page.getByRole('alert')).toContainText('Vui lòng điền đầy đủ');s.assert.equal(p.registerLogs.length,0);return {requests:0};});
 for(const mode of ['real','db500']){
  const gate=latch();
  await ui('REG005-LATE-'+mode,'After unmount, late success/error cannot schedule timer or change destination',async p=>{
   await instrument(p);await p.page.goto(front()+'/login');await p.page.locator('a[href="/register"]').click();const email='late-fix-'+mode+'@codex-qa.invalid';await fill(p,email);await p.page.locator('button[type=submit]').click();
   await expect.poll(()=>p.registerLogs[0]?.backendCompleted).toBe(true);await leave(p);const before=p.page.url();gate.release();await p.page.waitForTimeout(2200);
   const timers=await p.page.evaluate(()=>window.__qaRegistrationTimers);const actual={before,after:p.page.url(),timers,backendStatus:p.registerLogs[0].backendStatus,accountCount:await s.User.countDocuments({email})};s.observe(actual);s.assert.equal(actual.after,before);s.assert.deepEqual(timers,[]);s.assert.equal(actual.accountCount,mode==='real'?1:0);
  },{gate,mode:mode==='db500'?'db500':undefined});
 }
 await ui('REG005-LEAVE-AFTER-SUCCESS','Existing success timer is cleared when user leaves before firing',async p=>{
  await instrument(p);await p.page.goto(front()+'/login');await p.page.locator('a[href="/register"]').click();const email='leave-after-success@codex-qa.invalid';await fill(p,email);await p.page.locator('button[type=submit]').click();
  await expect(p.page.getByRole('status')).toBeVisible();await expect.poll(()=>p.page.evaluate(()=>window.__qaRegistrationTimers.length)).toBe(1);
  await leave(p);const before=p.page.url();await p.page.waitForTimeout(2000);const timers=await p.page.evaluate(()=>window.__qaRegistrationTimers);
  s.observe({before,after:p.page.url(),timers,accountCount:await s.User.countDocuments({email})});s.assert.equal(p.page.url(),before);s.assert.ok(timers.every(x=>x.cleared&&!x.fired));s.assert.equal(await s.User.countDocuments({email}),1);
 });
 await ui('REG008-ACCESSIBLE-NAMES-FOCUS','All labels identify and focus the right controls',async p=>{
  await p.page.goto(front()+'/register');const pairs=[['Họ và tên','fullName'],['Email','email'],['Số điện thoại','phone'],['Mật khẩu','password']],results=[];
  for(const [label,name]of pairs){
   const control=p.page.getByLabel(new RegExp(label));await expect(control).toHaveAttribute('name',name);await expect(control).toHaveAccessibleName(new RegExp(label));
   await p.page.locator('label[for="register-'+name+'"]').click();await expect(control).toBeFocused();results.push({label,name,focused:true,associatedLabels:await control.evaluate(e=>e.labels.length)});
  }
  s.observe(results);s.assert.ok(results.every(x=>x.associatedLabels===1));
 });
};

