'use strict';
const s=require('../independent-codex/session.cjs'),{pathToFileURL}=require('node:url'),{registerHooks}=require('node:module'),cp=require('node:child_process'),crypto=require('node:crypto');
module.exports=async version=>{
 process.env.NODE_ENV='production';const {build}=await import(pathToFileURL(s.fr.resolve('vite')).href),configUrl=pathToFileURL(s.root+'/frontend/vite.config.js').href+'?pwa='+version+'-'+s.realNow();let hook;
 if(version==='L'){const repo=s.fs.existsSync(s.root+'/.git')?s.root:'D:/nong-tro-ai',old=cp.execFileSync('git',['-c','safe.directory='+repo,'show','8c4825d:frontend/vite.config.js'],{cwd:repo,encoding:'utf8'});s.audit.legacyPwaInput={commit:'8c4825d',path:'frontend/vite.config.js',hash:crypto.createHash('sha256').update(old).digest('hex'),meaning:'Only legacy PWA config; current app source, no project copy'};hook=registerHooks({load(url,ctx,next){if(url===configUrl)return{format:'module',source:old,shortCircuit:true};return next(url,ctx);}});}
 let config;try{({default:config}=await import(configUrl));}finally{hook?.deregister();}
 const dir=s.path.join(s.work,'build-'+version),checks=[];
 await build({...config,root:s.root+'/frontend',configFile:false,envFile:false,mode:'production',logLevel:'warn',define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('/api'),'import.meta.env.VITE_ENABLE_SMS_OTP':JSON.stringify('false')},
 plugins:[...config.plugins,{name:'qa-pwa-build-version-only',configResolved(c){s.assert.equal(c.envFile,false);s.assert.equal(c.configFile,undefined);checks.push(true);},transformIndexHtml(){return[{tag:'meta',attrs:{name:'qa-pwa-build',content:version},injectTo:'head'}];},renderChunk(code){return{code:code+';globalThis.__qaPwaBuildVersion='+JSON.stringify(version)+';',map:null};}}],build:{...config.build,outDir:dir,emptyOutDir:false}});
 s.assert.equal(checks.length,1);s.assert.ok(s.fs.existsSync(s.path.join(dir,'sw.js')));return dir;
};
