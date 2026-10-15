'use strict';
// Install the unchanged guard first; replace only its self-check to avoid even probing any .env name.
const g=require('../independent-codex/safety.cjs'),fs=require('node:fs'),path=require('node:path'),net=require('node:net'),dns=require('node:dns'),tls=require('node:tls'),assert=require('node:assert/strict');
g.work=__dirname;fs.mkdirSync(path.join(g.work,'runtime'),{recursive:true});process.env.TEMP=process.env.TMP=path.join(g.work,'runtime');
g.selfCheck=async function registrationFixSelfCheck(){
 const p=path.join(g.work,'nonexistent-qa-probe.key'); // Synthetic nonexistent target, guard denies before OS access.
 for(const target of [p,Buffer.from(p),new URL('file:///'+p.replaceAll('\\','/'))])assert.throws(()=>fs.readFileSync(target),/QA_FILE_DENIED/);
 assert.throws(()=>fs.readFile(p,()=>{}),/QA_FILE_DENIED/);assert.throws(()=>fs.openSync(p,'r'),/QA_FILE_DENIED/);assert.throws(()=>fs.createReadStream(p),/QA_FILE_DENIED/);
 await assert.rejects(fs.promises.readFile(p),/QA_FILE_DENIED/);await assert.rejects(fs.promises.open(p,'r'),/QA_FILE_DENIED/);
 for(const host of ['127.0.0.1','example.invalid']){const sock=new net.Socket();assert.throws(()=>sock.connect({host,port:5000}),/QA_TCP_DENIED/);sock.destroy();}
 assert.throws(()=>dns.lookup('example.invalid',()=>{}),/QA_DNS_DENIED/);assert.throws(()=>tls.connect({host:'example.invalid',port:443}),/QA_TLS_DENIED/);
 await assert.rejects(dns.promises.lookup('example.invalid'),/QA_DNS_DENIED/);
 g.audit.selfChecks.push({fileVariants:8,tcp:2,dns:2,tls:1,ranBeforeApplicationImport:true,noEnvFileEvenProbed:true});
 g.audit.expectedDenied={files:g.audit.fileDenied.length,tcp:g.audit.tcpDenied.length,dns:g.audit.dnsDenied.length,tls:g.audit.tlsDenied};
};
module.exports=g;

