'use strict';
const s=require('./session.cjs'),h=require('./browser-helpers.cjs');
module.exports=async function browserSafety(){
 await s.caseRun('SAFETY-BROWSER','new context with routes installed before any page',
  'Attempt port5000 HTTP, unknown endpoint, external HTTP, popup first request and websocket',
  'every prohibited request intercepted before network access',async()=>{
   const p=await h.newPage({safetyProbe:true});
   try{
    const outcomes=await p.page.evaluate(async({front,back})=>{
     const urls=['http://127.0.0.1:5000/api/auth/me',back+'/api/__qa_denied__','https://example.invalid/__qa_probe__'];
     const results=[];
     for(const url of urls){try{await fetch(url);results.push('unexpected-success');}catch{results.push('blocked');}}
     const popup=window.open(front+'/__qa_popup_probe__');if(popup)setTimeout(()=>popup.close(),300);
     await new Promise(resolve=>{const ws=new WebSocket('ws://127.0.0.1:5000/__qa_probe__');ws.onclose=()=>resolve();ws.onerror=()=>resolve();setTimeout(resolve,1500);});
     return results;
    },{front:'http://127.0.0.1:'+s.frontendPort,back:'http://127.0.0.1:'+s.backendPort});
    await p.page.waitForTimeout(500);
    const actual={httpResults:outcomes,blocked:p.blocked,websocketIntercepted:p.sockets.length,popupFirstRequestBlocked:p.blocked.some(x=>x.path==='/__qa_popup_probe__')};
    s.observe(actual);s.assert.deepEqual(outcomes,['blocked','blocked','blocked']);
    s.assert.equal(actual.popupFirstRequestBlocked,true);s.assert.ok(p.sockets.length>=1);
    return actual;
   }finally{await h.finish(p);}
  });
 // Do not open application pages if safety self-check failed.
 const result=s.results.find(r=>r.id==='SAFETY-BROWSER');
 if(result.status!=='PASS')throw Error('QA browser safety self-check failed; application browser tests blocked');
};

