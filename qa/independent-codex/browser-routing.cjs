'use strict';
const s=require('./session.cjs');
const cp=require('node:child_process');
const publicFiles=cp.execFileSync('rg',['--files','-g','*.png','-g','*.svg','-g','*.webp','-g','*.jpg','-g','*.ico','-g','*.woff','-g','*.woff2','-g','*.ttf','-g','!**/.env*','-g','!**/*credential*','-g','!**/*secret*','-g','!**/*token*','-g','!**/*backup*','-g','!**/uploads/**','-g','!**/data/**','frontend/public'],{cwd:s.root,encoding:'utf8'}).trim().split(/\r?\n/);
const allowedPublic=new Set(publicFiles.map(p=>'/'+p.replaceAll('\\','/').replace(/^frontend\/public\//,'')));
const ancillary={
 '/api/admin/dashboard':{users:{total:3,active:2,locked:1},cultivationAreas:0,expenses:0,harvests:0,farmingLogs:0,diagnoses:0,recentUsers:[]},
 '/api/dashboard/overview':{stats:{totalAreas:0,totalCost:0,totalHarvest:0,totalHarvestQuantity:0,harvestQuantities:[],estimatedProfit:0},recentActivities:[],areas:[],summary:{}},
 '/api/weather/overview':{areas:[],alerts:[]}
};
function frontendAsset(u){
 if(u.origin!=='http://127.0.0.1:'+s.frontendPort)return false;
 if(allowedPublic.has(u.pathname))return true;
  // Vite's own env module may resolve through an installed dependency junction.
  const viteEnv = '/@fs/' + s.path.join(s.path.dirname(s.fr.resolve('vite/package.json')), 'dist/client/env.mjs').replaceAll('\\', '/');
  if (u.pathname === viteEnv) return true;
 if(/\.env([./]|$)|credentials|secrets|backup/i.test(u.pathname))return false;
 return ['/','/login','/overview','/admin','/favicon.svg','/logo-nth-icon.png','/logo-nth.png','/@react-refresh','/node_modules/vite/dist/client/env.mjs','/@vite-plugin-pwa/virtual:pwa-register/react'].includes(u.pathname) ||
 ['/src/','/node_modules/.vite/','/@vite/','/@id/','/assets/','/pwa/','/@fs/'+s.cacheDir.replaceAll('\\','/')+'/'].some(p=>u.pathname.startsWith(p));
}
module.exports=async function newPage(options={}){
 const context=await s.browser.newContext({serviceWorkers:'block'});
 // Returning user: the one-time chatbot hint is already dismissed, so it cannot cover the controls under test.
 await context.addInitScript(()=>{try{localStorage.setItem('nong_tro_ai_chatbot_hint_seen','1');}catch{}});
 const obj={context,logs:[],blocked:[],sockets:[],pageerrors:[],consoleErrors:[],expectedBlocks:!!options.safetyProbe};
 await context.routeWebSocket('**',ws=>{obj.sockets.push({url:ws.url(),blocked:true});ws.close();});
 await context.route('**',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(frontendAsset(u))return route.continue();
  if(u.origin!=='http://127.0.0.1:'+s.backendPort){
   obj.blocked.push({path:u.pathname,origin:u.origin,reason:'origin-or-frontend-path-denied'});return route.abort('blockedbyclient');
  }
  if(require('../notify-mount.cjs').list.includes(req.method()+' '+u.pathname)){const r=await fetch(u.href,{method:req.method(),headers:{'Content-Type':'application/json',...(req.headers().authorization?{Authorization:req.headers().authorization}:{})},body:req.method()==='GET'?undefined:req.postDataBuffer(),redirect:'error'});return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()});}
  if(['POST /api/auth/login','GET /api/auth/me','GET /api/admin/health'].includes(req.method()+' '+u.pathname)){
   const log={method:req.method(),path:u.pathname,pending:true};obj.logs.push(log);
   if(options.gate&&u.pathname==='/api/auth/login')await options.gate;
   if(options.fault&&u.pathname==='/api/auth/login'){
    log.pending=false;log.status=options.fault;
    if(options.fault==='network')return route.abort('failed');
    return route.fulfill({status:options.fault,contentType:'application/json',body:JSON.stringify({success:false,message:options.message||''})});
   }
   const response=await fetch(u.href,{method:req.method(),headers:{'Content-Type':'application/json',...(req.headers().authorization?{Authorization:req.headers().authorization}:{})},
    body:['GET','HEAD'].includes(req.method())?undefined:req.postDataBuffer(),redirect:'error'});
   const text=await response.text();log.pending=false;log.status=response.status;
   try{log.body=s.redact(JSON.parse(text));}catch{log.body={nonJson:text};}
   return route.fulfill({status:response.status,contentType:'application/json',body:text});
  }
  if(req.method()==='GET'&&Object.hasOwn(ancillary,u.pathname)){
   let data=ancillary[u.pathname];
   if(u.pathname==='/api/admin/dashboard'&&options.legacy==='integration')data={stats:{totalUsers:3,totalAreas:5}};
   if(u.pathname==='/api/admin/dashboard'&&options.legacy==='mock')data={totalUsers:150,totalAreas:420,totalSeasons:310};
   obj.logs.push({method:'GET',path:u.pathname,ancillaryMock:true,fixture:options.legacy||'contract'});
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data})});
  }
  obj.blocked.push({path:u.pathname,method:req.method(),reason:'endpoint-denied'});return route.abort('blockedbyclient');
 });
 // Observation only: React's development instrumentation exposes committed fibers.
 await context.addInitScript(()=>{
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,renderers:new Map(),inject:function(renderer){this.renderers.set(1,renderer);return 1;},onScheduleFiberRoot:()=>{},onCommitFiberRoot:(_id,root)=>{window.__qaFiberRoot=root;},onCommitFiberUnmount:()=>{}};
 });
 obj.page=await context.newPage();
 obj.page.on('pageerror',e=>obj.pageerrors.push(e.stack||e.message));
 obj.page.on('console',msg=>{if(msg.type()==='error')obj.consoleErrors.push(msg.text());});
 return obj;
};

