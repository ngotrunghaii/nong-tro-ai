'use strict';
const s=require('../independent-codex/session.cjs'),h=require('./ledger-browser.cjs').helpers,{expect}=s.qr('@playwright/test');
module.exports=async({page,records,id,finish,run})=>{
 for(const flow of ['expenses','harvests','farming-logs'])await run('RECONCILE-'+flow,'Unknown outcome is explicit; read-only status distinguishes no record observed from saved, keeps draft, and same-key retry completes UI exactly once',async()=>{
  const f=await s.ledgerFixture(),gate=s.latch(),seen=s.latch(),M=s.ledgerModels[flow],insert=M.collection.insertOne;let injected=false;
  M.collection.insertOne=async function(...args){if(!injected){injected=true;seen.release();await gate.promise;}return insert.apply(this,args);};
  const p=await page(f,flow);
  try{
   const d=await h.fill(p,f,flow,'RECONCILE-CURRENT');
   await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=200;});
   await p.page.locator(d.button).click();await s.waitGate(seen);await h.settled(p,d.component);
   await expect(p.page.locator(d.button)).toBeEnabled();
   const check=p.page.getByRole('button',{name:'Kiểm tra kết quả đã gửi',exact:true});
   await expect(check).toBeVisible();await expect(p.page.getByTestId('draft-submission-status')).toContainText('chưa xác định');
   await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=10000;});
   await check.click();await expect(p.page.getByTestId('draft-submission-status')).toContainText('Chưa thấy bản ghi');
   s.assert.equal(await M.countDocuments({user:f.user._id}),0);s.assert.ok((await records(p)).some(x=>x.draftId===id(f,flow)));
   const postCount=p.ledger.filter(x=>x.method==='POST').length;await check.click();await expect(check).toBeEnabled();s.assert.equal(p.ledger.filter(x=>x.method==='POST').length,postCount);
   gate.release();await expect.poll(()=>M.countDocuments({user:f.user._id})).toBe(1);
   await check.click();await expect(p.page.getByTestId('draft-submission-status')).toContainText('Đã lưu bản ghi');
   s.assert.ok((await records(p)).some(x=>x.draftId===id(f,flow)));await expect(p.page.locator(d.form)).toBeVisible();
   await p.page.locator(d.button).click();await h.settled(p,d.component,2);await expect(p.page.locator(d.form)).toHaveCount(0);
   s.assert.equal(await M.countDocuments({user:f.user._id}),1);s.assert.equal((await records(p)).some(x=>x.draftId===id(f,flow)),false);
   const posts=p.ledger.filter(x=>x.method==='POST');s.assert.equal(posts[0].idempotencyKey,posts[1].idempotencyKey);
  }finally{gate.release();M.collection.insertOne=insert;await finish(p);}
 });

 for(const flow of ['expenses','harvests','farming-logs']){
  for(const outcome of ['SUCCESS','ERROR','UNMOUNT'])await run('RECONCILE-LATE-'+flow+'-'+outcome,'Completed old reconciliation handler cannot set state after unmount/session switch, or unlock a pending B check; real mounted response controls setter spy',async()=>{
   const a=await s.ledgerFixture(),b=await s.ledgerFixture(),ag=s.latch(),as=s.latch(),bg=s.latch(),bs=s.latch(),first=s.latch(),firstSeen=s.latch();let hold=false;
   const p=await page(a,flow,{plans:[{gate:first,seen:firstSeen}],readPlan:(url,req)=>{
    if(!hold||!url.pathname.includes('/submissions/'))return {};
    const isB=req.headers().authorization==='Bearer '+b.token;
    return {gate:isB?bg:ag,seen:isB?bs:as,...(!isB&&outcome==='ERROR'?{before:async()=>s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['find'],errorCode:2}})}:{})};
   }});
   const done=n=>expect.poll(()=>p.page.evaluate(()=>window.__ledgerDone.filter(x=>x.component==='DraftSubmissionStatus'&&x.name==='check').length)).toBe(n);
   try{
    const d=await h.fill(p,a,flow,'RECONCILE-SESSION-A');await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=200;});
    await p.page.locator(d.button).click();await s.waitGate(firstSeen);await h.settled(p,d.component);first.release();await expect.poll(()=>p.ledger.filter(x=>x.method==='POST'&&x.pending).length).toBe(0);
    await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=10000;});
    const check=()=>p.page.getByRole('button',{name:'Kiểm tra kết quả đã gửi',exact:true});
    await check().click();await done(1);await expect(p.page.getByTestId('draft-submission-status')).toContainText('Đã lưu bản ghi');
    s.assert.ok(await p.page.evaluate(()=>window.__ledgerEvents.some(x=>x.component==='DraftSubmissionStatus'&&x.name==='setMessage'&&x.mounted)),'Mounted real status response must trigger the actual setter spy');
    hold=true;await check().click();await s.waitGate(as);
    if(outcome==='UNMOUNT'){
     await h.nav(p,'/profile');ag.release();await done(2);await expect(p.page.getByTestId('draft-submission-status')).toHaveCount(0);
     s.assert.deepEqual(await p.page.evaluate(()=>window.__ledgerEvents.filter(x=>x.component==='DraftSubmissionStatus'&&!x.mounted)),[]);
    }else{
     await h.login(p,b);
     if(flow!=='farming-logs'){await expect.poll(()=>p.page.locator('select').first().locator('option').evaluateAll(xs=>xs.map(x=>x.value))).toContain(String(b.area._id));await p.page.locator('select').first().selectOption(String(b.area._id));}
     const bResponse=s.latch(),bSeen=s.latch();p.options.plans=[{gate:bResponse,seen:bSeen}];await h.fill(p,b,flow,'RECONCILE-SESSION-B');await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=200;});
     await p.page.locator(d.button).click();await s.waitGate(bSeen);await h.settled(p,d.component,2);bResponse.release();await expect.poll(()=>p.ledger.filter(x=>x.method==='POST'&&x.pending).length).toBe(0);
     await p.page.evaluate(async()=>{(await import('/src/services/apiClient.js')).default.defaults.timeout=10000;});
     await check().click();await s.waitGate(bs);await expect(p.page.getByRole('button',{name:'Đang đối soát…',exact:true})).toBeDisabled();
     ag.release();await done(2);await expect(p.page.getByRole('button',{name:'Đang đối soát…',exact:true})).toBeDisabled();await expect(p.page.getByTestId('draft-submission-status')).not.toContainText('Đã lưu bản ghi');
     bg.release();await done(3);const row=await s.ledgerModels[flow].findOne({user:b.user._id});
     await expect(p.page.getByTestId('draft-submission-status')).toContainText(String(row._id));
     s.assert.deepEqual(await p.page.evaluate(()=>window.__ledgerEvents.filter(x=>x.component==='DraftSubmissionStatus'&&!x.mounted)),[]);
     await p.page.locator(d.button).click();await h.settled(p,d.component,3);await expect(p.page.locator(d.form)).toHaveCount(0);
     s.assert.ok((await records(p)).some(x=>x.draftId===id(a,flow)));s.assert.equal((await records(p)).some(x=>x.draftId===id(b,flow)),false);
    }
    s.assert.equal(await s.ledgerModels[flow].countDocuments({user:a.user._id}),1);s.assert.equal(await s.ledgerModels[flow].countDocuments({user:b.user._id}),outcome==='UNMOUNT'?0:1);
   }finally{first.release();ag.release();bg.release();await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:'off'});await finish(p);}
  });
 }

};
