'use strict';
require('./safety.cjs'); // Guard before session/dependencies/application.
const s=require('../independent-codex/session.cjs');s.work=s.path.join(__dirname,'runtime','attempt-'+s.realNow());
s.fs.mkdirSync(s.path.join(s.work,'runtime'),{recursive:true});
s.fs.writeFileSync(s.path.join(s.work,'vite-child.cjs'),"require('../../vite-child.cjs');\n",{flag:'wx'});
const h=require('../independent-codex/browser-helpers.cjs');
h.seed=async(p,token,user)=>{
 await h.goto(p,'/login');await s.qr('@playwright/test').expect.poll(async()=>(await h.snapshot(p)).context?.isLoading).toBe(false);
 await p.page.evaluate(({token,user})=>{localStorage.setItem('nong_tro_ai_token',token);localStorage.setItem('nong_tro_ai_user',typeof user==='string'?user:JSON.stringify(user));},{token,user});
};
const finish=h.finish;h.finish=async p=>{
 const body=await p.page.locator('body').innerText(),renderErrors=p.consoleErrors.filter(e=>/TypeError|ReferenceError|Cannot read|error occurred|ErrorBoundary/.test(e));
 await finish(p);s.assert.ok(!body.includes('Đã xảy ra sự cố hiển thị'));s.assert.deepEqual(p.pageerrors,[]);s.assert.deepEqual(renderErrors,[]);
};
// Unsupported features are NOT RUN even when absence observations execute successfully.
// Contract: docs/qa/codex/registration-fix/KET_QUA_SUA_DANG_KY.md:104.
// Observation failures remain FAIL/BLOCKED; never turn an environmental or assertion failure into NOT RUN.
const featureAbsent=new Set(['API-CONFIRM-UNSUPPORTED','API-RATE-OBSERVE']);
const originalCaseRun=s.caseRun;
s.caseRun=async(id,...args)=>{
 await originalCaseRun(id,...args);
 const entry=s.results.at(-1);
 if(featureAbsent.has(id)&&entry?.id===id&&entry.status==='PASS'){
  entry.observation={status:'PASS',actual:entry.actual};entry.status='NOT RUN';
  entry.statusReason='Feature not implemented; HTTP absence observation executed successfully, not feature acceptance.';
 }
};
(async()=>{
 const started=new Date().toISOString(),stages=[];
 try{
  await require('./backend.cjs')();stages.push('isolated-backend-ready');
  await require('./supplemental.cjs').hashControl();
  await require('./api-cases.cjs')();await require('./extra-api.cjs')();stages.push('registration-api-complete');
  await require('../independent-codex/frontend.cjs')();
  await require('./browser.cjs')();await require('./extra-browser.cjs')();stages.push('registration-ui-complete');
  await require('../app04/policy.cjs')();
  await require('../login-fix/validation.cjs')();await require('../login-fix/api-cases.cjs')();
  await require('../login-fix/sessions.cjs')();await require('../independent-codex/rate-cases.cjs')();stages.push('login-regression-complete');
  await require('./supplemental.cjs').browserDeny();
  await require('./audit.cjs')();
 }catch(e){s.results.push({id:'ENVIRONMENT',status:'BLOCKED',actual:{message:e.message,stack:e.stack}});console.error(e.stack);}
 finally{
  if(s.browser)await s.browser.close();
  if(s.frontendChild&&!s.frontendChild.killed){const stop=new Promise(r=>s.frontendChild.once('exit',r));if(s.frontendChild.connected)s.frontendChild.send('shutdown');await stop;}
  if(s.server)await new Promise(r=>s.server.close(r));await s.mongoose.disconnect();if(s.mongo)await s.mongo.stop();Date.now=s.realNow;
  const counts={PASS:0,FAIL:0,BLOCKED:0,'NOT RUN':0};for(const r of s.results)counts[r.status]++;
  const result={date:new Date(s.realNow()).toISOString(),timezone:'Asia/Saigon',started,finished:new Date().toISOString(),stages,counts,policyChanges:{registrationMinimum:'6 JavaScript length, unchanged',registrationMaximum:'72 UTF-8 bytes; >72 rejected400 before query/create/bcrypt',changedExpected:['API-PASSWORD-73: old201 -> new400','API-PASSWORD-100: old201 -> new400','API-PASSWORD-SUFFIX: old accepted collision -> new400/no account'],legacy:'Login, matchPassword, shared save hook, change/reset password remain unchanged'},results:s.results,apiEvidence:s.apiEvidence,browserEvidence:s.browserEvidence,audit:s.audit,limitations:['Original router/model/controller + QA adapter; not full app.js/CORS/Helmet/deployment','Chromium headless/development Vite; simulated desktop/mobile only','Registration HTTP/DB faults real; declared ancillary dashboard/weather fixtures; login /me fault cases use explicit transport/contract fixtures','Rate expiry uses virtual Date.now offset, no wall-clock15minute wait','JS/browser network guard is not an OS firewall/packet capture guarantee']};
  const out=s.path.join(s.work,'runtime','results-'+s.realNow()+'.json');
  s.fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log('REGISTRATION_RESULTS '+JSON.stringify({counts,uniqueIds:new Set(s.results.map(r=>r.id)).size,file:out}));
  process.exitCode=s.results.some(r=>r.status==='FAIL'||r.status==='BLOCKED')?1:0;
 }
})();

