'use strict';
const s=require('../independent-codex/session.cjs'),h=require('./ledger-browser.cjs').helpers,{expect}=s.qr('@playwright/test'),crypto=require('node:crypto');
// Photo requests carry their own longer timeout, so a simulated lost answer must cap every request.
const capTimeout=(p,ms)=>p.page.evaluate(async ms=>{const c=(await import('/src/services/apiClient.js')).default;c.defaults.timeout=ms;if(window.__qaCap===undefined)c.interceptors.request.use(x=>{x.timeout=Math.min(x.timeout,window.__qaCap);return x;});window.__qaCap=ms;},ms);
async function request(f,flow,key,body){
 s.assert.ok(s.allowed('POST',s.ledgerPath(f,flow)));
 const multipart=body instanceof FormData;
 const r=await fetch('http://127.0.0.1:'+s.backendPort+s.ledgerPath(f,flow),{method:'POST',headers:{Authorization:'Bearer '+f.token,'Idempotency-Key':key,...(multipart?{}:{'Content-Type':'application/json'})},body:multipart?body:JSON.stringify(body),redirect:'error'});
 const data=await r.json();s.apiEvidence.push({case:s.current.id,method:'POST',route:s.ledgerPath(f,flow),status:r.status,body:s.redact(data)});return {status:r.status,data};
}
module.exports=async({page,records,restore,finish,types,id,titleInput,saved,run})=>{
 for(const flow of Object.keys(types)){
  await run('IDEMPOTENCY-'+flow+'-PARALLEL','Concurrent same-draft requests and retry create exactly one record; independent key creates another',async()=>{
   const f=await s.ledgerFixture(),key=crypto.randomUUID(),body=s.ledgerBodies[flow];
   const rs=await Promise.all([request(f,flow,key,body),request(f,flow,key,body)]);
   s.assert.ok(rs.every(r=>[201,409].includes(r.status)));s.assert.ok(rs.some(r=>r.status===201));
   const retry=await request(f,flow,key,body);
   s.observe({statuses:rs.map(r=>r.status),retry:retry.status,count:await s.ledgerModels[flow].countDocuments({user:f.user._id})});
   s.assert.equal(retry.status,201);s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id}),1);
   const fresh=await request(f,flow,crypto.randomUUID(),body);s.assert.equal(fresh.status,201);s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id}),2);
  });
  for(const reload of [false,true])await run('IDEMPOTENCY-'+flow+'-TIMEOUT-'+(reload?'RELOAD':'RETRY'),'DB commit with lost response, then same draft retry (including images) returns original record and finishes UI',async()=>{
   const f=await s.ledgerFixture(),gate=s.latch(),seen=s.latch(),p=await page(f,flow,{plans:[{gate,seen},{}]});const uploadStart=s.cloudinaryUploadCalls.length;
   try{
    const d=await h.fill(p,f,flow,'COMMIT-LOST-RESPONSE');
    if(flow==='farming-logs'){const bytes=await s.br('sharp')({create:{width:2,height:2,channels:3,background:'#227722'}}).png().toBuffer();await p.page.locator('#farminglog-images').setInputFiles({name:'idempotency.png',mimeType:'image/png',buffer:bytes});}
    await saved(p,f,flow);
    await capTimeout(p,150);
    await p.page.locator(d.button).click();await s.waitGate(seen);await h.settled(p,d.component);
    s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id}),1);await expect(p.page.locator(d.button)).toBeEnabled();
    const first=(await records(p)).find(x=>x.draftId===id(f,flow));s.assert.ok(first);
    gate.release();await expect.poll(()=>p.ledger.filter(x=>x.pending&&x.method==='POST').length).toBe(0);
    if(reload){await p.page.reload();await restore(p,flow);}else await capTimeout(p,10000);
    await p.page.locator(d.button).click();await h.settled(p,d.component,reload?1:2);await expect(p.page.locator(d.form)).toHaveCount(0);
    const rows=await s.ledgerModels[flow].find({user:f.user._id}).lean();
    s.observe({reload,rows:rows.length,uploads:s.cloudinaryUploadCalls.length-uploadStart,draftRetained:(await records(p)).some(x=>x.draftId===id(f,flow))});
    s.assert.equal(rows.length,1);s.assert.equal((await records(p)).some(x=>x.draftId===id(f,flow)),false);
    if(flow==='expenses')s.assert.equal(rows[0].amount,1000);
    if(flow==='harvests')s.assert.equal(rows[0].totalRevenue,7500);
    if(flow==='farming-logs'){s.assert.equal(rows[0].images.length,1);s.assert.equal(s.cloudinaryUploadCalls.length-uploadStart,1);}
   }finally{gate.release();await finish(p);}
  });
  await run('AUTOSAVE-'+flow+'-DIRTY-COMMIT','First committed render of further edits cannot claim Saved before IndexedDB transaction succeeds',async()=>{
   const f=await s.ledgerFixture(),p=await page(f,flow);
   try{await h.fill(p,f,flow,'ALREADY-SAVED');await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    await p.page.evaluate(()=>window.__draftCommits=[]);await titleInput(p,flow).fill('NOT-YET-COMMITTED');
    const commits=await p.page.evaluate(()=>window.__draftCommits);s.observe({commits});
    const dirty=commits.filter(x=>(x.form.title||x.form.content)==='NOT-YET-COMMITTED');
    s.assert.ok(dirty.length,'Layout observer must see actual form commit');s.assert.ok(dirty.every(x=>x.status!=='SAVED'),'New form commit still claims SAVED');
    await expect(p.page.getByText(/\u0110ang l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
    await expect.poll(async()=>(await records(p)).find(x=>x.draftId===id(f,flow))?.formData[flow==='farming-logs'?'content':'title']).toBe('NOT-YET-COMMITTED');
    await expect(p.page.getByText(/\u0110\u00e3 l\u01b0u b\u1ea3n nh\u00e1p/)).toBeVisible();
   }finally{await finish(p);}
  });
 }
};
module.exports.request=request;module.exports.capTimeout=capTimeout;
