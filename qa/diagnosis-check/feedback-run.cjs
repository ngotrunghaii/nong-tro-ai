'use strict';
require('./safety.cjs');require('./dependency-preload.cjs');
const s=require('../independent-codex/session.cjs'),crypto=require('node:crypto');
const paths=['backend/src/controllers/feedbackController.js','backend/src/controllers/adminController.js','backend/src/models/Feedback.js','backend/src/routes/feedbackRoutes.js','backend/src/routes/adminRoutes.js','frontend/src/pages/HelpPage.jsx','frontend/src/pages/admin/AdminFeedback.jsx','frontend/src/services/feedbackService.js','frontend/src/services/adminService.js','qa/diagnosis-check/feedback-run.cjs','qa/diagnosis-check/feedback-backend.cjs','qa/diagnosis-check/feedback-api.cjs','qa/diagnosis-check/feedback-browser.cjs','qa/diagnosis-check/feedback-vite.cjs'];
const optional=['backend/src/utils/feedbackValidation.js','frontend/src/components/admin/FeedbackDetail.jsx'];
for(const p of optional)if(s.fs.existsSync(s.path.join(s.root,p)))paths.push(p);
const digest=()=>Object.fromEntries(paths.map(p=>[p,crypto.createHash('sha256').update(s.fs.readFileSync(s.path.join(s.root,p))).digest('hex')]));
const sourceAtStart=digest(),base=s.caseRun;s.caseRun=(id,...args)=>{const filter=process.argv.find(x=>x.startsWith('--ids='));if(filter&&!filter.slice(6).split(',').some(x=>id.startsWith(x)))return;return base(id,...args);};
s.work=s.path.join(__dirname,'runtime','feedback-'+s.realNow());s.fs.mkdirSync(s.path.join(s.work,'runtime/screenshots'),{recursive:true});s.fs.writeFileSync(s.path.join(s.work,'vite-child.cjs'),"require('../../feedback-vite.cjs');\n");
(async()=>{try{await require('./feedback-backend.cjs')();await require('./feedback-api.cjs')();await require('../independent-codex/frontend.cjs')();await require('./feedback-browser.cjs')();}catch(e){s.results.push({id:'FEEDBACK-ENVIRONMENT',status:'BLOCKED',assertion:e.stack});}finally{
 if(s.browser)await s.browser.close();if(s.frontendChild&&!s.frontendChild.killed){const p=new Promise(r=>s.frontendChild.once('exit',r));s.frontendChild.send('shutdown');await p;}if(s.server)await new Promise(r=>s.server.close(r));await s.mongoose.disconnect();if(s.mongo)await s.mongo.stop();
 const sourceAtEnd=digest();if(JSON.stringify(sourceAtStart)!==JSON.stringify(sourceAtEnd))s.results.push({id:'FEEDBACK-SOURCE-INTEGRITY',status:'FAIL',assertion:'Source changed while running'});
 const counts={};for(const r of s.results)counts[r.status]=(counts[r.status]||0)+1;
 const out=s.path.join(s.work,'runtime/results.json');s.fs.writeFileSync(out,JSON.stringify(s.redact({base:'f826803',counts,uniqueIds:new Set(s.results.map(x=>x.id)).size,results:s.results,apiEvidence:s.apiEvidence,browserEvidence:s.browserEvidence,sourceAtStart,sourceAtEnd,audit:s.audit}),null,2));
 console.log('FEEDBACK_RESULTS '+JSON.stringify({counts,uniqueIds:new Set(s.results.map(x=>x.id)).size,out}));process.exitCode=counts.FAIL||counts.BLOCKED?1:0;
}})();
