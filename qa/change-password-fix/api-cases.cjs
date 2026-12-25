'use strict';
const s=require('../independent-codex/session.cjs'),crypto=require('node:crypto');let serial=0;
const nextPassword='ChangedQaPassword!2026';
const run=(id,expected,fn)=>s.caseRun(id,'Original PATCH/protect/authLimiter/controller/User/bcrypt; isolated MongoDB','Actual HTTP; inspect saved hash/timestamp and /me',expected,async()=>{s.freshWindow();return fn();});
async function fixture(password=s.password,extras={}){
 const email='cp'+(++serial)+'@codex-qa.invalid',user=await s.User.create({fullName:'QA Change Password',email,password,...extras});
 const r=await s.request('POST','/api/auth/login',{email,password});
 s.assert.equal(r.status,extras.isActive===false?401:200);
 return {user,email,password,token:r.data.data?.token,sessionUser:r.data.data?.user};
}
const body=(f,extra={})=>({currentPassword:f.password,newPassword:nextPassword,confirmPassword:nextPassword,...extra});
async function state(id){const u=await s.User.findById(id).lean();return {hashFingerprint:crypto.createHash('sha256').update(u.password).digest('hex'),passwordChangedAt:u.passwordChangedAt?.toISOString()||null,authVersion:u.authVersion??null,role:u.role,isActive:u.isActive,fullName:u.fullName,email:u.email};}
const safe=r=>s.redact(r);
async function reject(id,makeBody,status=400,raw=false){
 await run(id,'HTTP'+status+'; password/timestamp unchanged; no technical error or token',async()=>{
  const f=await fixture(),before=await state(f.user._id),input=makeBody(f),r=await s.change(input,f.token,raw),after=await state(f.user._id);
  s.observe({response:safe(r),before,after,unchanged:JSON.stringify(before)===JSON.stringify(after)});
  s.assert.deepEqual(after,before);s.assert.equal(r.status,status);s.assert.equal(r.data.data?.token,undefined);s.assert.doesNotMatch(JSON.stringify(r.data),/CastError|ValidationError|E11000|TypeError|stack|mongoose|bcrypt/i);
 });
}
module.exports=async()=>{
 await run('API-VALID','200; new hash; old password fails; new login200, old login401; safe response',async()=>{
  const f=await fixture(),before=await state(f.user._id),r=await s.change(body(f),f.token),doc=await s.User.findById(f.user._id);
  const newLogin=await s.request('POST','/api/auth/login',{email:f.email,password:nextPassword}),oldLogin=await s.request('POST','/api/auth/login',{email:f.email,password:f.password});
  const actual={response:safe(r),before,after:await state(doc._id),bcryptCost10:/^\$2[aby]\$10\$/.test(doc.password),plaintextStored:doc.password===nextPassword,oldMatches:await doc.matchPassword(f.password),newMatches:await doc.matchPassword(nextPassword),newLogin:newLogin.status,oldLogin:oldLogin.status};
  s.observe(actual);s.assert.equal(JSON.stringify(r.data).includes(doc.password),false);s.assert.equal(JSON.stringify(r.data).includes(nextPassword),false);s.assert.equal(r.status,200);s.assert.equal(actual.oldMatches,false);s.assert.equal(actual.newMatches,true);s.assert.equal(actual.bcryptCost10,true);s.assert.equal(actual.plaintextStored,false);s.assert.equal(newLogin.status,200);s.assert.equal(oldLogin.status,401);s.assert.ok(actual.after.passwordChangedAt);
  s.assert.deepEqual(r.data,{success:true,message:'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',data:{}});
 });
 await run('API-WRONG-CURRENT','401 for wrong current password; DB unchanged; existing JWT remains valid',async()=>{
  const f=await fixture(),before=await state(f.user._id),r=await s.change(body(f,{currentPassword:'wrong-current'}),f.token),me=await s.request('GET','/api/auth/me',undefined,f.token),after=await state(f.user._id);
  s.observe({response:safe(r),meStatus:me.status,before,after});s.assert.equal(r.status,401);s.assert.equal(r.data.code,'CURRENT_PASSWORD_INVALID');s.assert.equal(me.status,200);s.assert.deepEqual(after,before);
 });
 await reject('API-SAME-PASSWORD',f=>body(f,{newPassword:f.password,confirmPassword:f.password}));
 await reject('API-CONFIRM-MISMATCH',f=>body(f,{confirmPassword:'different'}));
 for(const field of ['currentPassword','newPassword','confirmPassword']){
  await reject('API-MISSING-'+field,f=>{const b=body(f);delete b[field];return b;});
  for(const [kind,value]of [['empty',''],['null',null],['object',{}],['array',['synthetic']],['number',123456],['boolean',true]]){
   await reject('API-TYPE-'+field+'-'+kind,f=>body(f,{[field]:value,...(field==='newPassword'?{confirmPassword:value}:{})}));
  }
 }
 for(const [kind,value,raw,status]of [['absent',undefined,false,400],['null','null',true,400],['array',[],false,400],['scalar','"scalar"',true,400],['malformed','{"newPassword":',true,400],['oversize',JSON.stringify({padding:'x'.repeat(103000)}),true,413]])await reject('API-BODY-'+kind,()=>value,status,raw);
 for(const n of [1,5])await reject('API-NEW-LENGTH-'+n,f=>body(f,{newPassword:'a'.repeat(n),confirmPassword:'a'.repeat(n)}));
 for(const [id,password]of [['LEN6','a'.repeat(6)],['LEN7','a'.repeat(7)],['LEN8','a'.repeat(8)],['ASCII72','a'.repeat(72)],['ASCII73','a'.repeat(73)],['ASCII100','a'.repeat(100)],['UNICODE72','ậ'.repeat(24)],['UNICODE73','ậ'.repeat(24)+'X'],['EMOJI72','😀'.repeat(18)],['EMOJI73','😀'.repeat(18)+'X'],['SPACES',' '.repeat(8)],['SPACE-CASE',' QaPass! ']]){
  await run('API-BOUNDARY-'+id,'6 JS units minimum, 72 UTF-8 bytes maximum; rejected inputs leave DB unchanged',async()=>{
   const f=await fixture(),before=await state(f.user._id),r=await s.change(body(f,{newPassword:password,confirmPassword:password}),f.token),doc=await s.User.findById(f.user._id);
   if(Buffer.byteLength(password)>72){s.observe({status:r.status,jsLength:password.length,utf8Bytes:Buffer.byteLength(password),before,after:await state(f.user._id)});s.assert.equal(r.status,400);s.assert.deepEqual(await state(f.user._id),before);return;}
   const exact=await doc.matchPassword(password),transformed=(id==='SPACE-CASE')?{trim:await doc.matchPassword(password.trim()),lower:await doc.matchPassword(password.toLowerCase())}:null;
   s.observe({status:r.status,jsLength:password.length,utf8Bytes:Buffer.byteLength(password),exact,transformed,changedAt:doc.passwordChangedAt?.toISOString()});s.assert.equal(r.status,200);s.assert.equal(exact,true);if(transformed)s.assert.deepEqual(transformed,{trim:false,lower:false});
  });
 }
 for(const [kind,prefix]of [['ASCII','a'.repeat(72)],['UNICODE','ậ'.repeat(24)],['EMOJI','😀'.repeat(18)]]){
  await run('POLICY-SUFFIX-'+kind,'Reject the 73-byte candidate before bcrypt and leave password/version unchanged',async()=>{
   const f=await fixture(),before=await state(f.user._id),password=prefix+'X',r=await s.change(body(f,{newPassword:password,confirmPassword:password}),f.token),doc=await s.User.findById(f.user._id),differentSuffixMatches=await doc.matchPassword(prefix+'Y');
   s.observe({status:r.status,bytes:Buffer.byteLength(password),differentSuffixMatches,dbUnchanged:JSON.stringify(before)===JSON.stringify(await state(f.user._id))});
   s.assert.equal(r.status,400);s.assert.deepEqual(await state(f.user._id),before);s.assert.equal(differentSuffixMatches,false);
  });
 }
 await run('API-LEGACY-CURRENT-LONG','Legacy currentPassword100 bytes remains verifiable; change to valid shorter password',async()=>{
  const f=await fixture('Legacy!'+ 'x'.repeat(93)),r=await s.change(body(f),f.token),doc=await s.User.findById(f.user._id);
  s.observe({currentBytes:Buffer.byteLength(f.password),status:r.status,newMatches:await doc.matchPassword(nextPassword)});s.assert.equal(r.status,200);s.assert.equal(await doc.matchPassword(nextPassword),true);
 });
 for(const kind of ['missing','fake','expired']){
  await run('API-TOKEN-'+kind,'401 SESSION_INVALID, no DB change',async()=>{
   const f=await fixture(),before=await state(f.user._id),token=kind==='missing'?undefined:kind==='fake'?'invalid-jwt':s.jwt.sign({id:String(f.user._id),role:'farmer'},s.secret,{expiresIn:-10}),r=await s.change(body(f),token);
   s.observe({response:safe(r),unchanged:JSON.stringify(before)===JSON.stringify(await state(f.user._id))});s.assert.equal(r.status,401);s.assert.equal(r.data.code,'SESSION_INVALID');s.assert.deepEqual(await state(f.user._id),before);
  });
 }
 await run('API-LOCKED','403 ACCOUNT_LOCKED; no password update',async()=>{const f=await fixture();await s.User.updateOne({_id:f.user._id},{$set:{isActive:false}});const before=await state(f.user._id),r=await s.change(body(f),f.token);s.observe({response:safe(r),unchanged:JSON.stringify(before)===JSON.stringify(await state(f.user._id))});s.assert.equal(r.status,403);s.assert.equal(r.data.code,'ACCOUNT_LOCKED');s.assert.deepEqual(await state(f.user._id),before);});
 await run('API-ADMIN-FIELDS','Only authenticated account password changes; target account/admin fields untouched',async()=>{
  const f=await fixture(),other=await fixture(),targetBefore=await state(other.user._id),ownBefore=await state(f.user._id);
  const r=await s.change(body(f,{userId:String(other.user._id),id:String(other.user._id),_id:String(other.user._id),role:'admin',isActive:false,passwordChangedAt:'2099-01-01',authVersion:999,resetPasswordToken:'synthetic',resetOtpHash:'synthetic',permissions:['*'],isAdmin:true}),f.token);
  const ownAfter=await state(f.user._id),targetAfter=await state(other.user._id);
  s.observe({response:safe(r),ownBefore,ownAfter,targetBefore,targetAfter});s.assert.equal(r.status,200);s.assert.deepEqual(targetAfter,targetBefore);s.assert.equal(ownAfter.role,'farmer');s.assert.equal(ownAfter.isActive,true);s.assert.equal(ownAfter.authVersion,ownBefore.authVersion+1);s.assert.notEqual(ownAfter.authVersion,999);s.assert.notEqual(ownAfter.passwordChangedAt,'2099-01-01T00:00:00.000Z');const own=await s.User.findById(f.user._id).lean();s.assert.equal(own.resetPasswordToken,undefined);s.assert.equal(own.resetOtpHash,undefined);s.assert.equal(own.permissions,undefined);
 });
 await run('API-DATABASE-ERROR','Real failed update returns generic500; DB unchanged; no false success',async()=>{
  const f=await fixture(),before=await state(f.user._id);
  await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['update'],errorCode:2}});
  const r=await s.change(body(f),f.token),after=await state(f.user._id);s.observe({response:safe(r),before,after});s.assert.equal(r.status,500);s.assert.deepEqual(after,before);s.assert.deepEqual(r.data,{success:false,message:'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',errors:null});
 });
 for(const sameSecond of [true,false]){
  await run(sameSecond?'SESSION-SAME-SECOND':'SESSION-NEXT-SECOND','Both prior tokens invalid401 SESSION_INVALID; other account200; re-login new password200',async()=>{
   const rounds=[];const natural=Date.now;
   try{
    for(let i=0;i<3;i++){
     s.freshWindow();const epoch=Math.floor((s.realNow()+s.offset)/1000)*1000+i*5000;let logical=epoch;Date.now=()=>logical;
     const f=await fixture();const other=await fixture();const tokenOther=other.token;
     logical=epoch+1100;const login2=await s.request('POST','/api/auth/login',{email:f.email,password:f.password}),currentToken=login2.data.data.token;
     logical=sameSecond?epoch+1800:epoch+2800;
     const r=await s.change(body(f),currentToken),saved=await s.User.findById(f.user._id).lean();
     const responses=[];for(const token of [currentToken,f.token,tokenOther])responses.push(await s.request('GET','/api/auth/me',undefined,token));
     const relogin=await s.request('POST','/api/auth/login',{email:f.email,password:nextPassword}),newMe=await s.request('GET','/api/auth/me',undefined,relogin.data.data.token);
     rounds.push({round:i+1,registrationNotInvolved:true,changeStatus:r.status,currentTokenIat:s.jwt.decode(currentToken).iat,otherSessionIat:s.jwt.decode(f.token).iat,passwordChangedAt:saved.passwordChangedAt.toISOString(),changedSecond:Math.floor(saved.passwordChangedAt.getTime()/1000),tokensDistinct:f.token!==currentToken,me:responses.map(x=>({status:x.status,code:x.data.code||null})),newLogin:relogin.status,newMe:newMe.status});
    }
   }finally{Date.now=natural;}
   s.observe({clock:'Controlled Date.now only; original HTTP JWT creation/DB/protect unchanged',rounds});
   for(const r of rounds){s.assert.deepEqual(r.me.map(x=>x.status),[401,401,200]);s.assert.deepEqual(r.me.slice(0,2).map(x=>x.code),['SESSION_INVALID','SESSION_INVALID']);s.assert.equal(r.newLogin,200);s.assert.equal(r.newMe,200);}
  });
 }
 await run('RATE-CHANGE','10 original controller calls, 11th429; unchanged10/15min rate config',async()=>{
  const f=await fixture(),before=s.changeControllerCalls,statuses=[];
  for(let i=0;i<11;i++)statuses.push((await s.change(body(f,{confirmPassword:'mismatch'}),f.token)).status);
  s.observe({statuses,controllerDelta:s.changeControllerCalls-before});s.assert.deepEqual(statuses,[400,400,400,400,400,400,400,400,400,400,429]);s.assert.equal(s.changeControllerCalls-before,10);
  const login=await s.request('POST','/api/auth/login',{email:f.email,password:f.password}),me=await s.request('GET','/api/auth/me',undefined,f.token);s.observe({statuses,controllerDelta:s.changeControllerCalls-before,loginAfterExhaustion:login.status,meAfterExhaustion:me.status});s.assert.equal(login.status,200);s.assert.equal(me.status,200);
 });
 await run('RATE-LOGIN-INDEPENDENCE','Exhausting loginLimiter does not consume change-password quota',async()=>{
  const f=await fixture(),statuses=[];for(let i=0;i<11;i++)statuses.push((await s.request('POST','/api/auth/login',{email:'none@codex-qa.invalid',password:'bad'})).status);
  const r=await s.change(body(f,{confirmPassword:'mismatch'}),f.token);s.observe({loginStatuses:statuses,changeStatus:r.status});s.assert.equal(statuses.at(-1),429);s.assert.equal(r.status,400);
 });
};
module.exports={run:module.exports,fixture,body,state,nextPassword};

