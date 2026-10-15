'use strict';
const s=require('./session.cjs'),net=require('node:net'),cp=require('node:child_process');
module.exports=async function startFrontend(){
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));
 s.frontendPort=probe.address().port;await new Promise(r=>probe.close(r));
 s.cacheDir=s.path.join(s.work,'runtime/vite-cache-'+s.realNow());
 s.frontendChild=cp.fork(s.path.join(s.work,'vite-child.cjs'),[String(s.frontendPort),String(s.backendPort),s.cacheDir],{stdio:['ignore','inherit','inherit','ipc']});
 s.frontendChild.on('message',message=>{if(message.audit)s.audit.frontendProcess=message.audit;});
 const ready=await new Promise((resolve,reject)=>{
  s.frontendChild.on('message',m=>m.ready?resolve(m):m.error?reject(Error(m.error)):undefined);
  s.frontendChild.once('error',reject);
  s.frontendChild.once('exit',code=>{if(code!==0)reject(Error('QA Vite child exited '+code));});
 });
 s.assert.equal(ready.isProduction,false);s.assert.equal(process.env.NODE_ENV,'production');
 s.ports.add(s.frontendPort);
 const {chromium}=s.qr('playwright');
 s.browser=await chromium.launch({headless:true,args:[
  '--disable-background-networking','--disable-component-update','--disable-sync',
  '--disable-domain-reliability','--no-pings',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']});
 s.audit.environment.frontend={host:'127.0.0.1',port:s.frontendPort,envFile:false,configFile:false,
  cacheDir:s.path.relative(s.root,s.cacheDir),originalPlugins:true,serviceWorkersBlocked:true,
  separateGuardedProcess:true,nodeEnv:'development',backendNodeEnv:process.env.NODE_ENV};
};

