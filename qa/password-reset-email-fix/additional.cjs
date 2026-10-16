'use strict';
const s=require('../independent-codex/session.cjs'),api=require('./api-cases.cjs').helpers,crypto=require('node:crypto');
const latch=()=>{let release;const promise=new Promise(r=>release=r);return {promise,release};};
async function entered(gate){let timer;try{await Promise.race([gate.promise,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('QA_LATCH_NOT_ENTERED')),10000))]);}finally{clearTimeout(timer);}}
async function hashPause(token,during){
 const {default:bcrypt}=await s.importFile('backend/node_modules/bcryptjs/index.js'),original=bcrypt.hash,gate=latch(),seen=latch();let held=false,pending;
 bcrypt.hash=async function(...args){const value=await original.apply(this,args);if(!held&&args[0]===api.newPassword){held=true;seen.release();await gate.promise;}return value;};
 try{pending=s.reset(token,api.body());pending.catch(()=>{});await entered(seen);await during();gate.release();return await pending;}
 finally{gate.release();bcrypt.hash=original;if(pending)await pending.catch(()=>{});}
}
const replacements={
 'FORGOT-SEND-FAILURE-INTERLEAVED-CLEANUP':async()=>{
  const f=await api.fixture(),gate=latch();gate.entered=latch();s.mailGate=gate;s.mailMode='pause-failure';
  const pending=s.forgot({email:f.email});pending.catch(()=>{});let newer,a,oldToken;
  try{await entered(gate.entered);oldToken=s.emailToken(gate.mail);newer=await api.issue(f);gate.release();a=await pending;}finally{gate.release();await pending.catch(()=>{});s.mailGate=null;s.mailMode=null;}
  const doc=await s.User.findById(f.user._id),expected=crypto.createHash('sha256').update(newer.token).digest('hex');s.assert.equal(doc.resetPasswordToken,expected);
  const old=await s.reset(oldToken,api.body()),fresh=await s.reset(newer.token,api.body());s.assert.equal(a.status,200);s.assert.equal(old.status,400);s.assert.equal(fresh.status,200);
  s.observe({actualForgotRequests:2,failedA:a.status,newerB:newer.response.status,newerTokenPreserved:true,oldReset:old.status,newReset:fresh.status,controllerPath:true});
 },
 'RESET-INTERLEAVED-REISSUE-LOSER':async()=>{
  const f=await api.fixture(),one=await api.issue(f),before=await api.state(f.user._id);let newer;
  const result=await hashPause(one.token,async()=>{newer=await api.issue(f);});
  const after=await api.state(f.user._id),doc=await s.User.findById(f.user._id);
  s.assert.equal(result.status,400);s.assert.equal(result.data.code,'RESET_TOKEN_INVALID');s.assert.equal(after.passwordFingerprint,before.passwordFingerprint);s.assert.equal(after.authVersion,before.authVersion);s.assert.equal(doc.resetPasswordToken,crypto.createHash('sha256').update(newer.token).digest('hex'));
  const retry=await s.reset(newer.token,api.body());s.assert.equal(retry.status,200);s.observe({loadedThenHashedBeforeReissue:true,original:result.status,code:result.data.code,newerPreserved:true,retry:retry.status});
 }
};
exports.install=()=>{const original=s.caseRun;s.caseRun=(id,condition,steps,expected,fn)=>original(id,condition,steps,expected,replacements[id]?async()=>{s.freshWindow();return replacements[id]();}:fn);};
exports.api=async()=>{
 await api.run('RESET-EXPIRY-DURING-HASH','Token expires after lookup but before save; real hash runs, final write rejected400 and DB unchanged',async()=>{
  const f=await api.fixture(),issued=await api.issue(f),before=await api.state(f.user._id),expiry=(await s.User.findById(f.user._id)).resetPasswordExpire.getTime(),original=Date.now;let r;
  try{r=await hashPause(issued.token,async()=>{Date.now=()=>expiry;});}finally{Date.now=original;}
  s.assert.equal(r.status,400);s.assert.equal(r.data.code,'RESET_TOKEN_INVALID');s.assert.deepEqual(await api.state(f.user._id),before);s.observe({status:r.status,code:r.data.code,expiredAfterRead:true,unchanged:true});
 });
 await api.run('RESET-CONCURRENT-IDENTICAL','Same token and same candidate: exactly one200/one400, version advances once, old JWT revoked and new credential works',async()=>{
  const f=await api.fixture(),issued=await api.issue(f),responses=await Promise.all([s.reset(issued.token,api.body()),s.reset(issued.token,api.body())]),doc=await s.User.findById(f.user._id),old=await s.request('GET','/api/auth/me',undefined,f.token),fresh=await s.request('POST','/api/auth/login',{email:f.email,password:api.newPassword});
  s.assert.deepEqual(responses.map(x=>x.status).sort((a,b)=>a-b),[200,400]);s.assert.equal(doc.authVersion,1);s.assert.equal(doc.resetPasswordToken,undefined);s.assert.equal(await doc.matchPassword(api.newPassword),true);s.assert.equal(old.status,401);s.assert.equal(fresh.status,200);s.observe({statuses:responses.map(x=>x.status),version:doc.authVersion,oldJWT:old.status,newLogin:fresh.status});
 });
 await api.run('RESET-BCRYPT-OBSERVATION-CONTROL','Counter observes real bcrypt and stored hash has cost10; no password/hash in raw public response',async()=>{
  const f=await api.fixture(),issued=await api.issue(f),before=s.metrics.hashes,r=await s.reset(issued.token,api.body()),doc=await s.User.findById(f.user._id);
  s.assert.equal(r.status,200);s.assert.equal(s.metrics.hashes-before,1);s.assert.match(doc.password,/^\$2[aby]\$10\$/);s.assert.equal(await doc.matchPassword(api.newPassword),true);s.assert.equal(JSON.stringify(r.data).includes(doc.password),false);s.assert.equal(JSON.stringify(r.data).includes(api.newPassword),false);s.observe({status:r.status,realHashCalls:s.metrics.hashes-before,cost10:true,publicLeak:false});
 });
};
async function contextLogin(p,f){await p.page.evaluate(({user,token})=>{const stack=[window.__qaFiberRoot?.current];while(stack.length){const n=stack.pop();if(!n)continue;const v=n.memoizedProps?.value;if(v&&typeof v.login==='function'&&typeof v.logout==='function'){v.login(user,token);return;}if(n.child)stack.push(n.child);if(n.sibling)stack.push(n.sibling);}throw Error('QA_CONTEXT_UNAVAILABLE');},{user:f.sessionUser,token:f.token});}
exports.browser=async()=>{
 const {ui,fill,success}=require('./browser-cases.cjs').helpers,h=require('../independent-codex/browser-helpers.cjs'),{expect}=s.qr('@playwright/test');
 await ui('UI-FORGOT-SMTP-FAILURE-PUBLIC','forgot','SMTP failure yields generic public success, credentials/session unchanged and reset token removed',async(p,f)=>{
  const before=await api.state(f.user._id);await fill(p,'forgot',f);await p.page.locator('button[type=submit]').click();await success(p,'forgot');
  const after=await api.state(f.user._id);s.assert.equal(p.recoveryLogs[0].backendStatus,200);s.assert.equal(after.resetPresent,false);s.assert.equal(after.passwordFingerprint,before.passwordFingerprint);s.assert.equal(after.authVersion,before.authVersion);s.assert.equal((await s.request('GET','/api/auth/me',undefined,f.token)).status,200);s.observe({status:200,tokenRemoved:true,credentialUnchanged:true,publicSuccessPanel:true});
 },{mode:'email500'});
 for(const [kind,prefix]of [['ASCII','A'.repeat(72)],['VIET','\u1ea5'.repeat(24)],['EMOJI','\u{1f600}'.repeat(18)]])await ui('UI-RESET-BYTES-'+kind,'reset','Reject73 UTF8 bytes locally, retry72 through real reset; DB hash and new credential valid',async(p,f)=>{
  const before=await api.state(f.user._id);s.assert.equal(Buffer.byteLength(prefix),72);await fill(p,'reset',f,prefix+'X');await p.page.locator('button[type=submit]').click();await expect(p.page.getByText('M\u1eadt kh\u1ea9u m\u1edbi kh\u00f4ng \u0111\u01b0\u1ee3c v\u01b0\u1ee3t qu\u00e1 72 byte UTF-8',{exact:true})).toBeVisible();
  s.assert.equal(p.recoveryLogs.length,0);s.assert.deepEqual(await api.state(f.user._id),before);await fill(p,'reset',f,prefix);await p.page.locator('button[type=submit]').click();await success(p,'reset');s.assert.equal(p.recoveryLogs[0].backendStatus,200);s.assert.equal(await(await s.User.findById(f.user._id)).matchPassword(prefix),true);s.assert.equal((await s.request('POST','/api/auth/login',{email:f.email,password:prefix})).status,200);s.observe({kind,rejectedBytes:73,acceptedBytes:72,requests:1,dbAndNewLogin:true});
 });
 await require('./policy.cjs').inplace();
};
