'use strict';
// Guard installation precedes imports. This child reuses the existing real ledger server.
require('./safety.cjs');require('./dependency-preload.cjs');
const s=require('../independent-codex/session.cjs'),{Writable}=require('node:stream');
const send=value=>new Promise((yes,no)=>process.send(value,error=>error?no(error):yes()));
process.once('message',async init=>{
 try{
  s.externalMongoUri=init.uri;s.work=init.work;
  await require('./ledger-backend.cjs')();
  const {default:Claim}=await s.importFile('backend/src/models/DraftSubmission.js');
  const claimInsert=Claim.collection.insertOne;
  Claim.collection.insertOne=async function(...args){const result=await claimInsert.apply(this,args);if(init.point==='claim'){await send({event:'checkpoint',point:'claim'});await new Promise(()=>{});}return result;};
  const model=s.ledgerModels[init.flow],insert=model.collection.insertOne;
  model.collection.insertOne=async function(...args){if(init.point==='upload-ack'){await send({event:'checkpoint',point:'upload-ack'});await new Promise(()=>{});}const result=await insert.apply(this,args);if(init.point==='record'){await send({event:'checkpoint',point:'record'});await new Promise(()=>{});}return result;};
  const cloud=s.br('cloudinary').v2;let sequence=0;
  cloud.uploader.upload_stream=(options,callback)=>{
   const publicId='qa-draft-restart/'+init.assetPrefix+'-'+(++sequence);
   return new Writable({write(chunk,enc,next){next();},final(done){(async()=>{
    await send({event:'asset',publicId});
    if(init.point==='upload'){await send({event:'checkpoint',point:'upload'});await new Promise(()=>{});}
    callback(null,{public_id:publicId,asset_id:publicId,secure_url:'https://res.cloudinary.com/synthetic/image/upload/v1/'+publicId+'.png',resource_type:'image',format:'png',bytes:95,width:2,height:2});done();
   })().catch(error=>{callback(error);done();});}});
  };
  cloud.uploader.destroy=async publicId=>{await send({event:'delete',publicId});return {result:'ok'};};
  process.on('message',async m=>{if(m.event==='shutdown'){await new Promise(r=>s.server.close(r));await s.mongoose.disconnect();await send({event:'audit',audit:s.audit});process.exit(0);}});
  await send({event:'ready',port:s.backendPort,pid:process.pid,guard:{selfChecks:s.audit.selfChecks,expectedDenied:s.audit.expectedDenied}});
 }catch(error){await send({event:'error',message:error.stack});process.exit(1);}
});
