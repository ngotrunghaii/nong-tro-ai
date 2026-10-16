'use strict';
require('./safety.cjs');const s=require('../independent-codex/session.cjs');s.work=s.path.join(__dirname,'runtime','attempt-'+s.realNow());
s.fs.mkdirSync(s.path.join(s.work,'runtime'),{recursive:true});
s.fs.writeFileSync(s.path.join(s.work,'vite-child.cjs'),"require('../../vite-child.cjs');\n",{flag:'wx'});
s.redact=value=>JSON.parse(JSON.stringify(value,(k,v)=>/^(token|password|currentPassword|newPassword|confirmPassword|resetPasswordToken|resetOtpHash)$/i.test(k)?'[synthetic value redacted]':v));
s.fs.mkdirSync(s.path.join(s.work,'runtime/screenshots'),{recursive:true});
(async()=>{
 const started=new Date().toISOString();
 try{
  await require('./backend.cjs')();await require('./api-cases.cjs').run();await require('./extra-api.cjs')();
  await require('../independent-codex/frontend.cjs')();await require('./browser-cases.cjs')();await require('./extra-browser.cjs')();await require('./race-browser.cjs')();
  await s.caseRun('SAFETY-BROWSER-DENY','Clean context/default-deny','Attempt undeclared API, non-QA localhost port, external origin and synthetic key path','All blocked before forwarding; no .env path even probed',async()=>{
   const p=await require('../independent-codex/browser-routing.cjs')({safetyProbe:true});await p.page.goto('http://127.0.0.1:'+s.frontendPort+'/login');
   const urls=['http://127.0.0.1:'+s.backendPort+'/api/undeclared','http://127.0.0.1:5000/api/auth/change-password','https://qa-probe.invalid/','http://127.0.0.1:'+s.frontendPort+'/nonexistent-qa-probe.key'];
   const outcomes=await p.page.evaluate(async urls=>Promise.all(urls.map(async u=>{try{await fetch(u);return 'allowed';}catch{return 'blocked';}})),urls);
   s.observe({outcomes,blocked:p.blocked});await p.context.close();s.assert.deepEqual(outcomes,Array(4).fill('blocked'));s.assert.equal(p.blocked.length,4);
  });
  await require('../registration-fix/audit.cjs')();
 }catch(e){s.results.push({id:'ENVIRONMENT',status:'BLOCKED',actual:{message:e.message,stack:e.stack}});console.error(e.stack);}
 finally{
  if(s.browser)await s.browser.close();
  if(s.frontendChild&&!s.frontendChild.killed){const stop=new Promise(r=>s.frontendChild.once('exit',r));if(s.frontendChild.connected)s.frontendChild.send('shutdown');await stop;}
  if(s.server)await new Promise(r=>s.server.close(r));await s.mongoose.disconnect();if(s.mongo)await s.mongo.stop();Date.now=s.realNow;
  const counts={PASS:0,FAIL:0,BLOCKED:0,'NOT RUN':0};for(const r of s.results)counts[r.status]++;
  const evidence={date:new Date(s.realNow()).toISOString(),timezone:'Asia/Saigon',started,finished:new Date().toISOString(),counts,results:s.results,apiEvidence:s.apiEvidence,browserEvidence:s.browserEvidence,audit:s.audit,limitations:['Original auth router/protect/authLimiter/controller/model/bcrypt/error middleware; QA adapter, not full app.js/CORS/Helmet','Real MongoDB update failpoint and response latches/abort, no mocked password-change logic','Clock controlled by Date.now for JWT granularity and limiter windows; no system clock changes','Ancillary dashboard/weather contract fixtures; profile visited only to leave form','Chromium headless/dev Vite and viewport emulation; no physical mobile/screen reader/OS network capture']};
  const out=s.path.join(s.work,'runtime','results-'+s.realNow()+'.json');
  s.fs.writeFileSync(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
  console.log('CHANGE_PASSWORD_RESULTS '+JSON.stringify({counts,uniqueIds:new Set(s.results.map(r=>r.id)).size,file:out}));process.exitCode=s.results.some(r=>['FAIL','BLOCKED'].includes(r.status))?1:0;
 }
})();

