'use strict';
// First module: do not import application/dependencies before installing guards.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),tls=require('node:tls'),dns=require('node:dns');
const {syncBuiltinESMExports}=require('node:module');
const root=path.resolve(__dirname,'../..'),work=__dirname;
const audit={fileDenied:[],tcpDenied:[],tcpAllowed:[],dnsDenied:[],tlsDenied:0,dotenvCalls:0,selfChecks:[]};
const ports=new Set();
function sensitive(p){
 if(typeof p==='number') return false;
 const s=p instanceof URL?p.pathname:Buffer.isBuffer(p)?p.toString():String(p);
 return /(^|[\\/])\.env(?:[./\\]|$)/i.test(s)|| /\.(pem|key)$/i.test(s)||/(^|[\\/])(credentials?|secrets?|backups?)([./\\]|$)/i.test(s);
}
const publicSdkModules = new Set(["accounts/v1/credential.js","api/v2010/account/sip/credentialList/credential.js","accounts/v1/credential/publicKey.js","accounts/v1/credential/aws.js","conversations/v1/credential.js","chat/v1/credential.js","chat/v2/credential.js","ipMessaging/v2/credential.js","ipMessaging/v1/credential.js","notify/v1/credential.js"].map(p=>path.join(root,'backend/node_modules/twilio/lib/rest',p)));
function checkFile(p){if(typeof p==='string'&&publicSdkModules.has(path.resolve(p))){(audit.publicSdkSourceAllowed??=[]).push(path.relative(root,p));return;}if(sensitive(p)){audit.fileDenied.push('sensitive-path');throw Error('QA_FILE_DENIED');}}
for(const name of ['readFileSync','readFile','openSync','open','createReadStream']){
 const original=fs[name];fs[name]=function(p,...args){checkFile(p);return original.call(this,p,...args);};
}
for(const name of ['readFile','open']){
 const original=fs.promises[name];fs.promises[name]=async function(p,...args){checkFile(p);return original.call(this,p,...args);};
}
const originalConnect=net.Socket.prototype.connect;
net.Socket.prototype.connect=function(...args){
 let o=args[0];if(Array.isArray(o))o=o[0];
 const port=Number(typeof o==='object'?o.port:o);
 const host=typeof o==='object'?(o.host||'localhost'):(typeof args[1]==='string'?args[1]:'localhost');
 if(!['127.0.0.1','localhost','::1'].includes(host)||!ports.has(port)||port===5000){
  audit.tcpDenied.push({host,port:Number.isFinite(port)?port:'not-tcp'});throw Error('QA_TCP_DENIED');
 }
 audit.tcpAllowed.push({host,port});return originalConnect.apply(this,args);
};
tls.connect=function(){audit.tlsDenied++;throw Error('QA_TLS_DENIED');};
const originalLookup=dns.lookup;
dns.lookup=function(host,...args){
 if(!['127.0.0.1','localhost','::1'].includes(host)){audit.dnsDenied.push({hostKind:host==null?'nullish':net.isIP(String(host))?String(host):String(host).endsWith('.invalid')?'probe.invalid':'non-loopback-name',callsite:new Error().stack.split('\n').slice(2,5)});throw Error('QA_DNS_DENIED');}
 return originalLookup.call(this,host,...args);
};
for(const k of ['resolve','resolve4','resolve6','resolveAny','resolveSrv','lookupService']){
 dns[k]=()=>{audit.dnsDenied.push(k);throw Error('QA_DNS_DENIED');};
}
const originalPromiseLookup=dns.promises.lookup;
dns.promises.lookup=async function(host,...args){
 if(!['127.0.0.1','localhost','::1'].includes(host)){audit.dnsDenied.push({hostKind:'promise-probe-or-non-loopback'});throw Error('QA_DNS_DENIED');}
 return originalPromiseLookup.call(this,host,...args);
};
for(const k of ['resolve','resolve4','resolve6','resolveAny','resolveSrv','lookupService']){
 if(dns.promises[k])dns.promises[k]=async()=>{audit.dnsDenied.push(k);throw Error('QA_DNS_DENIED');};
}
for(const proto of [dns.Resolver.prototype,dns.promises.Resolver.prototype]){
 for(const k of Object.getOwnPropertyNames(proto))if(k.startsWith('resolve')||k==='reverse'){
  proto[k]=()=>{audit.dnsDenied.push('resolver:'+k);throw Error('QA_DNS_DENIED');};
 }
}
syncBuiltinESMExports();
fs.mkdirSync(path.join(work,'runtime'),{recursive:true});
for(const k of Object.keys(process.env))if(!['PATH','Path','SystemRoot','SYSTEMROOT','WINDIR','ComSpec','PATHEXT','LOCALAPPDATA','APPDATA','USERPROFILE','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE'].includes(k))delete process.env[k];
process.env.TEMP=process.env.TMP=path.join(work,'runtime');
process.env.JWT_SECRET='codex_qa_synthetic_login_key_2026_not_production';
process.env.NODE_ENV='production';
process.env.MONGOMS_RUNTIME_DOWNLOAD='false';
process.env.MONGOMS_DISABLE_POSTINSTALL='true';
process.env.MONGOMS_SYSTEM_BINARY='D:/nong-tro-ai/qa/browser/node_modules/.cache/mongodb-memory-server/mongod-x64-win32-8.2.6.exe';
process.env.MONGOMS_SYSTEM_BINARY_VERSION_CHECK='false';
async function selfCheck(){
 const assert=require('node:assert/strict'),p=path.join(root,'.env');
 for(const target of [p,Buffer.from(p),new URL('file:///'+root.replaceAll('\\','/')+'/.env.example')])assert.throws(()=>fs.readFileSync(target),/QA_FILE_DENIED/);
 assert.throws(()=>fs.readFile(p,()=>{}),/QA_FILE_DENIED/);
 assert.throws(()=>fs.openSync(p,'r'),/QA_FILE_DENIED/);
 assert.throws(()=>fs.createReadStream(p),/QA_FILE_DENIED/);
 await assert.rejects(fs.promises.readFile(p),/QA_FILE_DENIED/);
 await assert.rejects(fs.promises.open(p,'r'),/QA_FILE_DENIED/);
 for(const host of ['127.0.0.1','example.invalid']){
  const socket=new net.Socket();assert.throws(()=>socket.connect({host,port:5000}),/QA_TCP_DENIED/);socket.destroy();
 }
 assert.throws(()=>dns.lookup('example.invalid',()=>{}),/QA_DNS_DENIED/);
 assert.throws(()=>tls.connect({host:'example.invalid',port:443}),/QA_TLS_DENIED/);
 await assert.rejects(dns.promises.lookup('example.invalid'),/QA_DNS_DENIED/);
 audit.selfChecks.push({fileVariants:8,tcp:2,dns:2,tls:1,ranBeforeApplicationImport:true});
 audit.expectedDenied={files:audit.fileDenied.length,tcp:audit.tcpDenied.length,dns:audit.dnsDenied.length,tls:audit.tlsDenied};
}
module.exports={root,work,audit,ports,selfCheck};

