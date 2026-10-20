'use strict';
const s=require('../independent-codex/session.cjs');module.exports=async()=>{
 await require('../profile-fix/backend.cjs')();
 const app=s.server.listeners('request')[0],tail=app.router.stack.splice(-2),old=s.allowed;
 s.allowed=(method,url)=>{const p=url.split('?')[0];return old(method,p)||['POST /api/feedback','GET /api/feedback/my-feedback','GET /api/admin/feedback'].includes(method+' '+p)||/^\/api\/admin\/feedback\/[^/]+$/.test(p)&&['GET','PATCH'].includes(method)||/^\/api\/feedback\/[^/]+$/.test(p)&&['GET','PATCH','DELETE'].includes(method);};
 const{default:feedback}=await s.importFile('backend/src/routes/feedbackRoutes.js'),{default:admin}=await s.importFile('backend/src/routes/adminRoutes.js');app.use('/api/feedback',feedback);app.use('/api/admin',admin);app.router.stack.push(...tail);
 ({default:s.Feedback}=await s.importFile('backend/src/models/Feedback.js'));
 s.fbFixture=async(role='farmer')=>{const user=await s.createTestUser({role}),token=s.createToken(user);return {user,token};};
 let ip=0;s.fbIp=()=>{const n=++ip;return '10.87.'+Math.floor(n/250)+'.'+(n%250+1);};
 s.fbBody={category:'TECHNICAL',subject:'QA feedback',message:'Synthetic QA message only'};
 s.fbRequest=async(method,url,body,f,options={})=>{
  s.assert.ok(s.allowed(method,url));const r=await fetch('http://127.0.0.1:'+s.backendPort+url,{method,headers:{'Content-Type':'application/json','X-Forwarded-For':options.ip||s.fbIp(),...(f?{Authorization:'Bearer '+f.token}:{})},body:body===undefined?undefined:options.raw?body:JSON.stringify(body),redirect:'error'});const data=await r.json();s.apiEvidence.push({case:s.current?.id,method,route:url,status:r.status,body:s.redact(data)});return {status:r.status,data};
 };
 s.fbSeed=(f,attrs={})=>s.Feedback.create({user:f.user._id,contactEmail:f.user.email,...s.fbBody,...attrs});
 s.audit.environment.feedback={realRouters:true,realControllers:true,realModel:true,providerCalls:0,limiter:'real IP 5/30min'};
};
