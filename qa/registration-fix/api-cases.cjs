'use strict';
const s=require('../independent-codex/session.cjs');
let n=0;const valid=(extra={})=>({fullName:'  QA Đăng Ký  ',email:'reg'+(++n)+'@codex-qa.invalid',phone:'  0900000000  ',password:s.password,...extra});
const run=(id,expected,fn)=>s.caseRun(id,'Real QA HTTP + MongoDB','POST /api/auth/register; inspect DB and response',expected,fn);
const safe=r=>s.redact(r);
async function invalid(id,body,raw=false,status=400){
 await run(id,'Reject input with '+status+'; no account; no internal error disclosure',async()=>{
  const before=await s.User.countDocuments(),metrics={...s.metrics},r=await s.register(body,raw),delta=await s.User.countDocuments()-before;
  const metricDelta=Object.fromEntries(Object.keys(metrics).map(k=>[k,s.metrics[k]-metrics[k]]));
  s.observe({response:safe(r),databaseDelta:delta,metricDelta});
  s.assert.deepEqual(metricDelta,{queries:0,creates:0,hashes:0});
  s.assert.equal(delta,0);s.assert.equal(r.status,status);s.assert.doesNotMatch(JSON.stringify(r.data),/CastError|ValidationError|E11000|TypeError|stack|mongoose/i);
 });
}
module.exports=async()=>{
 await run('API-VALID','201; one correct farmer; active; bcrypt hook; no sensitive response; login and /me usable',async()=>{
  const body=valid(),before=await s.User.countDocuments(),r=await s.register(body),doc=await s.User.findOne({email:body.email}).lean();
  s.createdEmail=body.email;
  const login=await s.request('POST','/api/auth/login',{email:body.email,password:body.password});
  const me=await s.request('GET','/api/auth/me',undefined,r.data.data?.token);
  const secretFields=s.sensitiveFields.filter(k=>Object.hasOwn(r.data.data?.user||{},k));
  s.observe({registration:safe(r),database:{id:String(doc?._id),fullName:doc?.fullName,email:doc?.email,phone:doc?.phone,role:doc?.role,isActive:doc?.isActive,countDelta:await s.User.countDocuments()-before,passwordIsBcrypt:/^\$2[aby]\$10\$/.test(doc?.password),passwordMatches:await s.bcrypt.compare(body.password,doc.password),plaintextStored:doc.password===body.password},secretFields,loginStatus:login.status,meStatus:me.status});
  // Response secrecy: test actual JSON before evidence redaction, including accidental hash aliases.
  const publicJSON=JSON.stringify(r.data);s.assert.equal(publicJSON.includes(doc.password),false);s.assert.equal(publicJSON.includes(body.password),false);
  s.assert.equal(r.status,201);s.assert.equal(await s.User.countDocuments()-before,1);s.assert.equal(doc.fullName,body.fullName.trim());s.assert.equal(doc.phone,body.phone.trim());s.assert.equal(doc.role,'farmer');s.assert.equal(doc.isActive,true);
  s.assert.match(doc.password,/^\$2[aby]\$10\$/);s.assert.ok(await s.bcrypt.compare(body.password,doc.password));s.assert.deepEqual(secretFields,[]);s.assert.equal(login.status,200);s.assert.equal(me.status,200);
 });
 await run('API-INDEX','Unique email index exists in actual QA database',async()=>{s.observe(s.indexes);s.assert.ok(s.indexes.some(x=>x.key.email===1&&x.unique));});
 for(const field of ['fullName','email','password']){
  const body=valid();delete body[field];await invalid('API-MISSING-'+field,body);
  for(const [kind,value]of [['empty',''],['null',null],['object',{}],['array',[]],['number',123456],['boolean',true]])await invalid('API-TYPE-'+field+'-'+kind,valid({[field]:value}));
 }
 await invalid('API-NAME-SPACES',valid({fullName:'   '}));
 for(const [kind,value]of [['object',{}],['array',[]],['number',123456],['boolean',true]])await invalid('API-TYPE-phone-'+kind,valid({phone:value}));
 for(const value of [undefined,'',null,'not-a-phone']){
  await run('API-PHONE-'+(value===undefined?'omitted':value===null?'null':value===''?'empty':'text'),'Observe optional phone: no phone-format rule currently specified',async()=>{
   const body=valid({phone:value}),r=await s.register(body),doc=await s.User.findOne({email:body.email}).lean();
   s.observe({response:safe(r),storedPhone:doc?.phone??null});s.assert.equal(r.status,201);
  });
 }
 for(const [kind,value]of [['missing-at','abc.invalid'],['missing-domain','x@'],['two-at','x@@a.invalid'],['space','a b@c.invalid'],['operator',{$ne:null}],['array-string',['array@codex-qa.invalid']]])await invalid('API-EMAIL-'+kind,valid({email:value}));
 for(const len of [1,5])await invalid('API-PASSWORD-LEN-'+len,valid({password:'a'.repeat(len)}));
 for(const [kind,password]of [['6','a'.repeat(6)],['7','a'.repeat(7)],['72','a'.repeat(72)],['spaces',' '.repeat(6)],['unicode','ậ'.repeat(6)]]){
  await run('API-PASSWORD-'+kind,'Current rule >=6 JS characters; accepted and actual bcrypt matches',async()=>{const body=valid({password}),r=await s.register(body),doc=await s.User.findOne({email:body.email});s.observe({status:r.status,characters:password.length,bytes:Buffer.byteLength(password),hashMatches:doc?await doc.matchPassword(password):false});s.assert.equal(r.status,201);s.assert.ok(await doc.matchPassword(password));});
 }
 for(const len of [73,100])await invalid('API-PASSWORD-'+len,valid({password:'a'.repeat(len)}));
 await invalid('API-PASSWORD-SUFFIX',valid({password:'a'.repeat(72)+'X'}));
 await run('API-ADMIN-FIELDS','Public request cannot set role/activation/reset/admin fields',async()=>{
  const body=valid({role:'admin',isActive:false,avatar:'https://injected.invalid/avatar',passwordChangedAt:'2099-01-01',resetPasswordToken:'synthetic-reset',resetPasswordExpire:'2099-01-01',resetOtpHash:'synthetic-otp',resetOtpExpire:'2099-01-01',resetOtpAttempts:99,resetOtpLastSentAt:'2099-01-01',token:'synthetic-token',isAdmin:true,permissions:['*'],_id:'aaaaaaaaaaaaaaaaaaaaaaaa',createdAt:'2000-01-01'});
  const r=await s.register(body),doc=await s.User.findOne({email:body.email}).lean();
  s.observe({response:safe(r),database:s.redact(doc)});
  s.assert.equal(r.status,201);s.assert.equal(doc.role,'farmer');s.assert.equal(doc.isActive,true);s.assert.equal(doc.avatar,'');s.assert.equal(doc.resetOtpAttempts,0);
  for(const k of ['resetPasswordToken','resetPasswordExpire','resetOtpHash','resetOtpExpire','resetOtpLastSentAt','passwordChangedAt','token','isAdmin','permissions'])s.assert.equal(doc[k],undefined);
  s.assert.notEqual(String(doc._id),body._id);s.assert.notEqual(doc.createdAt.getUTCFullYear(),2000);
  for(const k of s.sensitiveFields)s.assert.equal(r.data.data.user[k],undefined);
  s.assert.equal(s.jwt.verify(r.data.data.token,s.secret).role,'farmer');
 });
 await run('API-DUPLICATE','409; exactly one account',async()=>{const r=await s.register(valid({email:s.createdEmail})),count=await s.User.countDocuments({email:s.createdEmail});s.observe({response:safe(r),count});s.assert.equal(r.status,409);s.assert.equal(count,1);});
 await run('API-CONCURRENT-UNIQUENESS','Five pairs of simultaneous requests never create duplicate accounts',async()=>{
  const rounds=[];for(let i=0;i<5;i++){const body=valid(),responses=await Promise.all([s.register(body),s.register(body)]);rounds.push({email:body.email,statuses:responses.map(r=>r.status),count:await s.User.countDocuments({email:body.email})});}
  s.races=rounds;s.observe(rounds);s.assert.ok(rounds.every(x=>x.count===1&&x.statuses.filter(v=>v===201).length===1));
 });
 await run('API-CONCURRENT-CONFLICT','Losing concurrent request returns 409 rather than 500',async()=>{s.observe(s.races);s.assert.ok(s.races.every(x=>x.statuses.includes(409)));});
 await run('API-EMAIL-CASE','Store lowercase; login with upper/lower email; case duplicate returns 409',async()=>{
  const email='Case'+(++n)+'@CODEX-QA.INVALID',r=await s.register(valid({email})),doc=await s.User.findOne({email}).lean();
  const statuses=[];for(const e of [email,email.toLowerCase()])statuses.push((await s.request('POST','/api/auth/login',{email:e,password:s.password})).status);
  const duplicate=await s.register(valid({email:email.toLowerCase()}));s.observe({registerStatus:r.status,storedEmail:doc.email,loginStatuses:statuses,duplicateStatus:duplicate.status});s.assert.equal(doc.email,email.toLowerCase());s.assert.deepEqual(statuses,[200,200]);s.assert.equal(duplicate.status,409);
 });
 await invalid('API-EMAIL-SPACES',valid({email:' space@codex-qa.invalid '}));
 await run('API-LOGIN-SPACES','Observe registration/login both reject whitespace before model trim',async()=>{const r=await s.request('POST','/api/auth/login',{email:' '+s.createdEmail+' ',password:s.password});s.observe(safe(r));s.assert.equal(r.status,400);});
 await run('API-CONFIRM-UNSUPPORTED','Record that API ignores confirmPassword; no mismatch requirement in implemented contract',async()=>{const r=await s.register(valid({confirmPassword:'different'}));s.observe({status:r.status,supported:false});s.assert.equal(r.status,201);});
 for(const [kind,body]of [['null','null'],['array','[]'],['string','"value"'],['malformed','{"email":'],['oversize',JSON.stringify({padding:'x'.repeat(103000)})]])await invalid('API-BODY-'+kind,body,true,kind==='oversize'?413:400);
 await invalid('API-BODY-absent',undefined);
 await run('API-RATE-LIMIT','15.4: one address creates 20 accounts per hour, then 429 with Retry-After and no new account; another address continues',async()=>{
  const before=await s.User.countDocuments(),ip='198.51.100.7',statuses=[];for(let i=0;i<22;i++)statuses.push((await s.register(valid(),false,ip)).status);
  const created=await s.User.countDocuments()-before,refused=await s.register(valid(),false,ip),other=await s.register(valid(),false,'198.51.100.8');
  s.observe({statuses,created,retryAfter:refused.retryAfter,message:refused.data.message,other:other.status});
  s.assert.deepEqual(statuses,[...Array(20).fill(201),429,429]);s.assert.equal(created,20);s.assert.ok(Number(refused.retryAfter)>0);s.assert.match(refused.data.message,/thử lại sau \d+ phút/);s.assert.equal(other.status,201);
 });
};
module.exports.valid=valid;

