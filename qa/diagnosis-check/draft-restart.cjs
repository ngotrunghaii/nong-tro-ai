'use strict';
const s=require('../independent-codex/session.cjs'),cp=require('node:child_process'),crypto=require('node:crypto');
module.exports=async()=>{
 const {default:Claim}=await s.importFile('backend/src/models/DraftSubmission.js');
 const run=(id,expected,fn)=>s.caseRun('DRAFT-RESTART-'+id,'Actual backend child terminated; same isolated MongoDB survives','Real claim/controller/model/upload boundary; OS kill, restart, retry and DB inspection',expected,fn);
 await run('INDEX','MongoDB actually enforces unique _id for claim and destination collections; no TTL',async()=>{
  await Claim.init();const f=await s.ledgerFixture(),doc={_id:crypto.randomUUID(),user:f.user._id,kind:'EXPENSE',recordId:new s.mongoose.Types.ObjectId(),requestHash:'synthetic',owner:'qa',state:'processing'};
  await Claim.create(doc);let duplicate;
  try{await Claim.collection.insertOne({...doc});}catch(error){duplicate=error.code;}
  const indexes={};for(const M of [Claim,...Object.values(s.ledgerModels)]){await M.init();indexes[M.collection.name]=await M.collection.listIndexes().toArray();s.assert.ok(indexes[M.collection.name].some(i=>i.name==='_id_'&&i.key._id===1));s.assert.ok(indexes[M.collection.name].every(i=>i.expireAfterSeconds===undefined));}
  s.observe({indexes,duplicate});s.assert.equal(duplicate,11000);
 });

 for(const flow of ['expenses','harvests','farming-logs'])await run('STATUS-'+flow,'Status is read-only, scoped to account/area/kind, rejects invalid keys, reports a confirmed unsuccessful attempt separately and preserves legacy claims',async()=>{
  const f=await s.ledgerFixture(),key=crypto.randomUUID(),kind={expenses:'EXPENSE',harvests:'HARVEST','farming-logs':'FARMING_LOG'}[flow];
  const {request}=require('./draft-idempotency.cjs'),bad={...s.ledgerBodies[flow],[flow==='farming-logs'?'content':'title']:''};
  s.assert.equal((await request(f,flow,key,bad)).status,400);
  const id=crypto.createHash('sha256').update(String(f.user._id)+'|'+kind+'|'+key).digest('hex');
  // HTTP 400 can precede the wrapper finally; await its actual DB completion before the read-only comparison.
  let before;const deadline=s.realNow()+5000;do{before=await Claim.findById(id).lean();if(before?.state==='retryable')break;await new Promise(r=>setTimeout(r,10));}while(s.realNow()<deadline);s.assert.equal(before?.state,'retryable');
  const get=async(k=key,fixture=f)=>{const r=await fetch('http://127.0.0.1:'+s.backendPort+s.ledgerPath(fixture,flow)+'/submissions/'+k,{headers:{Authorization:'Bearer '+fixture.token}});return {status:r.status,data:await r.json(),cache:r.headers.get('cache-control')};};
  const status=await get();s.assert.equal(status.status,200);s.assert.equal(status.cache,'no-store');s.assert.equal(status.data.data.status,'not_saved_retryable');s.assert.equal(status.data.data.recordObserved,false);
  s.assert.deepEqual(await Claim.findById(id).lean(),before);
  s.assert.equal((await get('invalid')).status,400);s.assert.equal((await get(crypto.randomUUID())).status,404);s.assert.equal((await get(key,{...f,area:f.areaB})).status,404);
  const other=await s.ledgerFixture();s.assert.equal((await get(key,{...other,area:f.area})).status,404);
  await Claim.collection.updateOne({_id:id},{$unset:{area:''}});s.assert.equal((await get()).status,404);
  const retry=await request(f,flow,key,s.ledgerBodies[flow]);s.assert.equal(retry.status,201);
  const legacySaved=await get();s.assert.equal(legacySaved.data.data.status,'saved');s.assert.equal((await get(key,{...f,area:f.areaB})).status,404);
  s.observe({status,legacySaved,dbCount:await s.ledgerModels[flow].countDocuments({user:f.user._id})});
 });

 for(const flow of ['expenses','harvests','farming-logs'])for(const point of flow==='farming-logs'?['claim','upload','upload-ack','record']:['claim','record']){
  await run(flow+'-'+point,'Restart never duplicates records/assets/totals; absent destination is explicitly unknown and read-only reconcilable; changed payload conflicts',async()=>{
   const f=await s.ledgerFixture(),key=crypto.randomUUID(),assets=new Set(),events=[];let child;
   const launch=async checkpoint=>{
    const p=cp.fork(s.path.join(__dirname,'draft-restart-child.cjs'),[],{cwd:s.root,stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
    child=p;p.stdout.on('data',()=>{});p.stderr.on('data',chunk=>events.push({event:'stderr',message:String(chunk).slice(0,300)}));
    const messages=[],waiters=[];p.on('message',m=>{messages.push(m);events.push(m.event==='audit'?{event:'audit',audit:m.audit}:m);if(m.event==='asset')assets.add(m.publicId);if(m.event==='delete')assets.delete(m.publicId);for(const waiter of waiters.slice())if(waiter.event===m.event){waiters.splice(waiters.indexOf(waiter),1);clearTimeout(waiter.timer);waiter.resolve(m);}});
    p.wait=event=>{const found=messages.find(m=>m.event===event);if(found)return Promise.resolve(found);return new Promise((resolve,reject)=>{const w={event,resolve};w.timer=setTimeout(()=>reject(Error('Child checkpoint timeout: '+event)),20000);waiters.push(w);});};
    p.send({uri:s.mongo.getUri('codex_profile_fix'),work:s.work,flow,point:checkpoint,assetPrefix:crypto.randomUUID()});
    const ready=await p.wait('ready');s.ports.add(ready.port);p.port=ready.port;return p;
   };
   const post=async(p,changed=false)=>{
    let body={...s.ledgerBodies[flow]};if(changed)body[flow==='farming-logs'?'content':'title']='DIFFERENT PAYLOAD';
    let payload=JSON.stringify(body),headers={'Content-Type':'application/json'};
    if(flow==='farming-logs'){const bytes=await s.br('sharp')({create:{width:2,height:2,channels:3,background:'#227722'}}).png().toBuffer(),fd=new FormData();for(const[k,v]of Object.entries(body))fd.append(k,v);fd.append('images',new Blob([bytes],{type:'image/png'}),'draft.png');payload=fd;headers={};}
    const r=await fetch('http://127.0.0.1:'+p.port+s.ledgerPath(f,flow),{method:'POST',headers:{...headers,Authorization:'Bearer '+f.token,'Idempotency-Key':key},body:payload});return {status:r.status,data:await r.json()};
   };
   const stop=async(p,kill=false)=>{const exited=new Promise(r=>p.once('exit',(code,signal)=>r({code,signal})));if(kill)p.kill('SIGKILL');else p.send({event:'shutdown'});return exited;};
   try{
    child=await launch(point);const pending=post(child).then(r=>({response:r}),error=>({error:error.message}));await child.wait('checkpoint');
    const claimId=crypto.createHash('sha256').update(String(f.user._id)+'|'+({expenses:'EXPENSE',harvests:'HARVEST','farming-logs':'FARMING_LOG'}[flow])+'|'+key).digest('hex');
    const before=await Claim.findById(claimId).lean(),countBefore=await s.ledgerModels[flow].countDocuments({user:f.user._id});s.assert.ok(before);
    const killed=await stop(child,true),lost=await pending;
    child=await launch(null);
    // A very old timestamp must not grant permission to reopen/forget an uncertain claim.
    await Claim.collection.updateOne({_id:claimId},{$set:{updatedAt:new Date('2000-01-01')}});
    const replay=await Promise.all([post(child),post(child)]),different=await post(child,true);
    const countAfter=await s.ledgerModels[flow].countDocuments({user:f.user._id}),rows=await s.ledgerModels[flow].find({user:f.user._id}).lean();
    const url='http://127.0.0.1:'+child.port+s.ledgerPath(f,flow)+'/submissions/'+key;
    const response=await fetch(url,{headers:{Authorization:'Bearer '+f.token}}),status={status:response.status,data:await response.json()};
    const after=await Claim.findById(claimId).lean();
    s.observe({flow,point,killed,lost,countBefore,countAfter,replay,different,status,assets:[...assets],claimBefore:before,claimAfter:after,events,totals:rows.reduce((n,r)=>n+(r.amount||r.totalRevenue||0),0)});
    s.assert.equal(countAfter,point==='record'?1:0);s.assert.equal(different.status,409);s.assert.equal(different.data.code,'DRAFT_SUBMISSION_CONFLICT');
    s.assert.equal(after.owner,before.owner);s.assert.equal(after.state,'processing');s.assert.equal(after.updatedAt.getFullYear(),2000);
    s.assert.equal(assets.size,flow==='farming-logs'&&point!=='claim'?1:0);
    if(point==='record'){s.assert.ok(replay.every(r=>r.status===201));s.assert.equal(new Set(replay.map(r=>r.data.data.id)).size,1);if(flow==='farming-logs')s.assert.deepEqual(rows[0].images.map(i=>i.publicId),[...assets]);if(flow==='expenses')s.assert.equal(rows[0].amount,1000);if(flow==='harvests')s.assert.equal(rows[0].totalRevenue,7500000);}
    else {s.assert.ok(replay.every(r=>r.status===409&&r.data.code==='DRAFT_SUBMISSION_PENDING'));s.assert.match(replay[0].data.message,/chưa xác định/i);}
    s.assert.equal(status.status,200);s.assert.equal(status.data.data.status,point==='record'?'saved':'unknown');s.assert.equal(status.data.data.recordObserved,point==='record');
    const other=await s.ledgerFixture(),denied=await fetch(url,{headers:{Authorization:'Bearer '+other.token}});s.assert.equal(denied.status,404);
    s.assert.equal(await s.ledgerModels[flow].countDocuments({user:f.user._id}),countAfter);
   }finally{if(child&&child.exitCode===null&&child.signalCode===null)await stop(child);}
  });
 }
};
