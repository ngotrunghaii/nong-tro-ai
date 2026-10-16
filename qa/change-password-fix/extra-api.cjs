'use strict';
const s=require('../independent-codex/session.cjs');
const api=require('./api-cases.cjs');
let serial=0;
const run=(id,expected,fn)=>s.caseRun(id,'Guarded loopback backend, actual auth router/User/JWT/MongoDB/bcrypt','Real HTTP and database assertions',expected,async()=>{s.freshWindow();await fn();});
const unique=()=>`cpfix${++serial}@codex-qa.invalid`;
const me=token=>s.request('GET','/api/auth/me',undefined,token);

module.exports=async()=>{
 await run('VERSION-LEGACY-ACCOUNT-TOKEN','Versionless account and JWT work before change; legacy JWT revoked after change',async()=>{
  const f=await api.fixture();await s.User.collection.updateOne({_id:f.user._id},{$unset:{authVersion:''}});
  const legacy=s.jwt.sign({id:String(f.user._id),role:'farmer'},s.secret,{expiresIn:'30d'});
  const before=await me(legacy),change=await s.change(api.body(f),legacy),after=await me(legacy);
  const fresh=await s.request('POST','/api/auth/login',{email:f.email,password:api.nextPassword});
  const freshMe=await me(fresh.data.data?.token),doc=await s.User.collection.findOne({_id:f.user._id});
  s.observe({before:before.status,change:change.status,after:{status:after.status,code:after.data.code},fresh:fresh.status,freshMe:freshMe.status,dbVersion:doc.authVersion,newClaim:s.jwt.decode(fresh.data.data.token).authVersion});
  s.assert.equal(before.status,200);s.assert.equal(change.status,200);s.assert.equal(after.status,401);s.assert.equal(after.data.code,'SESSION_INVALID');s.assert.equal(doc.authVersion,1);s.assert.equal(fresh.status,200);s.assert.equal(freshMe.status,200);
 });
 await run('VERSION-INVALID-CLAIMS','Malformed or mismatched signed version claims are rejected',async()=>{
  const f=await api.fixture(),results=[];
  for(const value of ['0',null,-1,0.5,1,{},[],Number.MAX_SAFE_INTEGER+1]){
   const token=s.jwt.sign({id:String(f.user._id),role:'farmer',authVersion:value},s.secret,{expiresIn:'30d'}),r=await me(token);
   results.push({type:Array.isArray(value)?'array':typeof value,value:Array.isArray(value)?'array':value,status:r.status,code:r.data.code});
   s.assert.equal(r.status,401);s.assert.equal(r.data.code,'SESSION_INVALID');
  }
  const valid=await me(f.token);s.observe({results,valid:valid.status});s.assert.equal(valid.status,200);
 });
 await run('VERSION-SAME-SECOND-PERSISTENCE','Old same-second token remains invalid at +61 seconds and +1 hour; fresh same-second token works',async()=>{
  const original=Date.now,epoch=Math.floor((s.realNow()+s.offset)/1000)*1000;let now=epoch+100;
  try{
   Date.now=()=>now;const f=await api.fixture(),other=await api.fixture();now=epoch+800;
   const changed=await s.change(api.body(f),f.token),fresh=await s.request('POST','/api/auth/login',{email:f.email,password:api.nextPassword});
   const immediate=await me(f.token),newMe=await me(fresh.data.data.token),otherMe=await me(other.token);
   now=epoch+61000;const after61=await me(f.token);now=epoch+3600000;const afterHour=await me(f.token);
   s.observe({sameIat:s.jwt.decode(f.token).iat===s.jwt.decode(fresh.data.data.token).iat,change:changed.status,immediate:immediate.status,after61:after61.status,afterHour:afterHour.status,newMe:newMe.status,otherMe:otherMe.status,dbVersion:(await s.User.findById(f.user._id)).authVersion});
   s.assert.equal(changed.status,200);s.assert.equal(immediate.status,401);s.assert.equal(after61.status,401);s.assert.equal(afterHour.status,401);s.assert.equal(newMe.status,200);s.assert.equal(otherMe.status,200);s.assert.equal(s.current.actual.sameIat,true);
  }finally{Date.now=original;}
 });
 await run('VERSION-CONCURRENT-CHANGES','One of two concurrent changes succeeds; version increments once and loser cannot overwrite',async()=>{
  const f=await api.fixture(),before=await api.state(f.user._id),first='ConcurrentFirst!2026',second='ConcurrentSecond!2026';
  const [a,b]=await Promise.all([s.change(api.body(f,{newPassword:first,confirmPassword:first}),f.token),s.change(api.body(f,{newPassword:second,confirmPassword:second}),f.token)]);
  const doc=await s.User.findById(f.user._id),after=await api.state(f.user._id),oldMe=await me(f.token);
  const firstMatch=await doc.matchPassword(first),secondMatch=await doc.matchPassword(second);
  s.observe({statuses:[a.status,b.status],codes:[a.data.code||null,b.data.code||null],beforeVersion:before.authVersion,afterVersion:after.authVersion,firstMatch,secondMatch,oldMe:oldMe.status});
  s.assert.deepEqual([a.status,b.status].sort((x,y)=>x-y),[200,401]);s.assert.equal((a.status===401?a:b).data.code,'SESSION_INVALID');s.assert.equal(after.authVersion,before.authVersion+1);s.assert.notEqual(after.hashFingerprint,before.hashFingerprint);s.assert.equal(Number(firstMatch)+Number(secondMatch),1);s.assert.equal(oldMe.status,401);
 });
 await run('REGRESSION-REGISTER-72','Registration accepts 72 bytes, rejects 73; JWT version and public user serialization safe',async()=>{
  const email72=unique(),email73=unique();
  const accepted=await s.request('POST','/api/auth/register',{fullName:'QA Registration 72',email:email72,password:'R'.repeat(72),role:'admin',authVersion:999});
  const rejected=await s.request('POST','/api/auth/register',{fullName:'QA Registration 73',email:email73,password:'R'.repeat(73)});
  const doc=await s.User.findOne({email:email72}),absent=await s.User.findOne({email:email73});
  const login=await s.request('POST','/api/auth/login',{email:email72,password:'R'.repeat(72)}),profile=await me(login.data.data?.token);
  s.observe({accepted:accepted.status,rejected:rejected.status,savedRole:doc.role,savedVersion:doc.authVersion,rejectedCount:Number(!!absent),claim:s.jwt.decode(accepted.data.data?.token)?.authVersion,login:login.status,me:profile.status,publicFields:Object.keys(accepted.data.data?.user||{})});
  s.assert.equal(accepted.status,201);s.assert.equal(rejected.status,400);s.assert.equal(doc.role,'farmer');s.assert.equal(doc.authVersion,0);s.assert.equal(absent,null);s.assert.equal(s.jwt.decode(accepted.data.data.token).authVersion,0);s.assert.equal(login.status,200);s.assert.equal(profile.status,200);for(const key of ['password','authVersion','resetPasswordToken'])s.assert.equal(accepted.data.data.user[key],undefined);
 });
 await run('REGRESSION-LOGIN-APP04','Locked and missing login use the same generic 401 public response',async()=>{
  const locked=await s.request('POST','/api/auth/login',{email:'locked@codex-qa.invalid',password:'wrong'}),missing=await s.request('POST','/api/auth/login',{email:unique(),password:'wrong'});
  s.observe({locked:locked.status,missing:missing.status,sameBody:JSON.stringify(locked.data)===JSON.stringify(missing.data)});s.assert.equal(locked.status,401);s.assert.equal(missing.status,401);s.assert.deepEqual(locked.data,missing.data);
 });
 await run('REGRESSION-FORBIDDEN-SESSION','Farmer admin 403 FORBIDDEN keeps /me session valid',async()=>{
  const f=await api.fixture(),forbidden=await s.request('GET','/api/admin/health',undefined,f.token),profile=await me(f.token);
  s.observe({forbidden:forbidden.status,code:forbidden.data.code,me:profile.status});s.assert.equal(forbidden.status,403);s.assert.equal(forbidden.data.code,'FORBIDDEN');s.assert.equal(profile.status,200);
 });
 await run('POLICY-UNICODE-MINIMUM','JavaScript length 5 rejects and length 6 accepts for Vietnamese and emoji',async()=>{
  const outcomes=[];
  for(const [kind,short,valid]of [['Vietnamese','ấ'.repeat(5),'ấ'.repeat(6)],['emoji','😀'.repeat(2),'😀'.repeat(3)]]){
   const f=await api.fixture(),before=await api.state(f.user._id),r5=await s.change(api.body(f,{newPassword:short,confirmPassword:short}),f.token),unchanged=await api.state(f.user._id);
   const r6=await s.change(api.body(f,{newPassword:valid,confirmPassword:valid}),f.token),doc=await s.User.findById(f.user._id);
   outcomes.push({kind,shortLength:short.length,validLength:valid.length,shortStatus:r5.status,unchanged:JSON.stringify(before)===JSON.stringify(unchanged),validStatus:r6.status,exact:await doc.matchPassword(valid)});
  }
  s.observe({outcomes});for(const x of outcomes){s.assert.equal(x.shortStatus,400);s.assert.equal(x.unchanged,true);s.assert.equal(x.validStatus,200);s.assert.equal(x.exact,true);}
 });
 await run('POLICY-NFD-EXACT','NFD password remains byte-exact; NFC equivalent does not match',async()=>{
  const f=await api.fixture(),nfd='e\u0301'.repeat(3),nfc=nfd.normalize('NFC'),r=await s.change(api.body(f,{newPassword:nfd,confirmPassword:nfd}),f.token),doc=await s.User.findById(f.user._id);
  const actual={status:r.status,jsLength:nfd.length,utf8Bytes:Buffer.byteLength(nfd),exact:await doc.matchPassword(nfd),normalizedMatches:await doc.matchPassword(nfc)};
  s.observe(actual);s.assert.equal(r.status,200);s.assert.equal(actual.jsLength,6);s.assert.equal(actual.exact,true);s.assert.equal(actual.normalizedMatches,false);
 });
};
