'use strict';
const s=require('../independent-codex/session.cjs'),h=require('../independent-codex/browser-helpers.cjs');
module.exports=async function browserErrors(){
 for(const fault of [401,403,500,'network'])await s.caseRun('UI-FAULT-'+fault,'explicit transport fault injection, not mocked auth acceptance',
  'Submit form, observe error and loading','button enabled with error message',async()=>{
   const p=await h.newPage({fault});try{
    await h.fill(p);const button=p.page.locator('button[type="submit"]');await button.click();await p.page.locator('.bg-red-50').waitFor();
    const actual={injected:fault,message:await p.page.locator('.bg-red-50').innerText(),buttonEnabled:await button.isEnabled()};
    s.observe(actual);s.assert.equal(actual.buttonEnabled,true);s.assert.ok(actual.message);return actual;
   }finally{await h.finish(p);}
  });
 await s.caseRun('UI-REAL-429','real login quota exhausted',
  'Ten real requests then form submit','429 message; loading ends',async()=>{
   s.freshWindow();
   for(let i=0;i<10;i++)await s.request('POST','/api/auth/login',{email:'farmer@codex-qa.invalid',password:'wrong-password'}); // same account as the form: limits are per account (15.4)
   const p=await h.newPage();try{
    await h.fill(p);const button=p.page.locator('button[type="submit"]');await button.click();await p.page.locator('.bg-red-50').waitFor();
    const actual={status:p.logs.find(l=>l.path==='/api/auth/login')?.status,message:await p.page.locator('.bg-red-50').innerText(),buttonEnabled:await button.isEnabled()};
    s.observe(actual);s.assert.equal(actual.status,429);s.assert.equal(actual.buttonEnabled,true);return actual;
   }finally{await h.finish(p);}
  });
 await s.caseRun('UI-TIMEOUT','response latch held beyond actual Axios10s timeout',
  'Submit, wait for timeout error; inspect button; release pending QA route',
  'loading ends with network error; no second request',async()=>{
   s.freshWindow();let release;const gate=new Promise(r=>release=r),p=await h.newPage({gate});
   try{
    await h.fill(p);const button=p.page.locator('button[type="submit"]');await button.click();
    await p.page.locator('.bg-red-50').waitFor({timeout:15000});
    const actual={message:await p.page.locator('.bg-red-50').innerText(),buttonEnabled:await button.isEnabled(),requests:p.logs.filter(l=>l.path==='/api/auth/login').length,timeoutMs:10000};
    s.observe(actual);s.assert.equal(actual.buttonEnabled,true);s.assert.equal(actual.requests,1);release();
    await p.page.waitForTimeout(300);return actual;
   }finally{release();await h.finish(p);}
  });
};

