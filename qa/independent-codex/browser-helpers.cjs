'use strict';
const s=require('./session.cjs');
const h={newPage:require('./browser-routing.cjs')};
h.goto=(p,route)=>p.page.goto('http://127.0.0.1:'+s.frontendPort+route);
h.fill=async(p,email='farmer@codex-qa.invalid',password=s.password)=>{
 await h.goto(p,'/login');await p.page.locator('input[name="email"]').fill(email);await p.page.locator('input[name="password"]').fill(password);
};
h.wait=async(p,route)=>{await p.page.waitForURL('**'+route,{timeout:12000});await p.page.waitForTimeout(250);if(route==='/login')await p.page.locator('button[type="submit"]').waitFor();};
h.snapshot=async p=>p.page.evaluate(()=>{
 const raw=localStorage.getItem('nong_tro_ai_user');let user;try{user=JSON.parse(raw);}catch{user=raw;}
 let context=null,stack=[window.__qaFiberRoot?.current],visited=0;
 while(stack.length&&visited++<10000){
  const fiber=stack.pop();if(!fiber)continue;
  const v=fiber.memoizedProps?.value;
  if(v&&typeof v==='object'&&'isLoading'in v&&'token'in v&&typeof v.logout==='function'){
   context={tokenPresent:!!v.token,user:v.user,isLoading:v.isLoading};break;
  }
  if(fiber.child)stack.push(fiber.child);if(fiber.sibling)stack.push(fiber.sibling);
 }
 return {path:location.pathname,tokenPresent:!!localStorage.getItem('nong_tro_ai_token'),user,context};
});
h.seed=async(p,token,user)=>{
 await h.goto(p,'/login');await p.page.evaluate(({token,user})=>{
  localStorage.setItem('nong_tro_ai_token',token);localStorage.setItem('nong_tro_ai_user',typeof user==='string'?user:JSON.stringify(user));
 },{token,user});
};
h.callMe=async p=>p.page.evaluate(async()=>{
 const {default:apiClient}=await import('/src/services/apiClient.js');
 try{const r=await apiClient.get('/auth/me');return {status:r.status,role:r.data.data?.user?.role};}
 catch(e){return {status:e.response?.status,body:e.response?.data,message:e.message};}
});
h.callAdmin=async p=>p.page.evaluate(async()=>{
 const {default:apiClient}=await import('/src/services/apiClient.js');
 try{const r=await apiClient.get('/admin/health');return {status:r.status,body:r.data};}
 catch(e){return {status:e.response?.status,body:e.response?.data};}
});
h.finish=async p=>{
 const id=s.current?.id||'safety';
 let body='';if(!p.page.isClosed())body=(await p.page.locator('body').innerText()).slice(0,1600);
 s.browserEvidence.push({case:id,logs:p.logs,blocked:p.blocked,sockets:p.sockets,pageerrors:p.pageerrors,consoleErrors:p.consoleErrors,finalBody:body});
 if(/^APP02|APP03|QA01/.test(id)&&!p.page.isClosed()){
  s.fs.mkdirSync(s.path.join(s.work,'runtime/screenshots'),{recursive:true});
  await p.page.screenshot({path:s.path.join(s.work,'runtime/screenshots',id+'.png'),fullPage:true});
 }
 await p.context.close();
 if(!p.expectedBlocks&&p.blocked.length){s.cancelled=true;const e=Error('QA_UNEXPECTED_BLOCK '+JSON.stringify(p.blocked));e.code='QA_BLOCKED';throw e;}
};
module.exports=h;

