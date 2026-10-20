'use strict';
const s=require('../independent-codex/session.cjs');module.exports=async()=>{
 await require('../profile-fix/backend.cjs')();const app=s.server.listeners('request')[0],tail=app.router.stack.splice(-2),old=s.allowed;
 s.allowed=(m,u)=>old(m,u.split('?')[0])||/^\/api\/admin\/(?:dashboard|health|users(?:\/[^/]+(?:\/status)?)?|cultivation-areas(?:\/[^/]+)?|activities(?:\/[^/]+)?)$/.test(u.split('?')[0]);
 const{default:router}=await s.importFile('backend/src/routes/adminRoutes.js');app.use('/api/admin',router);app.router.stack.push(...tail);
 for(const [key,file]of Object.entries({Area:'CultivationArea',Expense:'Expense',Harvest:'Harvest',Log:'FarmingLog',Diagnosis:'AiDiagnosis',Activity:'ActivityLog'}))({default:s[key]}=await s.importFile('backend/src/models/'+file+'.js'));
 s.adminFixture=async(role='admin',attrs={})=>{const user=await s.createTestUser({role,...attrs});return {user,token:s.createToken(user)};};
 s.ar=async(m,u,b,f)=>{s.assert.ok(s.allowed(m,u));const r=await fetch('http://127.0.0.1:'+s.backendPort+u,{method:m,headers:{'Content-Type':'application/json',...(f?{Authorization:'Bearer '+f.token}:{})},body:b===undefined?undefined:JSON.stringify(b),redirect:'error'});const data=await r.json();s.apiEvidence.push({case:s.current?.id,method:m,route:u,status:r.status,body:s.redact(data)});return {status:r.status,data};};
 s.seedArea=(f,a={})=>s.Area.create({user:f.user._id,name:'QA Area',location:'Synthetic QA location',cropType:'rice',areaSize:1,areaUnit:'ha',currentStage:'growing',...a});
 s.seedActivity=(f,a={})=>s.Activity.create({actor:f.user._id,actorName:f.user.fullName,actorEmail:f.user.email,action:'USER_LOCKED',targetType:'USER',targetId:f.user._id,targetName:'QA target',description:'Synthetic QA event',...a});
 s.dbFault=async(command='aggregate')=>s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:[command],errorCode:2}});
 s.audit.environment.admin={realAdminRouter:true,realProtectAndAuthorize:true,realMongoModels:true,externalProviders:'blocked/mocked',feedbackExcluded:true};
};
