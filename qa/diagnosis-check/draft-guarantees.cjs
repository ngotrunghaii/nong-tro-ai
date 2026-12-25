'use strict';
const s=require('../independent-codex/session.cjs'),h=require('./ledger-browser.cjs').helpers,{expect}=s.qr('@playwright/test'),crypto=require('node:crypto'),{request,capTimeout}=require('./draft-idempotency.cjs');
async function imageBody(flow){
 if(flow!=='farming-logs')return {...s.ledgerBodies[flow]};
 const bytes=await s.br('sharp')({create:{width:2,height:2,channels:3,background:'#227722'}}).png().toBuffer(),fd=new FormData();
 for(const[k,v]of Object.entries(s.ledgerBodies[flow]))fd.append(k,v);
 fd.append('images',new Blob([bytes],{type:'image/png'}),'draft.png');return fd;
}
module.exports=async({page,records,finish,types,id,titleInput,run})=>{
 for(const flow of Object.keys(types)){

  await run('IDEMPOTENCY-'+flow+'-NEW-DRAFT-UI','After confirmed success a fresh independent draft receives a different key and creates a second record normally',async()=>{
   const f=await s.ledgerFixture(),p=await page(f,flow);
   try{const d=await h.fill(p,f,flow,'INDEPENDENT-DRAFT');await p.page.locator(d.button).click();await h.settled(p,d.component);await expect(p.page.locator(d.form)).toHaveCount(0);
    await h.fill(p,f,flow,'INDEPENDENT-DRAFT');await p.page.locator(d.button).click();await h.settled(p,d.component,2);await expect(p.page.locator(d.form)).toHaveCount(0);
    s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id}),2);
    const keys=p.ledger.filter(x=>x.method==='POST'&&x.path.endsWith('/'+flow)).map(x=>x.idempotencyKey);s.assert.equal(keys.length,2);s.assert.ok(keys.every(Boolean));s.assert.notEqual(keys[0],keys[1]);
    s.assert.equal((await records(p)).some(x=>x.draftId===id(f,flow)),false);s.observe({keysDistinct:true,count:2});
   }finally{await finish(p);}
  });

  await run('IDEMPOTENCY-'+flow+'-BINDING','Key bound to account, flow, area and payload; changed committed draft409; another user/new key creates independently',async()=>{
   const a=await s.ledgerFixture(),b=await s.ledgerFixture(),key=crypto.randomUUID(),body=s.ledgerBodies[flow];
   const first=await request(a,flow,key,body);s.assert.equal(first.status,201);
   const changed=await request(a,flow,key,{...body,[flow==='farming-logs'?'content':'title']:'CHANGED-AFTER-COMMIT'});
   s.assert.equal(changed.status,409);s.assert.equal(changed.data.code,'DRAFT_SUBMISSION_CONFLICT');
   s.assert.equal((await request({...a,area:a.areaB},flow,key,body)).status,409);
   const rb=await request(b,flow,key,body);s.assert.equal(rb.status,201);s.assert.notEqual(rb.data.data.id,first.data.data.id);
   s.assert.equal(await s.ledgerModels[flow].countDocuments({user:a.user._id}),1);
   s.assert.equal((await request(a,flow,'not-a-uuid',body)).status,400);
   const again=await request(a,flow,key,Object.fromEntries(Object.entries(body).reverse()));s.assert.equal(again.status,201);s.assert.equal(again.data.data.id,first.data.data.id);
  });
  for(const ackLost of [false,true])await run('IDEMPOTENCY-'+flow+'-'+(ackLost?'INSERT-ACK-LOST':'RECORD-DB-RETRY'),ackLost?'Real insert committed then simulated acknowledgement failure: replay one record, keep referenced images':'Actual Mongo record insert failure releases claim; retry succeeds and cleans only failed upload',async()=>{
   const f=await s.ledgerFixture(),key=crypto.randomUUID(),m=s.ledgerModels[flow],insert=m.collection.insertOne,uploads=s.cloudinaryUploadCalls.length,deletes=s.cloudinaryDeleteCalls.length;let injected=false;
   m.collection.insertOne=async function(...args){
    if(injected)return insert.apply(this,args);injected=true;
    if(ackLost){await insert.apply(this,args);throw Error('QA acknowledgement lost after actual commit');}
    await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['insert'],errorCode:2}});
    return insert.apply(this,args);
   };
   try{
    const first=await request(f,flow,key,await imageBody(flow));s.assert.equal(first.status,500);s.assert.ok(injected);
    const n=await m.countDocuments({user:f.user._id});s.assert.equal(n,ackLost?1:0);
    const retry=await request(f,flow,key,await imageBody(flow));s.assert.equal(retry.status,201);s.assert.equal(await m.countDocuments({user:f.user._id}),1);
    if(flow==='farming-logs'){
     const row=await m.findById(retry.data.data.id);s.assert.equal(row.images.length,1);
     s.assert.equal(s.cloudinaryUploadCalls.length-uploads,ackLost?1:2);
     s.assert.equal(s.cloudinaryDeleteCalls.length-deletes,ackLost?0:1);
     s.assert.ok(!s.cloudinaryDeleteCalls.slice(deletes).some(x=>x.publicId===row.images[0].publicId));
    }
    s.observe({ackLost,first:first.status,retry:retry.status,count:1,uploads:s.cloudinaryUploadCalls.length-uploads,deleted:s.cloudinaryDeleteCalls.length-deletes});
   }finally{m.collection.insertOne=insert;await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:'off'});}
  });
  for(const fault of ['QUOTA','ABORT'])await run('AUTOSAVE-'+flow+'-'+fault+'-RETRY','Failed IndexedDB transaction retains previous data, never claims Saved; explicit retry commits current edits without another edit',async()=>{
   const f=await s.ledgerFixture(),p=await page(f,flow);
   try{await h.fill(p,f,flow,'BEFORE-FAULT');await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    await p.page.evaluate(fault=>{const put=IDBObjectStore.prototype.put;window.__restoreDraftPut=()=>IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.put=function(...args){if(this.name!=='drafts')return put.apply(this,args);if(fault==='QUOTA')throw new DOMException('QA quota','QuotaExceededError');const req=put.apply(this,args);req.addEventListener('success',()=>this.transaction.abort(),{once:true});return req;};},fault);
    await titleInput(p,flow).fill('RETRY-CURRENT-EDIT');
    await expect(p.page.getByRole('alert').filter({hasText:/Ch\u01b0a x\u00e1c nh\u1eadn \u0111\u00e3 l\u01b0u/})).toBeVisible();
    await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toHaveCount(0);
    s.assert.equal((await records(p)).find(x=>x.draftId===id(f,flow)).formData[flow==='farming-logs'?'content':'title'],'BEFORE-FAULT');
    await p.page.evaluate(()=>window.__restoreDraftPut());await p.page.getByRole('button',{name:'Th\u1eed l\u01b0u l\u1ea1i b\u1ea3n nh\u00e1p',exact:true}).click();
    await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    s.assert.equal((await records(p)).find(x=>x.draftId===id(f,flow)).formData[flow==='farming-logs'?'content':'title'],'RETRY-CURRENT-EDIT');
   }finally{await p.page.evaluate(()=>window.__restoreDraftPut?.());await finish(p);}
  });
  await run('AUTOSAVE-'+flow+'-TRANSACTION-PENDING','Request success inside still-pending IndexedDB transaction cannot claim Saved; an intervening edit also invalidates the old completion',async()=>{
   const f=await s.ledgerFixture(),p=await page(f,flow);
   try{await h.fill(p,f,flow,'COMMITTED-OLD');await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    await p.page.evaluate(()=>{window.__holdDraftTx=true;window.__draftPutSucceeded=false;const put=IDBObjectStore.prototype.put;window.__restoreDraftPut=()=>IDBObjectStore.prototype.put=put;
     IDBObjectStore.prototype.put=function(...args){const req=put.apply(this,args);if(this.name==='drafts'&&window.__holdDraftTx){const store=this;req.addEventListener('success',()=>{window.__draftPutSucceeded=true;const keep=()=>{if(window.__holdDraftTx){const r=store.get('__qa_keepalive_only__');r.onsuccess=keep;}};keep();},{once:true});}return req;};
    });
    await titleInput(p,flow).fill('WRITE-A');await expect.poll(()=>p.page.evaluate(()=>window.__draftPutSucceeded)).toBe(true);
    await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toHaveCount(0);
    await titleInput(p,flow).fill('WRITE-B');await p.page.evaluate(()=>{window.__holdDraftTx=false;window.__restoreDraftPut();});
    await expect(p.page.getByText(/\u0110ang l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    await expect.poll(async()=>(await records(p)).find(x=>x.draftId===id(f,flow))?.formData[flow==='farming-logs'?'content':'title']).toBe('WRITE-B');
    await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
   }finally{await p.page.evaluate(()=>{window.__holdDraftTx=false;window.__restoreDraftPut?.();});await finish(p);}
  });
 }
 await run('IDEMPOTENCY-IMAGES-PENDING','Second same-key request while actual upload pending cannot upload or create a second record; retry returns the winner',async()=>{
  const f=await s.ledgerFixture(),key=crypto.randomUUID(),gate=s.latch(),seen=s.latch(),start=s.cloudinaryUploadCalls.length;s.cloudinaryPlan.push({gate,seen});let first;
  try{first=request(f,'farming-logs',key,await imageBody('farming-logs'));await s.waitGate(seen);
   const second=await request(f,'farming-logs',key,await imageBody('farming-logs'));s.assert.equal(second.status,409);s.assert.equal(second.data.code,'DRAFT_SUBMISSION_PENDING');
   s.assert.equal(s.cloudinaryUploadCalls.length-start,1);gate.release();s.assert.equal((await first).status,201);
   s.assert.equal((await request(f,'farming-logs',key,await imageBody('farming-logs'))).status,201);s.assert.equal(await s.Log.countDocuments({user:f.user._id}),1);s.assert.equal(s.cloudinaryUploadCalls.length-start,1);
  }finally{gate.release();if(first)await first;}
 });
 await run('IDEMPOTENCY-UPLOAD-RETRY','Failed provider upload leaves no record; same draft can retry successfully without duplicating an image',async()=>{
  const f=await s.ledgerFixture(),key=crypto.randomUUID();s.cloudinaryPlan.push({failure:true});
  s.assert.equal((await request(f,'farming-logs',key,await imageBody('farming-logs'))).status,400);s.assert.equal(await s.Log.countDocuments({user:f.user._id}),0);
  s.assert.equal((await request(f,'farming-logs',key,await imageBody('farming-logs'))).status,201);s.assert.equal(await s.Log.countDocuments({user:f.user._id}),1);
 });
 for(const flow of Object.keys(types))await run('IDEMPOTENCY-'+flow+'-AREA-ABA','Pending A, then B, then A retry: one record per area, stable A key, distinct B key; stale handlers cannot unlock newest request',async()=>{
  const f=await s.ledgerFixture(),ag=s.latch(),as=s.latch(),bg=s.latch(),bs=s.latch(),cg=s.latch(),cs=s.latch(),p=await page(f,flow,{plans:[{gate:ag,seen:as},{gate:bg,seen:bs},{gate:cg,seen:cs}]}),uploadStart=s.cloudinaryUploadCalls.length;
  try{const d=await h.fill(p,f,flow,'AREA-ABA-DRAFT');
   if(flow==='farming-logs'){const bytes=await s.br('sharp')({create:{width:2,height:2,channels:3,background:'#227722'}}).png().toBuffer();await p.page.locator('#farminglog-images').setInputFiles({name:'area-aba.png',mimeType:'image/png',buffer:bytes});}
   await capTimeout(p,10000);await p.page.locator(d.button).click();await s.waitGate(as);
   await p.page.locator(d.form+' select').first().selectOption(String(f.areaB._id));await expect(p.page.locator(d.button)).toBeEnabled();await p.page.locator(d.button).click();await s.waitGate(bs);
   s.assert.equal(p.ledger.filter(x=>x.method==='POST').at(-1).status,201);
   await p.page.locator(d.form+' select').first().selectOption(String(f.area._id));await expect(p.page.locator(d.button)).toBeEnabled();await p.page.locator(d.button).click();await s.waitGate(cs);
   s.assert.equal(p.ledger.filter(x=>x.method==='POST').at(-1).status,201);
   ag.release();bg.release();await h.settled(p,d.component,2);await expect(p.page.locator(d.button)).toBeDisabled();
   cg.release();await h.settled(p,d.component,3);await expect(p.page.locator(d.form)).toHaveCount(0);
   s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id,cultivationArea:f.area._id}),1);s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id,cultivationArea:f.areaB._id}),1);
   const keys=p.ledger.filter(x=>x.method==='POST').map(x=>x.idempotencyKey);s.assert.equal(keys[0],keys[2]);s.assert.notEqual(keys[0],keys[1]);
   if(flow==='farming-logs')s.assert.equal(s.cloudinaryUploadCalls.length-uploadStart,2);
   s.observe({A:1,B:1,AKeyPreserved:true,BKeyIndependent:true,uploads:s.cloudinaryUploadCalls.length-uploadStart});
  }finally{ag.release();bg.release();cg.release();await finish(p);}
 });
 await run('AUTOSAVE-QUICK-AREA-COMMIT','A quick-created area changes the draft immediately: first render must not claim Saved before the new area commits to IndexedDB',async()=>{
  const f=await s.ledgerFixture(),p=await page(f,'expenses');
  try{await h.fill(p,f,'expenses','QUICK-AREA-DRAFT');await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
   await p.page.getByRole('button',{name:/T\u1ea1o khu nhanh/}).click();
   await p.page.getByPlaceholder('V\u00ed d\u1ee5: V\u01b0\u1eddn s\u1ea7u ri\u00eang',{exact:true}).fill('QA QUICK DRAFT AREA');
   await p.page.locator('#expense-form select').filter({has:p.page.locator('option[value=rice]')}).selectOption('rice');
   await p.page.getByPlaceholder('0.5',{exact:true}).fill('1');await p.page.getByPlaceholder('V\u00ed d\u1ee5: T\u00e2y Ninh',{exact:true}).fill('QA isolated only');
   await p.page.evaluate(()=>window.__draftCommits=[]);await p.page.getByRole('button',{name:'T\u1ea1o khu',exact:true}).click();
   await expect.poll(()=>p.page.evaluate(()=>window.__ledgerDone.filter(x=>x.component==='ExpenseFormModal'&&x.name==='handleCreateArea').length)).toBe(1);
   const area=await s.Area.findOne({user:f.user._id,name:'QA QUICK DRAFT AREA'});s.assert.ok(area);
   const commits=await p.page.evaluate(()=>window.__draftCommits),changed=commits.filter(x=>x.form.cultivationAreaId===String(area._id));s.observe({commits:changed});
   s.assert.ok(changed.length);s.assert.ok(changed.every(x=>x.status!=='SAVED'),'Quick area changed the form while it still claimed Saved');
   await expect.poll(async()=>(await records(p)).find(x=>x.draftId===id(f,'expenses'))?.formData.cultivationAreaId).toBe(String(area._id));
   await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
  }finally{await finish(p);}
 });

};
