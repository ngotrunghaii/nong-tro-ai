'use strict';
// Executable contract, user-approved 2026-10-18:
// pending -> active only after sendMail resolves and a conditional DB write succeeds.
// Missing/pending state is never authorized by either lookup or final password save.
// SMTP/activation/cleanup failures all return the same generic200 as an unknown email.
// This replaces the old double-failure500 assertion: cleanup cannot be the safety barrier.
const crypto = require('node:crypto');
const latch = () => { let release; const promise = new Promise(r => release = r); return {promise, release}; };
async function enter(g) { let timer; try { await Promise.race([g.promise, new Promise((_, r) => timer = setTimeout(() => r(Error('SMTP_ACTIVATION_GATE_TIMEOUT')), 10000))]); } finally { clearTimeout(timer); } }
module.exports = async (s, run, api) => {
  const plans = () => [...s.realSmtp.plans.values()].filter(p => p.case === s.current.id);
  const hash = t => crypto.createHash('sha256').update(t).digest('hex');
  const off = () => s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:'off'});
  await run('PENDING-BEFORE-ACK', 'Stored token is pending/unusable before SMTP ACK; confirmed send activates and concurrent reset consumes exactly once', async () => {
    const f = await api.fixture(), gate = latch(), seen = latch(); let pending;
    try {
      s.nextSmtpPlan = {mode:'capture',gate,seen}; pending = s.forgot({email:f.email}); await enter(seen);
      const t = s.emailToken(plans()[0].wireMail), doc = await s.User.findById(f.user._id), before = await api.state(f.user._id);
      s.assert.equal(doc.resetPasswordState,'pending'); s.assert.equal(doc.resetPasswordToken,hash(t));
      s.assert.equal((await s.reset(t,api.body())).status,400); s.assert.deepEqual(await api.state(f.user._id),before);
      gate.release(); s.assert.equal((await pending).status,200);
      s.assert.equal((await s.User.findById(f.user._id)).resetPasswordState,'active');
      const results = await Promise.all([s.reset(t,api.body()),s.reset(t,api.body())]);
      s.assert.deepEqual(results.map(x=>x.status).sort(),[200,400]);
      const after = await s.User.findById(f.user._id); s.assert.equal(after.authVersion,1); s.assert.equal(after.resetPasswordState,undefined);
      s.assert.equal(await after.matchPassword(api.newPassword),true);
      s.assert.equal((await s.request('GET','/api/auth/me',undefined,f.token)).status,401);
      return {pendingRejected:400,activatedAfterAck:true,concurrentStatuses:results.map(x=>x.status),consumedState:true};
    } finally { gate.release(); if(pending)await pending; }
  });
  for (const [name, mode, updates, failAt, residual] of [
    ['BEFORE-DATA-CLEANUP-DB-FAIL','rcpt-reject',1,'rcpt',true],
    ['LOST-ACK-CLEANUP-DB-FAIL','lost-ack',1,'data',true],
    ['ACTIVATION-DB-FAIL','capture',1,'data',false],
    ['ACTIVATION-AND-CLEANUP-DB-FAIL','capture',2,'data',true],
  ]) await run(name,'Actual SMTP/DB failures return generic200; even a residual pending hash cannot reset; retry succeeds',async()=>{
    const f = await api.fixture(), before = await api.state(f.user._id), unknown = await s.forgot({email:'unknown-activation@codex-qa.invalid'}); let r;
    try { s.nextSmtpPlan={mode,dbFailUpdates:updates,failAt}; r=await s.forgot({email:f.email}); } finally { await off(); }
    const p=plans().at(-1), t=s.emailToken(p.options), after=await api.state(f.user._id);
    s.assert.equal(r.status,200); s.assert.deepEqual(r.data,unknown.data); s.assert.equal(after.resetPresent,residual);
    s.assert.equal(after.resetState,residual?'pending':null); s.assert.equal(after.passwordFingerprint,before.passwordFingerprint); s.assert.equal(after.authVersion,before.authVersion);
    const reset=await s.reset(t,api.body()); s.assert.equal(reset.status,400); s.assert.equal(reset.data.code,'RESET_TOKEN_INVALID');
    s.assert.deepEqual(await api.state(f.user._id),after); s.assert.equal((await s.request('GET','/api/auth/me',undefined,f.token)).status,200);
    const retry=await api.issue(f); s.assert.equal((await s.User.findById(f.user._id)).resetPasswordState,'active'); s.assert.equal((await s.reset(retry.token,api.body())).status,200);
    return {mode,actualDbFailedUpdates:updates,publicMatchesUnknown:true,residualPending:residual,failedTokenReset:400,retryReset:200,deliveryUncertain:!!p.deliveryUncertain};
  });
  await run('WRITE-CONCERN-AFTER-COMMIT','If activation commits but reports write-concern error after confirmed SMTP, cleanup must not delete the active token; public response remains generic',async()=>{
    const f=await api.fixture(),unknown=await s.forgot({email:'unknown-wc@codex-qa.invalid'});let r;
    try{s.nextSmtpPlan={mode:'capture',dbFailUpdates:1,writeConcernError:true};r=await s.forgot({email:f.email});}finally{await off();}
    const p=plans().at(-1),t=s.emailToken(p.wireMail),doc=await s.User.findById(f.user._id),logs=s.realSmtp.rawLogs.filter(x=>x.case===s.current.id);
    s.assert.equal(r.status,200);s.assert.deepEqual(r.data,unknown.data);s.assert.equal(p.info.accepted.length,1);
    s.assert.ok(logs.some(x=>x.text.startsWith('Reset email send/activation failed')),'Actual activation error must reach controller catch');
    s.assert.ok(logs.every(x=>!x.text.includes('QA_DB_ACK_MARKER')));s.assert.equal(doc.resetPasswordState,'active');s.assert.equal(doc.resetPasswordToken,hash(t));
    s.assert.equal((await s.reset(t,api.body())).status,200);
    return {smtpAcknowledged:true,dbWriteCommittedDespiteError:true,cleanupDidNotRemoveActive:true,publicMatchesUnknown:true,noDbMessageLogged:true,reset:200};
  });
  for(const mode of ['capture','data-reject']) await run('B-PENDING-OLD-A-'+mode,'B is pending before A success/failure; A cannot activate/remove B; B becomes usable only after its own ACK',async()=>{
    const f=await api.fixture(),ag=latch(),as=latch(),bg=latch(),bs=latch();let a,b;
    try {
      s.nextSmtpPlan={mode,gate:ag,seen:as};a=s.forgot({email:f.email});await enter(as);
      s.nextSmtpPlan={mode:'capture',gate:bg,seen:bs};b=s.forgot({email:f.email});await enter(bs);
      const [ap,bp]=plans(),at=s.emailToken(ap.wireMail),bt=s.emailToken(bp.wireMail);
      ag.release();s.assert.equal((await a).status,200);const before=await api.state(f.user._id),doc=await s.User.findById(f.user._id);
      s.assert.equal(doc.resetPasswordState,'pending');s.assert.equal(doc.resetPasswordToken,hash(bt));
      s.assert.equal((await s.reset(bt,api.body())).status,400);s.assert.deepEqual(await api.state(f.user._id),before);
      bg.release();s.assert.equal((await b).status,200);s.assert.equal((await s.reset(at,api.body())).status,400);s.assert.equal((await s.reset(bt,api.body())).status,200);
      return {bPendingBeforeA:true,aMode:mode,bNotActivatedByA:true,bOnlyUsableAfterOwnAck:true};
    } finally {ag.release();bg.release();await Promise.allSettled([a,b].filter(Boolean));}
  });
  await run('B-ACTIVE-OLD-A-SUCCESS','A acknowledgement after B activation cannot delete/reactivate B or make A usable',async()=>{
    const f=await api.fixture(),gate=latch(),seen=latch();let a;
    try{s.nextSmtpPlan={mode:'capture',gate,seen};a=s.forgot({email:f.email});await enter(seen);const at=s.emailToken(plans()[0].wireMail),b=await api.issue(f),before=await api.state(f.user._id);gate.release();s.assert.equal((await a).status,200);s.assert.deepEqual(await api.state(f.user._id),before);s.assert.equal((await s.reset(at,api.body())).status,400);s.assert.equal((await s.reset(b.token,api.body())).status,200);return {bActivePreserved:true,oldAInvalid:true};}finally{gate.release();if(a)await a;}
  });
  for(const change of ['locked','expired']) await run('ACK-AFTER-'+change.toUpperCase(),'ACK cannot activate token when account was locked or token expired while SMTP was pending',async()=>{
    const f=await api.fixture(),gate=latch(),seen=latch();let p;
    try{s.nextSmtpPlan={mode:'capture',gate,seen};p=s.forgot({email:f.email});await enter(seen);const t=s.emailToken(plans()[0].wireMail);await s.User.updateOne({_id:f.user._id},{$set:change==='locked'?{isActive:false}:{resetPasswordExpire:new Date(Date.now()-1)}});gate.release();s.assert.equal((await p).status,200);const doc=await s.User.findById(f.user._id);s.assert.equal(doc.resetPasswordState,'pending');s.assert.equal(doc.isActive,change!=='locked');s.assert.equal((await s.reset(t,api.body())).status,400);return {guard:change,state:'pending',reset:400};}finally{gate.release();if(p)await p;}
  });
  await run('LEGACY-STATE-FAIL-CLOSED','A legacy hash without activation state is invalid and state is never exposed in public user JSON',async()=>{
    const f=await api.fixture(),issued=await api.issue(f);await s.User.updateOne({_id:f.user._id},{$unset:{resetPasswordState:1}});const before=await api.state(f.user._id);s.assert.equal((await s.reset(issued.token,api.body())).status,400);s.assert.deepEqual(await api.state(f.user._id),before);
    const again=await api.issue(f),me=await s.request('GET','/api/auth/me',undefined,f.token);s.assert.equal(me.status,200);s.assert.ok(!JSON.stringify(me.data).includes('resetPasswordState'));s.assert.equal((await s.reset(again.token,api.body())).status,200);return {legacyRejected:400,reissueWorks:true,stateNotPublic:true};
  });
  await run('STATE-CHANGED-DURING-HASH','Final atomic password save rechecks active state after bcrypt, not only initial lookup',async()=>{
    const f=await api.fixture(),issued=await api.issue(f),{default:bcrypt}=await s.importFile('backend/node_modules/bcryptjs/index.js'),original=bcrypt.hash,gate=latch(),seen=latch();let p;
    bcrypt.hash=async function(...args){const value=await original.apply(this,args);if(args[0]===api.newPassword){seen.release();await gate.promise;}return value;};
    try{p=s.reset(issued.token,api.body());await enter(seen);await s.User.updateOne({_id:f.user._id},{$set:{resetPasswordState:'pending'}});const before=await api.state(f.user._id);gate.release();s.assert.equal((await p).status,400);s.assert.deepEqual(await api.state(f.user._id),before);return {realBcrypt:true,atomicStateGuard:true,passwordUnchanged:true};}finally{gate.release();bcrypt.hash=original;if(p)await p;}
  });
  await run('LOG-ALLOWLIST','Only fixed error codes and numeric SMTP reply classes 2..5 survive; arbitrary message/code/response never logged',async()=>{
    const {safeResetEmailError}=await s.importFile('backend/src/utils/resetEmailLog.js');
    for(const code of ['ESOCKET','ETIMEDOUT','EAUTH','EENVELOPE','EMESSAGE'])s.assert.deepEqual(safeResetEmailError({code,responseCode:550,message:'secret',response:'secret'}),{code,smtpStatus:550});
    for(const responseCode of ['550',199,600,NaN,Infinity,550.5,null,{},[]])s.assert.deepEqual(safeResetEmailError({code:'smtp-round2-secret',responseCode,message:'secret',response:'secret'}),{code:'UNKNOWN'});
    return {allowlist:true,noStringCoercion:true,noMessageOrResponse:true};
  });
};
