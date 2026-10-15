'use strict';
// Reuse historical positive controls in the same fresh run, without rewriting evidence.
const s=require('../independent-codex/session.cjs');
exports.hashControl=async()=>{
  await s.caseRun('HASH-OBSERVATION-CONTROL','Same bcrypt ESM default export used by User.js','Register valid account through original route/save hook','Observer counts one real bcrypt.hash; distinguishes ESM from CommonJS',async()=>{
   const metrics={...s.metrics},r=await s.register({fullName:'QA positive control',email:'hash-control@codex-qa.invalid',password:s.password});
   const delta=Object.fromEntries(Object.keys(metrics).map(k=>[k,s.metrics[k]-metrics[k]]));s.observe({status:r.status,delta,observer:'backend/node_modules/bcryptjs/index.js default export'});s.assert.equal(r.status,201);s.assert.deepEqual(delta,{queries:1,creates:1,hashes:1});
  });
};
exports.browserDeny=async()=>{
  await s.caseRun('SAFETY-BROWSER-DENY','Clean context, default-deny routes','Try undeclared API, disallowed local port, external origin, nonexistent sensitive-name target','All denied before forwarding; no .env path even probed',async()=>{
   const p=await require('../independent-codex/browser-routing.cjs')({safetyProbe:true});await p.page.goto('http://127.0.0.1:'+s.frontendPort+'/login');
   const urls=['http://127.0.0.1:'+s.backendPort+'/api/undeclared','http://127.0.0.1:5000/api/auth/register','https://qa-probe.invalid/','http://127.0.0.1:'+s.frontendPort+'/nonexistent-qa-probe.key'];
   const outcomes=await p.page.evaluate(async urls=>Promise.all(urls.map(async u=>{try{await fetch(u);return 'allowed';}catch{return 'blocked';}})),urls);
   s.observe({outcomes,blocked:p.blocked});await p.context.close();s.assert.deepEqual(outcomes,Array(4).fill('blocked'));s.assert.equal(p.blocked.length,4);
  });
};
