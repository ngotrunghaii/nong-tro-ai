'use strict';
const s=require('../independent-codex/session.cjs'),{Writable}=require('node:stream'),{registerHooks}=require('node:module');
module.exports=async()=>{
 s.sdkCalls=[];s.assets=new Map();s.aiMode='valid';s.aiResult=null;s.uploadPlan=[];
 s.validResult={status:'QA diagnosis result',severity:'low',mainDiagnosis:'QA leaf observation',possibleCause:'QA synthetic cause',confidence:80,diseaseCandidates:[{name:'QA candidate',confidence:70,reason:'Visible QA pattern'}],observations:['QA observation'],recommendations:['Ask an agronomist'],preventionTips:['Inspect leaves'],whenToAskExpert:'If worsening',disclaimer:'Synthetic QA result only'};
 globalThis.__qaGeminiBoundary={
  list:async()=>{s.sdkCalls.push({kind:'list',case:s.current?.id});return [{name:'models/gemini-2.5-flash',supportedActions:['generateContent']}];},
  generate:async request=>{s.sdkCalls.push({kind:'generate',case:s.current?.id,model:request.model,promptLength:request.contents[0].parts[0].text.length,imageCount:request.contents[0].parts.filter(x=>x.inlineData).length});s.aiSeen?.release();if(s.aiGate)await s.aiGate.promise;
   if(s.aiMode==='secret-error')throw Object.assign(Error('QA provider error contains AIza_SYNTHETIC_QA_ONLY'),{status:500});if(['429','500','503'].includes(s.aiMode))throw Object.assign(Error('QA Gemini boundary failure'),{status:Number(s.aiMode)});
   if(s.aiMode==='invalid-json')return {text:'not valid JSON'};
   return {text:typeof s.aiResult==='string'?s.aiResult:JSON.stringify(s.aiResult||s.validResult)};
  }
 };
 registerHooks({resolve(spec,ctx,next){if(spec==='@google/genai')return {url:'qa:gemini-boundary',shortCircuit:true};return next(spec,ctx);},load(url,ctx,next){if(url==='qa:gemini-boundary')return {format:'module',shortCircuit:true,source:"export class GoogleGenAI { constructor(){this.models={list:(...a)=>globalThis.__qaGeminiBoundary.list(...a),generateContent:(...a)=>globalThis.__qaGeminiBoundary.generate(...a)};} }"};return next(url,ctx);}});
 await require('../profile-fix/backend.cjs')();
 process.env.GEMINI_API_KEY='synthetic-qa-key-not-a-real-key';
 const {v2:cloud}=s.br('cloudinary');s.cloudinaryUploadCalls=[];s.cloudinaryDeleteCalls=[];let sequence=0;
 cloud.uploader.upload_stream=(options,cb)=>{const plan=s.uploadPlan.shift()||{},seq=++sequence,chunks=[];const call={case:s.current?.id,seq,options,completed:false};s.cloudinaryUploadCalls.push(call);
  return new Writable({write(chunk,enc,next){chunks.push(Buffer.from(chunk));next();},final(done){(async()=>{
   plan.seen?.release();if(plan.gate)await plan.gate.promise;
   if(plan.failure){call.failure=true;cb(Error('QA synthetic upload failure'));done();return;}
   const buffer=Buffer.concat(chunks),format=buffer[0]===255?'jpg':buffer.toString('ascii',0,4)==='RIFF'?'webp':'png',publicId=plan.publicId||options.folder+'/qa-ai-'+seq,url='https://res.cloudinary.com/synthetic/image/upload/v1/'+publicId+'.'+format;
   Object.assign(call,{completed:true,publicId,url,bytes:buffer.length});s.assets.set(url,{buffer,publicId,mime:'image/'+(format==='jpg'?'jpeg':format),deleted:false});
   cb(null,{asset_id:'qa-ai-asset-'+seq,public_id:publicId,secure_url:url,resource_type:'image',format,bytes:buffer.length,width:1,height:1,version:1,original_filename:'qa-image'});done();
  })().catch(e=>{cb(e);done();});}});
 };
 cloud.uploader.destroy=async publicId=>{s.cloudinaryDeleteCalls.push({case:s.current?.id,publicId});for(const asset of s.assets.values())if(asset.publicId===publicId)asset.deleted=true;return {result:'ok'};};
 const originalFetch=global.fetch;global.fetch=async(input,options)=>{const url=typeof input==='string'?input:input.url||String(input);if(url.startsWith('https://res.cloudinary.com/')){const a=s.assets.get(url);s.assert.ok(a,'Only uploaded synthetic cloud asset fetch allowed');return new Response(a.buffer,{status:200,headers:{'content-type':a.mime,'content-length':String(a.buffer.length)}});}return originalFetch(input,options);};
 ({default:s.AiDiagnosis}=await s.importFile('backend/src/models/AiDiagnosis.js'));
 ({default:s.Area}=await s.importFile('backend/src/models/CultivationArea.js'));
 const {default:router}=await s.importFile('backend/src/routes/aiDiagnosisRoutes.js');
 // Inject a real Mongo find failure after protect, at the actual diagnosis controller.
 for(const layer of router.stack)if(layer.route?.path==='/'&&layer.route.methods.get){const item=layer.route.stack.at(-1),original=item.handle;item.handle=async(req,res,next)=>{if(s.dbFindFault){s.dbFindFault=false;await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['find'],errorCode:2}});}return original(req,res,next);};}
 const allowed=s.allowed;s.allowed=(method,route)=>{const p=route.split('?')[0];return allowed(method,p)||['/api/ai-diagnosis','/api/diagnoses'].some(base=>p===base||p.startsWith(base+'/'))&&['GET','POST','PATCH','DELETE'].includes(method);};
 const app=s.server.listeners('request')[0],tail=app.router.stack.splice(-2);
 app.use('/api/ai-diagnosis',router);app.use('/api/diagnoses',router);app.router.stack.push(...tail);
 s.createArea=u=>s.Area.create({user:u._id,name:'QA own area',cropType:'rice',areaSize:1,areaUnit:'ha',location:'QA location',currentStage:'growing'});
 s.createDiagnosis=(u,extra={})=>s.AiDiagnosis.create({user:u._id,cropType:'QA crop',result:s.validResult,source:'ai-vision',images:[],...extra});
 s.latch=()=>{let release;const promise=new Promise(r=>release=r);return {promise,release};};
 s.waitGate=async gate=>{let timer;try{await Promise.race([gate.promise,new Promise((_,r)=>timer=setTimeout(()=>r(Error('QA_LATCH_TIMEOUT')),10000))]);}finally{clearTimeout(timer);}};
 s.form=(files=[require('../profile-fix/image-fixtures.cjs').png],fields={cropType:'QA crop'})=>{const f=new FormData();for(const [k,v]of Object.entries(fields)){for(const value of Array.isArray(v)?v:[v])f.append(k,String(value));}for(const file of files){const b=Buffer.isBuffer(file)?{buffer:file,mime:'image/png',name:'qa.png'}:file;f.append(b.field||'images',new Blob([b.buffer],{type:b.mime||'image/png'}),b.name||'qa.png');}return f;};
 s.post=(u,files,fields)=>s.request('POST','/api/ai-diagnosis',s.form(files,fields),s.createToken(u),true);
 s.audit.environment.diagnosis={actualRouter:true,actualService:true,actualModel:true,geminiBoundary:'SDK list/generateContent only',cloudinaryBoundary:'upload_stream/destroy + synthetic stored-image fetch only',historicalDbName:'codex_profile_fix',freshDatabasePath:true};
};