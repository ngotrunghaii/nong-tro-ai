'use strict';
const s=require('../independent-codex/session.cjs'),h=require('../independent-codex/browser-helpers.cjs');
module.exports=async()=>s.caseRun('PROTECT-REAL-DB-FAILURE-RETRY',
 'Dedicated loopback MongoDB; valid JWT; server-side failCommand on actual users.find',
 'Enable find failure; open protected page; observe real500 and retained storage token; disable failure; click retry',
 'Generic500 without SESSION_INVALID; no trusted protected screen; same token retained; real200 and overview after recovery',async()=>{
  s.freshWindow();const p=await h.newPage(),client=s.mongoose.connection.getClient(),admin=s.mongoose.connection.db.admin();
  const events=[];let enabled=false;const onStarted=e=>{if(e.commandName==='find'&&e.command.find==='users')events.push({type:'started',requestId:e.requestId,collection:e.command.find,hasIdFilter:!!e.command.filter?._id});};
  const onFailed=e=>{if(e.commandName==='find')events.push({type:'failed',requestId:e.requestId,code:e.failure?.code});};
  const onSucceeded=e=>{if(e.commandName==='find')events.push({type:'succeeded',requestId:e.requestId});};
  client.on('commandStarted',onStarted);client.on('commandFailed',onFailed);client.on('commandSucceeded',onSucceeded);
  try{
   await h.seed(p,s.farmerToken,s.user('farmer'));
   await admin.command({configureFailPoint:'failCommand',mode:'alwaysOn',data:{failCommands:['find'],errorCode:2}});enabled=true;
   await h.goto(p,'/overview');await p.page.getByRole('button',{name:'Thử lại',exact:true}).waitFor();
   const failure=p.logs.filter(x=>x.path==='/api/auth/me').at(-1),before=await h.snapshot(p);
   const sameTokenBefore=await p.page.evaluate(token=>localStorage.getItem('nong_tro_ai_token')===token,s.farmerToken);
   s.observe({failure,before,sameTokenBefore,dbEvents:[...events],fault:'MongoDB failCommand find/code2; no User method or browser response mock'});
   s.assert.equal(failure.status,500);s.assert.equal(failure.body.code,undefined);s.assert.equal(failure.body.errors,null);
   s.assert.equal(failure.body.message,'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
   s.assert.equal(before.tokenPresent,true);s.assert.equal(before.context.tokenPresent,false);s.assert.equal(before.context.user,null);s.assert.equal(sameTokenBefore,true);
   s.assert.equal(await p.page.getByRole('heading',{name:/Tổng quan.*canh tác hôm nay/}).count(),0);
   s.assert.ok(events.some(e=>e.type==='started'&&e.hasIdFilter));s.assert.ok(events.some(e=>e.type==='failed'&&e.code===2));
   await admin.command({configureFailPoint:'failCommand',mode:'off'});enabled=false;
   await p.page.getByRole('button',{name:'Thử lại',exact:true}).click();await p.page.getByRole('heading',{name:/Tổng quan.*canh tác hôm nay/}).waitFor();
   const after=await h.snapshot(p),recovery=p.logs.filter(x=>x.path==='/api/auth/me').at(-1);
   const sameTokenAfter=await p.page.evaluate(token=>localStorage.getItem('nong_tro_ai_token')===token,s.farmerToken);
   s.assert.equal(recovery.status,200);s.assert.equal(after.context.tokenPresent,true);s.assert.equal(after.context.user.role,'farmer');s.assert.equal(sameTokenAfter,true);
   s.assert.ok(events.some(e=>e.type==='succeeded'));
   return {failure,before,recovery,after,sameTokenBefore,sameTokenAfter,dbEvents:events,faultDisabled:true,transportMock:false};
  }finally{if(enabled)await admin.command({configureFailPoint:'failCommand',mode:'off'});client.off('commandStarted',onStarted);client.off('commandFailed',onFailed);client.off('commandSucceeded',onSucceeded);await h.finish(p);}
 });
