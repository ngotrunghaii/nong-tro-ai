'use strict';
const s=require('./session.cjs');
module.exports=async function rateCases(){
 await s.caseRun('RATE-COUNT','same loopback IP, unchanged 10/15min config',
  '11 real login requests; compare original controller invocation counter',
  '10 requests reach controller; 11th 429 and no additional invocation',async()=>{
   s.freshWindow();const before=s.controllerCalls,statuses=[];
   for(let i=0;i<11;i++)statuses.push((await s.request('POST','/api/auth/login',{email:'missing@codex-qa.invalid',password:s.password})).status);
   const actual={statuses,controllerCallDelta:s.controllerCalls-before};
   s.observe(actual);s.assert.deepEqual(statuses,[401,401,401,401,401,401,401,401,401,401,429]);
   s.assert.equal(actual.controllerCallDelta,10);return actual;
  });
 await s.caseRun('RATE-INDEPENDENCE','login quota exhausted',
  'GET /me with valid JWT without resetting quota','/me 200',async()=>{
   const r=await s.request('GET','/api/auth/me',undefined,s.farmerToken);
   s.observe({status:r.status});s.assert.equal(r.status,200);return s.current.actual;
  });
 await s.caseRun('RATE-NATURAL-EXPIRY','same actual limiter/store; no resetKey',
  'Advance Date.now by5 then16 minutes; keep windowMs config unchanged',
  '5min still429;16min allowed; controller increments once',async()=>{
   const before=s.controllerCalls;s.offset+=5*60*1000;
   const r5=await s.request('POST','/api/auth/login',{email:'missing@codex-qa.invalid',password:s.password});
   s.offset+=11*60*1000;
   const r16=await s.request('POST','/api/auth/login',{email:'missing@codex-qa.invalid',password:s.password});
   const actual={at5:r5.status,at16:r16.status,controllerCallDelta:s.controllerCalls-before,
    windowMs:900000,clock:'Date.now virtual offset',resetKeyUsed:false,wallClockWait15Minutes:false};
   s.observe(actual);s.assert.equal(r5.status,429);s.assert.equal(r16.status,401);s.assert.equal(actual.controllerCallDelta,1);return actual;
  });
};

