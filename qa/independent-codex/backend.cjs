'use strict';
const s=require('./session.cjs'),net=require('node:net');
module.exports=async function startBackend(){
 await s.selfCheck();
 const dotenv=s.br('dotenv');
 dotenv.config=()=>{s.audit.dotenvCalls++;return {parsed:{}};};
 const {MongoMemoryServer}=s.qr('mongodb-memory-server');
 if(!s.fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY))throw Error('QA cached MongoDB binary missing; downloads forbidden');
 const probe=net.createServer();
 await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve));
 const mongoPort=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 s.ports.add(mongoPort);
 const dbPath=s.path.join(s.work,'runtime/mongo-'+s.realNow());s.fs.mkdirSync(dbPath,{recursive:true});
 s.mongo=await MongoMemoryServer.create({
  binary:{systemBinary:process.env.MONGOMS_SYSTEM_BINARY},
  instance:{ip:'127.0.0.1',port:mongoPort,dbName:'codex_login_qa',dbPath,launchTimeout:30000,args:['--setParameter','enableTestCommands=1']}});
 const uri=s.mongo.getUri('codex_login_qa'),u=new URL(uri);
 s.assert.equal(u.hostname,'127.0.0.1');s.assert.equal(Number(u.port),mongoPort);
 process.env.MONGODB_URI=uri;
 await s.mongoose.connect(uri,{monitorCommands:true});
 s.mongoose.set('debug',(collection,method)=>{if(collection==='users'&&method==='findOne')s.queryCount++;});
 s.assert.equal(s.mongoose.connection.host,'127.0.0.1');
 s.assert.equal(s.mongoose.connection.port,mongoPort);
 // Application imports begin only after guards self-check and QA DB identity check.
 ({default:s.User}=await s.importFile('backend/src/models/User.js'));
 ({default:s.router}=await s.importFile('backend/src/routes/authRoutes.js'));
 const {default:adminRouter}=await s.importFile('backend/src/routes/adminRoutes.js');
 const {errorMiddleware,notFound}=await s.importFile('backend/src/middleware/errorMiddleware.js');
 const layer=s.router.stack.find(l=>l.route?.path==='/login').route.stack.at(-1);
 const originalController=layer.handle;
 // Observation wrapper only: original controller and dependencies run unchanged.
 layer.handle=function(req,res,next){s.controllerCalls++;return originalController(req,res,next);};
 const express=s.br('express'),app=express();app.set('trust proxy',1);app.disable('x-powered-by');
 app.use((req,res,next)=>{
  if(!['POST /api/auth/login','GET /api/auth/me','GET /api/admin/health'].includes(req.method+' '+req.path))
   return res.status(404).json({success:false,message:'QA_ENDPOINT_DENIED'});
  next();
 });
 app.use(express.json({limit:'100kb'}));
 app.use('/api/auth',s.router);app.use('/api/admin',adminRouter);
 app.use(notFound);app.use(errorMiddleware);
 s.server=await new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
 s.backendPort=s.server.address().port;s.assert.notEqual(s.backendPort,5000);s.ports.add(s.backendPort);
 s.accounts={};
 for(const kind of ['farmer','admin','locked']){
  s.accounts[kind]=await s.User.create({...s.user(kind==='admin'?'admin':'farmer'),email:kind+'@codex-qa.invalid',password:s.password,isActive:kind!=='locked'});
 }
 await s.User.updateOne({_id:s.accounts.farmer._id},{$set:{
  resetPasswordState:'pending',resetPasswordToken:'qa-reset-hash',resetPasswordExpire:new Date(),resetOtpHash:'qa-otp-hash',
  resetOtpExpire:new Date(),resetOtpAttempts:2,resetOtpLastSentAt:new Date()}});
 s.audit.environment={mongoHost:u.hostname,mongoPort,dbName:s.mongoose.connection.name,
  backendHost:'127.0.0.1',backendPort:s.backendPort,downloadDisabled:true,applicationImportedAfterChecks:true,
  originalAuthRouter:true,originalAdminRouter:true,productionErrorMiddleware:true,fullAppImported:false,
  controllerObservationWrapper:true};
 await require('../notify-mount.cjs')();
};


