'use strict';
const g=require('./safety.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
(async()=>{
 await g.selfCheck();process.env.NODE_ENV='production';
 const fr=createRequire(path.join(g.root,'frontend/package.json'));
 const {build}=await import(pathToFileURL(fr.resolve('vite')).href);
 const {default:config}=await import(pathToFileURL(path.join(g.root,'frontend/vite.config.js')).href);
 const outDir=path.join(g.work,'runtime','build-'+Date.now(),'dist');let checked=false;
 await build({...config,root:path.join(g.root,'frontend'),configFile:false,envFile:false,mode:'production',
  define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('http://127.0.0.1:59999/api')},
  plugins:[...config.plugins,{name:'qa-build-config-check',configResolved(c){assert.equal(c.envFile,false);assert.equal(c.configFile,undefined);checked=true;}}],
  build:{...config.build,outDir,emptyOutDir:false}});
 assert.equal(checked,true);assert.ok(fs.existsSync(path.join(outDir,'index.html')));
 assert.equal(g.audit.fileDenied.length,g.audit.expectedDenied.files);assert.equal(g.audit.tcpDenied.length,g.audit.expectedDenied.tcp);assert.equal(g.audit.dnsDenied.length,g.audit.expectedDenied.dns);assert.equal(g.audit.tlsDenied,g.audit.expectedDenied.tls);
 console.log('QA_BUILD_RESULT '+JSON.stringify({status:'PASS',outDir,envFile:false,configFile:false,networkGuard:true,node:process.version,vite:JSON.parse(fs.readFileSync(path.join(g.root,'frontend/node_modules/vite/package.json'))).version}));
})().catch(e=>{console.error('QA_BUILD_RESULT '+JSON.stringify({status:'FAIL',error:e.stack}));process.exitCode=1;});
