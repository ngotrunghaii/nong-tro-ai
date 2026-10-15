'use strict';
const s=require('../independent-codex/session.cjs');
module.exports=async()=>{
 const {errorMiddleware,notFound}=await s.importFile('backend/src/middleware/errorMiddleware.js');const app=s.br('express')();
 app.use(s.br('express').json({limit:'1kb'}));app.post('/json',(req,res)=>res.json({success:true}));
 app.get('/param/:value',(req,res)=>res.json({success:true}));
 app.get('/status-property',(req,res,next)=>next(Object.assign(new Error('Thông báo nghiệp vụ QA.'),{status:429})));
 app.get('/priority',(req,res,next)=>{res.status(409);next(Object.assign(new Error('Thông báo nghiệp vụ QA.'),{statusCode:422,status:401}));});
 app.get('/invalid-status',(req,res,next)=>next(Object.assign(new Error('QA internal details'),{statusCode:200,status:999})));
 app.get('/mongo-unavailable',(req,res,next)=>next(Object.assign(new Error('QA internal Mongo details'),{name:'MongoServerError',status:503})));
 app.get('/headers-sent',(req,res,next)=>{res.write('partial:');next(new Error('QA internal after headers'));});
 app.use(notFound);app.use(errorMiddleware);let forwarded=0;app.use((err,req,res,next)=>{if(res.headersSent){forwarded++;res.end('finished');}else next(err);});
 const server=await new Promise(r=>{const v=app.listen(0,'127.0.0.1',()=>r(v));});const port=server.address().port;s.ports.add(port);
 try{
  const cases=[
   ['MALFORMED-JSON','/json',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"bad":'},400,'Dữ liệu yêu cầu không hợp lệ.'],
   ['UNSUPPORTED-CHARSET','/json',{method:'POST',headers:{'Content-Type':'application/json; charset=bad-qa'},body:'{}'},415,'Dữ liệu yêu cầu không hợp lệ.'],
   ['MALFORMED-URI','/param/%E0%A4%A',{},400,'Dữ liệu yêu cầu không hợp lệ.'],
   ['STATUS-PROPERTY','/status-property',{},429,'Thông báo nghiệp vụ QA.'],
   ['STATUS-PRIORITY','/priority',{},422,'Thông báo nghiệp vụ QA.'],
   ['INVALID-STATUS','/invalid-status',{},500,'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'],
   ['MONGO-TECHNICAL-503','/mongo-unavailable',{},503,'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.']];
  for(const[id,url,options,status,message]of cases)await s.caseRun('ERROR-EDGE-'+id,'Real Express parser/router and shared middleware',url,'HTTP '+status+' with safe public message, no internal detail',async()=>{const r=await fetch('http://127.0.0.1:'+port+url,options),body=await r.json();s.observe({status:r.status,body});s.assert.equal(r.status,status);s.assert.equal(body.message,message);s.assert.equal(body.errors,null);return s.current.actual;});
  await s.caseRun('ERROR-EDGE-HEADERS-SENT','Response has started','Write partial body then call real errorMiddleware','Forward to next handler without second JSON write',async()=>{const r=await fetch('http://127.0.0.1:'+port+'/headers-sent'),body=await r.text();s.assert.equal(r.status,200);s.assert.equal(body,'partial:finished');s.assert.equal(forwarded,1);return{status:r.status,body,forwarded};});
 }finally{await new Promise(r=>server.close(r));}
};
