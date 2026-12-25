'use strict';
const s=require('../independent-codex/session.cjs'),api=require('./api-cases.cjs'),h=require('../independent-codex/browser-helpers.cjs');
const {ui,fill,contextLogin,latch}=require('./browser-cases.cjs').helpers,{expect}=s.qr('@playwright/test');
module.exports=async()=>{
 for(const mode of ['real','db500']){
  const gateA=latch(),gateB=latch(),options={gate:gateA,...(mode==='db500'?{mode}:{} )};
  await ui('UI-OLD-A-WHILE-B-PENDING-'+mode,'A settles after session replacement while B is pending; A cannot unlock B or toast/navigate; B completes with DB and login UI',async(p,a)=>{
   await fill(p,a);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[0]?.backendCompleted).toBe(true);
   s.assert.equal(p.changeLogs[0].backendStatus,mode==='real'?200:500);
   const other=await api.fixture();await contextLogin(p,other);await expect(p.page.locator('button[type=submit]')).toBeEnabled();
   options.gate=gateB;await fill(p,other);await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.changeLogs[1]?.backendCompleted).toBe(true);
   await expect(p.page.locator('button[type=submit]')).toBeDisabled();gateA.release();
   // The observer schedules a task before resolving patch(); the component's await/catch/finally microtasks complete before this task.
   await expect.poll(()=>p.page.evaluate(()=>window.__qaChangeSettled.length)).toBe(1);
   await expect(p.page.locator('button[type=submit]')).toBeDisabled();
   const beforeB=await h.snapshot(p),timers=await p.page.evaluate(()=>window.__qaChangeTimers),alerts=await p.page.locator('[role=status]:not(.sr-only)').allTextContents();
   s.assert.equal(beforeB.path,'/change-password');s.assert.equal(beforeB.context.user._id,other.sessionUser._id);s.assert.equal(timers.length,0);s.assert.deepEqual(alerts,[]);s.assert.equal(p.changeLogs[1].pending,true);
   await p.page.locator('form').evaluate(form=>form.requestSubmit());s.assert.equal(p.changeLogs.length,2);
   gateB.release();await expect.poll(()=>p.page.evaluate(()=>window.__qaChangeSettled.length)).toBe(2);
   await expect(p.page).toHaveURL('http://127.0.0.1:'+s.frontendPort+'/login',{timeout:7000});
   const aDoc=await s.User.findById(a.user._id),bDoc=await s.User.findById(other.user._id);
   s.assert.equal(await aDoc.matchPassword(api.nextPassword),mode==='real');s.assert.equal(await bDoc.matchPassword(api.nextPassword),true);s.assert.equal(bDoc.authVersion,1);
   const fresh=await s.request('POST','/api/auth/login',{email:other.email,password:api.nextPassword});s.assert.equal(fresh.status,200);
   s.observe({mode,beforeB,timers,alerts,logs:p.changeLogs,settlements:await p.page.evaluate(()=>window.__qaChangeSettled),bVersion:bDoc.authVersion,newLogin:fresh.status,final:await h.snapshot(p)});
  },options);gateA.release();gateB.release();
 }
};
