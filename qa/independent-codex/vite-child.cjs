'use strict';
// Vite has its own guarded process so React dev tooling cannot change backend NODE_ENV.
const g=require('./safety.cjs'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
const fr=createRequire(g.root+'/frontend/package.json');
// Optional, for the live modes of release-check.cjs: serve on localhost and proxy /api. '-' means no Google client ID.
const live=process.argv[5],googleId=live==='-'?'':live;
const front=Number(process.argv[2]),back=Number(process.argv[3]),cache=g.path;
let vite;
(async()=>{
 await g.selfCheck();
 for(const p of [front,back])if(!Number.isInteger(p)||p<=1024||p===5000)throw Error('QA invalid port');
 const cacheDir=require('node:path').resolve(process.argv[4]);
 if(!cacheDir.startsWith(require('node:path').join(g.work,'runtime')+require('node:path').sep))throw Error('QA invalid cache path');
 g.ports.add(front);g.ports.add(back);process.env.NODE_ENV='development';
 const {createServer}=await import(pathToFileURL(fr.resolve('vite')).href);
 const {default:config}=await import(pathToFileURL(g.root+'/frontend/vite.config.js').href);
 vite=await createServer({root:g.root+'/frontend',configFile:false,envFile:false,mode:'development',
  cacheDir,plugins:config.plugins,define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify(live?'http://localhost:'+front+'/api':'http://127.0.0.1:'+back+'/api'),
   ...(googleId&&{'import.meta.env.VITE_GOOGLE_CLIENT_ID':JSON.stringify(googleId)})},
  server:{host:live?'localhost':'127.0.0.1',port:front,strictPort:true,watch:null,
   // Google requires this referrer policy for http://localhost.
   ...(live&&{proxy:{'/api':'http://127.0.0.1:'+back},headers:{'Referrer-Policy':'no-referrer-when-downgrade'}})},logLevel:'error'});
 await vite.listen();
 if(vite.httpServer.address().port!==front||vite.config.envFile!==false)throw Error('QA Vite configuration mismatch');
 process.send({ready:true,port:front,isProduction:vite.config.isProduction,audit:g.audit});
})().catch(e=>{process.send?.({error:e.stack});process.exit(1);});
let closing=false;
async function close(){
 if(closing)return;closing=true;if(vite)await vite.close();
 process.send?.({closed:true,audit:g.audit},()=>process.exit(0));
}
process.on('message',m=>{if(m==='shutdown')close();});
process.on('disconnect',close);
process.on('SIGTERM',close);

