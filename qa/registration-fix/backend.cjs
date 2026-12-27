'use strict';
const s=require('../independent-codex/session.cjs'),net=require('node:net');
module.exports=async()=>{
 await s.selfCheck();
 s.br('dotenv').config=()=>{s.audit.dotenvCalls++;return {parsed:{}};};
 s.assert.ok(s.fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY),'Cached Mongo binary required; download forbidden');
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));s.ports.add(port);
 const dbPath=s.path.join(s.work,'runtime/mongo-'+s.realNow());s.fs.mkdirSync(dbPath,{recursive:true});
 const {MongoMemoryServer}=s.qr('mongodb-memory-server');
 s.mongo=await MongoMemoryServer.create({binary:{systemBinary:process.env.MONGOMS_SYSTEM_BINARY},instance:{ip:'127.0.0.1',port,dbName:'codex_registration_fix_qa',dbPath,args:['--setParameter','enableTestCommands=1']}});
 const uri=s.mongo.getUri('codex_registration_fix_qa');s.assert.equal(new URL(uri).hostname,'127.0.0.1');process.env.MONGODB_URI=uri;
 await s.mongoose.connect(uri);s.assert.equal(s.mongoose.connection.port,port);s.assert.equal(s.mongoose.connection.name,'codex_registration_fix_qa');
 ({default:s.User}=await s.importFile('backend/src/models/User.js'));
 ({default:s.router}=await s.importFile('backend/src/routes/authRoutes.js'));
 const {default:adminRouter}=await s.importFile('backend/src/routes/adminRoutes.js');
 const {errorMiddleware,notFound}=await s.importFile('backend/src/middleware/errorMiddleware.js');
 await s.User.init();s.indexes=await s.User.collection.indexes();
 const express=s.br('express'),app=express();app.set('trust proxy',1);app.disable('x-powered-by');
 s.allowedEndpoints=['POST /api/auth/register','POST /api/auth/login','GET /api/auth/me','GET /api/admin/health'];
 app.use((req,res,next)=>s.allowedEndpoints.includes(req.method+' '+req.path)?next():res.status(404).json({success:false,message:'QA_ENDPOINT_DENIED'}));
 app.use(express.json({limit:'100kb'}));app.use(express.urlencoded({extended:true,limit:'100kb'}));
 app.use('/api/auth',s.router);app.use('/api/admin',adminRouter);app.use(notFound);app.use(errorMiddleware);
 s.server=await new Promise(r=>{const server=app.listen(0,'127.0.0.1',()=>r(server));});
 s.backendPort=s.server.address().port;s.assert.notEqual(s.backendPort,5000);s.ports.add(s.backendPort);
 s.audit.environment={mongoHost:'127.0.0.1',mongoPort:port,dbName:s.mongoose.connection.name,backendHost:'127.0.0.1',backendPort:s.backendPort,downloadDisabled:true,applicationImportedAfterChecks:true,originalAuthRouter:true,originalUserModel:true,productionErrorMiddleware:true,bodyLimit:'100kb',fullAppImported:false,indexes:s.indexes,mongoFailpointEnabledForOneShotInsertFault:true};
 s.request=async(method,route,body,token,raw=false,ip)=>{
  s.assert.ok(s.allowedEndpoints.includes(method+' '+route),'QA endpoint denied');
  const r=await fetch('http://127.0.0.1:'+s.backendPort+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(ip?{'X-Forwarded-For':ip}:{})},body:body===undefined?undefined:raw?body:JSON.stringify(body),redirect:'error'});
  const data=await r.json();s.apiEvidence.push({case:s.current?.id,method,route,status:r.status,body:s.redact(data),retryAfter:r.headers.get('retry-after')});return {status:r.status,data,retryAfter:r.headers.get('retry-after')};
 };
 // Each direct registration comes from its own synthetic address, so only the limiter case meets the limit (15.4).
 let registrations=0;s.register=(body,raw=false,ip='203.0.'+(++registrations>>8)+'.'+(registrations&255))=>s.request('POST','/api/auth/register',body,undefined,raw,ip);
 s.accounts={};
 for(const kind of ['farmer','admin','locked'])s.accounts[kind]=await s.User.create({...s.user(kind==='admin'?'admin':'farmer'),email:kind+'@codex-qa.invalid',password:s.password,isActive:kind!=='locked'});
 await s.User.updateOne({_id:s.accounts.farmer._id},{$set:{resetPasswordState:'pending',resetPasswordToken:'qa-reset-hash',resetPasswordExpire:new Date(),resetOtpHash:'qa-otp-hash',resetOtpExpire:new Date(),resetOtpAttempts:2,resetOtpLastSentAt:new Date()}});
 const loginLayer=s.router.stack.find(l=>l.route?.path==='/login').route.stack.at(-1),loginController=loginLayer.handle;
 loginLayer.handle=(req,res,next)=>{s.controllerCalls++;return loginController(req,res,next);};
 s.metrics={queries:0,creates:0,hashes:0};
 s.mongoose.set('debug',(collection,method)=>{if(collection==='users'&&method==='findOne'){s.metrics.queries++;s.queryCount++;}});
 const {default:modelBcrypt}=await s.importFile('backend/node_modules/bcryptjs/index.js');
 const create=s.User.create,hash=modelBcrypt.hash;
 s.User.create=function(...args){s.metrics.creates++;return create.apply(this,args);};
 modelBcrypt.hash=function(...args){s.metrics.hashes++;return hash.apply(this,args);};
 await require('../notify-mount.cjs')();
};

