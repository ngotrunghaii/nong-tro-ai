'use strict';
const s=require('../independent-codex/session.cjs'),a=require('./additional.cjs').helpers,h=require('../independent-codex/browser-helpers.cjs'),{expect}=s.qr('@playwright/test');
async function spa(p,url){await p.page.evaluate(url=>{history.pushState({},'',url);dispatchEvent(new PopStateEvent('popstate'));},url);}
module.exports=async()=>{
 await a.run('AVATAR-FORGED-FIXTURE-DECODE-CONTROL','Chromium rejects all three signature-only forged images; genuine fixture control covered by historical dimension test',async()=>{
  const ctx=await s.browser.newContext({serviceWorkers:'block'});await ctx.route('**',r=>r.abort('blockedbyclient'));const page=await ctx.newPage();
  try{const items=[['PNG',Buffer.concat([Buffer.from([137,80,78,71]),Buffer.from('<script>not an image</script>')]),'image/png'],['JPEG',Buffer.concat([Buffer.from([255,216,255]),Buffer.from('not a JPEG body')]),'image/jpeg'],['WEBP',Buffer.from('RIFFxxxxWEBP<script>not an image</script>'),'image/webp']];const decoded=[];
   for(const [format,buf,mime]of items){const result=await page.evaluate(src=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve({decoded:true,width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>resolve({decoded:false});img.src=src;}),'data:'+mime+';base64,'+buf.toString('base64'));decoded.push({format,...result});}
   s.observe({decoded});s.assert.ok(decoded.every(x=>x.decoded===false));
  }finally{await ctx.close();}
 });
 for(const mode of ['real','db500'])await a.browser('UI-PROFILE-UNMOUNT-A-B-PENDING-'+mode,'B form in remounted component is pending before old A completes; A cannot unlock B, toast, navigate or overwrite context; B finishes DB+UI',async(p,userA)=>{
  const aGate=p.options.gate,bGate=a.latch();try{
   await a.fill(p,'Old A remounted');await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.profileLogs[0]?.backendCompleted).toBe(true);
   await spa(p,'/change-password');await expect(p.page.locator('input[name=fullName]')).toHaveCount(0);await expect(p.page.getByRole('heading',{name:'Đổi mật khẩu',exact:true})).toBeVisible();
   const b=await s.createTestUser({fullName:'Remounted B'});await a.loginContext(p,b);await spa(p,'/profile');await expect(p.page.getByRole('heading',{name:'Hồ sơ cá nhân',exact:true})).toBeVisible();await a.edit(p);p.options.gate=bGate;await a.fill(p,'B final persisted');await p.page.locator('button[type=submit]').click();await expect.poll(()=>p.profileLogs[1]?.backendCompleted).toBe(true);await expect(p.page.locator('button[type=submit]')).toBeDisabled();
   aGate.release();await a.settled(p,1);const snapshot=await a.cleanSession(p,b);await expect(p.page.locator('button[type=submit]')).toBeDisabled();s.assert.equal(p.profileLogs[1].pending,true);s.assert.deepEqual(await p.page.locator('[role=status]:not(.sr-only)').allTextContents(),[]);await p.page.locator('form').evaluate(f=>f.requestSubmit());s.assert.equal(p.profileLogs.length,2);
   bGate.release();await a.settled(p,2);await expect(p.page.locator('form')).toHaveCount(0);await expect(p.page.getByText('B final persisted').first()).toBeVisible();const after=await a.state(b);s.observe({mode,bPendingAtACompletion:true,requests:p.profileLogs.length,aStatus:p.profileLogs[0].backendStatus,bStatus:p.profileLogs[1].backendStatus,snapshot,bAfter:after,finalSnapshot:await h.snapshot(p),handlerSettled:await p.page.evaluate(()=>window.__qaProfileSettled)});s.assert.equal(after.fullName,'B final persisted');s.assert.equal((await a.state(userA)).fullName,mode==='real'?'Old A remounted':userA.fullName);s.assert.equal(p.profileLogs[1].backendStatus,200);
  }finally{aGate.release();bGate.release();}
 },{gate:a.latch(),mode});
};
