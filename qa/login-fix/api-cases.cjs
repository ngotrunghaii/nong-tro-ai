'use strict';
const s=require('../independent-codex/session.cjs');
module.exports=async function apiCases(){
 for(const role of ['farmer','admin'])await s.caseRun('LOGIN-'+role.toUpperCase(),'active '+role+' QA account',
  'POST real login then jwt.verify','200, role matches, JWT verifies',async()=>{
   s.freshWindow();const user=await s.login(role+'@codex-qa.invalid');
   s[role+'Token']=user.token;const decoded=s.jwt.verify(user.token,s.secret);
   s.assert.equal(decoded.id,s.accounts[role]._id.toString());s.assert.equal(user.user.role,role);
   s.assert.equal(decoded.exp-decoded.iat,30*24*3600);
   return {status:200,role:user.user.role,jwtVerified:true,expiresInSeconds:decoded.exp-decoded.iat};
  });
 for(const [id,body,status]of [
  ['WRONG-PASSWORD',{email:'farmer@codex-qa.invalid',password:'wrong'},401],
  ['MISSING-EMAIL-ACCOUNT',{email:'missing@codex-qa.invalid',password:s.password},401],
  ['MISSING-EMAIL-FIELD',{password:s.password},400],
  ['MISSING-PASSWORD-FIELD',{email:'farmer@codex-qa.invalid'},400],
  ['MISSING-BOTH-FIELDS',{},400],
  ['LOCKED-LOGIN',{email:'locked@codex-qa.invalid',password:s.password},401],
  ['INVALID-EMAIL-STRING',{email:'invalid-email',password:s.password},400]
 ])await s.caseRun(id,'synthetic QA accounts','POST login','HTTP '+status,async()=>{
  s.freshWindow();const r=await s.request('POST','/api/auth/login',body);s.observe({status:r.status,body:r.data});s.assert.equal(r.status,status);return {status:r.status,body:r.data};
 });
 for(const [id,token,status]of [
  ['TOKEN-VALID',s.farmerToken,200],['TOKEN-MISSING',undefined,401],
  ['TOKEN-WRONG-SIGNATURE',s.jwt.sign({id:s.accounts.farmer._id.toString()},'different-qa-key'),401],
  ['TOKEN-EXPIRED',s.jwt.sign({id:s.accounts.farmer._id.toString()},s.secret,{expiresIn:-10}),401]
 ])await s.caseRun(id,'real backend protect','GET /me with distinct token condition','HTTP '+status,async()=>{
  if(id==='TOKEN-EXPIRED')s.assert.doesNotThrow(()=>s.jwt.verify(token,s.secret,{ignoreExpiration:true}));
  const r=await s.request('GET','/api/auth/me',undefined,token);s.observe({status:r.status,body:s.redact(r.data)});s.assert.equal(r.status,status);return s.current.actual;
 });
 await s.caseRun('ADMIN-BOUNDARY','real farmer JWT',
  'GET existing /api/admin/health','403 without admin data',async()=>{
   const r=await s.request('GET','/api/admin/health',undefined,s.farmerToken);
   s.observe({status:r.status,body:r.data});s.assert.equal(r.status,403);s.assert.equal(r.data.data,undefined);return s.current.actual;
  });
 await s.caseRun('PASSWORD-HASH','User created via actual save hook',
  'Read QA stored hash; run actual matchPassword and bcrypt.compare','bcrypt cost10, correct true, wrong false',async()=>{
   const user=await s.User.findById(s.accounts.farmer._id);s.assert.match(user.password,/^\$2[aby]\$10\$/);
   s.assert.notEqual(user.password,s.password);
   const correct=await user.matchPassword(s.password),wrong=await user.matchPassword('wrong');
   s.assert.equal(correct,true);s.assert.equal(wrong,false);s.assert.equal(await s.bcrypt.compare(s.password,user.password),true);
   return {hashCost:10,plaintextStored:false,actualMatchCorrect:correct,actualMatchWrong:wrong};
  });
 await s.caseRun('RESPONSE-LOGIN-ME','all sensitive fields populated in QA DB, including reset activation state',
  'Inspect actual login JSON and /me JSON','both omit every populated sensitive field',async()=>{
   s.freshWindow();const stored=await s.User.findById(s.accounts.farmer._id);
   for(const k of s.sensitiveFields)s.assert.ok(stored[k]!==undefined,'QA seed missing '+k);
   const login=await s.login(),me=await s.request('GET','/api/auth/me',undefined,login.token);
   s.assert.equal(me.status,200);
   const fields=[Object.keys(login.user),Object.keys(me.data.data.user)];
   for(const keys of fields)for(const k of s.sensitiveFields)s.assert.equal(keys.includes(k),false);
   return {populatedFields:s.sensitiveFields,loginFields:fields[0],meFields:fields[1],meStatus:200};
  });
};

