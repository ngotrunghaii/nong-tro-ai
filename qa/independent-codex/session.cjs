'use strict';
const safety=require('./safety.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
const s={...safety,fs,path,assert,results:[],apiEvidence:[],browserEvidence:[],controllerCalls:0,queryCount:0,offset:0};
s.br=createRequire(path.join(s.root,'backend/package.json'));
s.fr=createRequire(path.join(s.root,'frontend/package.json'));
s.qr=createRequire(path.join(s.root,'qa/browser/package.json'));
s.jwt=s.br('jsonwebtoken');s.bcrypt=s.br('bcryptjs');s.mongoose=s.br('mongoose');
s.secret=process.env.JWT_SECRET;s.password='SyntheticQaPassword!2026';
s.realNow=Date.now;Date.now=()=>s.realNow()+s.offset;
s.freshWindow=()=>{s.offset+=16*60*1000;};
s.importFile=rel=>import(pathToFileURL(path.join(s.root,rel)).href);
s.redact=body=>JSON.parse(JSON.stringify(body,(k,v)=>/^(token|password|resetPasswordToken|resetOtpHash)$/i.test(k)?'[synthetic value redacted]':v));
s.caseRun=async(id,condition,steps,expected,fn)=>{
 if(s.cancelled)throw Error('QA cancelled before next case');
 const entry={id,condition,steps,expected,status:'NOT RUN',actual:null};
 s.results.push(entry);s.current=entry;
 try{const actual=await fn();entry.actual=actual??entry.actual;entry.status='PASS';}
 catch(e){entry.status=e.code==='QA_BLOCKED'?'BLOCKED':'FAIL';entry.assertion=e.message;}
 console.log(id+' '+entry.status+' '+JSON.stringify(entry.actual??entry.assertion));
 s.fs.writeFileSync(s.path.join(s.work,'runtime/checkpoint.json'),JSON.stringify({results:s.results,apiEvidence:s.apiEvidence,browserEvidence:s.browserEvidence,audit:s.audit},null,2)+'\n');
 s.current=null;
};
s.observe=value=>{s.current.actual=value;return value;};
s.request=async(method,route,body,token,raw=false)=>{
 if(!['POST /api/auth/login','GET /api/auth/me','GET /api/admin/health'].includes(method+' '+route))throw Error('QA_ENDPOINT_DENIED');
 const response=await fetch('http://127.0.0.1:'+s.backendPort+route,{
  method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  body:body===undefined?undefined:raw?body:JSON.stringify(body),redirect:'error'});
 const text=await response.text();let data;try{data=JSON.parse(text);}catch{data={nonJson:text};}
 const r={status:response.status,data};
 s.apiEvidence.push({case:s.current?.id,method,route,status:r.status,body:s.redact(data)});
 return r;
};
s.login=async(email='farmer@codex-qa.invalid')=>{
 const r=await s.request('POST','/api/auth/login',{email,password:s.password});
 s.assert.equal(r.status,200);return r.data.data;
};
s.user=role=>({fullName:'Codex QA '+role,email:role+'@codex-qa.invalid',role});
s.sensitiveFields=['resetPasswordState','password','resetPasswordToken','resetPasswordExpire','resetOtpHash','resetOtpExpire','resetOtpAttempts','resetOtpLastSentAt'];
module.exports=s;

