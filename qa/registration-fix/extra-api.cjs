'use strict';
const s=require('../independent-codex/session.cjs'),valid=require('./api-cases.cjs').valid;
const run=(id,expected,fn)=>s.caseRun(id,'Original registration + QA MongoDB','Real HTTP, inspect DB and observation counters',expected,fn);
module.exports=async()=>{
 for(const [kind,password,expected]of [['UTF8-72','ậ'.repeat(24),201],['UTF8-73','ậ'.repeat(24)+'a',400],['EMOJI-72','😀'.repeat(18),201],['EMOJI-73','😀'.repeat(18)+'a',400],['NFD-72','a\u0301'.repeat(24),201],['NFD-73','a\u0301'.repeat(24)+'x',400]]){
  await run('REG001-'+kind,'UTF-8 byte length controls acceptance; exact password unchanged',async()=>{
   const body=valid({password}),before=await s.User.countDocuments(),metrics={...s.metrics},r=await s.register(body);
   const delta=await s.User.countDocuments()-before,metricDelta=Object.fromEntries(Object.keys(metrics).map(k=>[k,s.metrics[k]-metrics[k]]));
   const doc=expected===201?await s.User.findOne({email:body.email}):null;
   const actual={status:r.status,bytes:Buffer.byteLength(password),jsLength:password.length,delta,metricDelta,exactHashMatches:doc?await doc.matchPassword(password):null,tokenIssued:!!r.data.data?.token};s.observe(actual);
   s.assert.equal(r.status,expected);s.assert.equal(delta,expected===201?1:0);
   if(expected===400){s.assert.deepEqual(metricDelta,{queries:0,creates:0,hashes:0});s.assert.equal(actual.tokenIssued,false);}else s.assert.equal(actual.exactHashMatches,true);
  });
 }
 await run('REG001-PASSWORD-UNCHANGED','Registration never trims/cases/prehashes the accepted password',async()=>{
  const password=' QaPass! ',body=valid({password}),r=await s.register(body),doc=await s.User.findOne({email:body.email});
  const matches=await Promise.all([password,password.trim(),password.toLowerCase()].map(x=>doc.matchPassword(x)));s.observe({status:r.status,matches});s.assert.equal(r.status,201);s.assert.deepEqual(matches,[true,false,false]);
 });
 await run('REG001-LEGACY-LOGIN','Existing short and >72-byte hashes still usable in unchanged login/model',async()=>{
  const statuses=[];
  for(const [kind,password]of [['long','a'.repeat(100)],['short','a']]){
   const doc=await s.User.create({fullName:'QA legacy',email:'legacy-'+kind+'@codex-qa.invalid',password:s.password});
   await s.User.updateOne({_id:doc._id},{$set:{password:await s.bcrypt.hash(password,10)}});
   s.freshWindow();statuses.push((await s.request('POST','/api/auth/login',{email:doc.email,password})).status);
  }
  s.observe({statuses,sharedHookAndMatchPasswordUnchanged:true});s.assert.deepEqual(statuses,[200,200]);
 });
 await run('REG004-RACE-CASE','Five mixed-case races: statuses201+409, one lowercase account',async()=>{
  const rounds=[];for(let i=0;i<5;i++){
   const email='mixed-race-'+i+'@codex-qa.invalid',body=valid({email}),r=await Promise.all([s.register(body),s.register({...body,email:email.toUpperCase()})]);
   const count=await s.User.countDocuments({email}),doc=await s.User.findOne({email}).lean();rounds.push({email,statuses:r.map(x=>x.status).sort(),count,storedEmail:doc.email});
  }
  s.observe(rounds);for(const r of rounds){s.assert.deepEqual(r.statuses,[201,409]);s.assert.equal(r.count,1);s.assert.equal(r.storedEmail,r.email);}
 });
 for(const [id,errorCode]of [['REG003-REAL-DB-ERROR',2],['REG004-NONEMAIL-DB-DUPLICATE',11000]]){
  await run(id,'A real DB fault not identifiable as email index remains generic500',async()=>{
   const body=valid(),before=await s.User.countDocuments();
   await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['insert'],errorCode}});
   const r=await s.register(body),delta=await s.User.countDocuments()-before;s.observe({status:r.status,body:r.data,delta,errorCode});
   s.assert.equal(r.status,500);s.assert.equal(delta,0);s.assert.deepEqual(r.data,{success:false,message:'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',errors:null});
   s.assert.equal((await s.register(body)).status,201);
  });
 }
};

