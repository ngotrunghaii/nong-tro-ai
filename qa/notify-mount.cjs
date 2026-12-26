'use strict';
// QA environment only: serves the real notification router and allows its three exact endpoints.
const s=require('./independent-codex/session.cjs'),list=['GET /api/notifications','POST /api/notifications/read','POST /api/notifications/read-all'];
module.exports=async()=>{
 const app=s.server.listeners('request')[0],express=s.br('express'),{default:router}=await s.importFile('backend/src/routes/notificationRoutes.js');
 const n=app.router.stack.length;app.use('/api/notifications',express.json(),router);const added=app.router.stack.splice(n);app.router.stack.unshift(...added);
 const old=s.allowed;if(old)s.allowed=(m,u)=>old(m,u)||list.includes(m+' '+u);
};
module.exports.list=list;
