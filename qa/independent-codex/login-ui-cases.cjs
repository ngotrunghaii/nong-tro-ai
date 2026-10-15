'use strict';
const s=require('./session.cjs'),h=require('./browser-helpers.cjs');
module.exports=async function loginUiCases(){
 for(const role of ['farmer','admin'])await s.caseRun('UI-LOGIN-RELOAD-'+role.toUpperCase(),
  'active '+role+' QA; actual auth; ancillary contract mocks only',
  'Form login, inspect screen; true reload; open root; explicit real /me',
  'correct route, healthy screen, persisted real token, backend /me200',async()=>{
   s.freshWindow();const p=await h.newPage();try{
    await h.fill(p,role+'@codex-qa.invalid');await p.page.locator('button[type="submit"]').click();
    const target=role==='admin'?'/admin':'/overview';await h.wait(p,target);
    const heading=role==='admin'?'Tổng quan quản trị':'Tổng quan';
    const mainHeading=p.page.getByRole('heading',{name:role==='admin'?'Tổng quan quản trị':/Tổng quan.*canh tác hôm nay/,exact:role==='admin'});await mainHeading.waitFor();
    const screen=await p.page.locator('body').innerText();
    s.assert.ok(screen.includes(heading));s.assert.ok(!screen.includes('Đã xảy ra sự cố hiển thị'));
    const initial=await h.snapshot(p);s.assert.equal(initial.context?.user.role,role);
    await p.page.reload();await h.wait(p,target);await mainHeading.waitFor();
    const reload=await h.snapshot(p);s.assert.equal(reload.tokenPresent,true);s.assert.equal(reload.context?.user.role,role);
    await h.goto(p,'/');await h.wait(p,target);await mainHeading.waitFor();
    const root=await h.snapshot(p),automaticMe=p.logs.filter(l=>l.path==='/api/auth/me').length;
    const verify=await h.callMe(p);s.assert.equal(verify.status,200);s.assert.equal(verify.role,role);
    s.assert.equal(p.pageerrors.length,0);
    const actual={target,headingPresent:true,initial,reload,root,automaticMe,explicitRealMe:verify,ancillaryBusinessNotTested:true};
    s.observe(actual);return actual;
   }finally{await h.finish(p);}
  });
 for(const [id,email,password,status]of [
  ['UI-WRONG-PASSWORD','farmer@codex-qa.invalid','wrong',401],
  ['UI-NONEXISTENT','missing@codex-qa.invalid',s.password,401],
  ['UI-LOCKED-LOGIN','locked@codex-qa.invalid',s.password,401]
 ])await s.caseRun(id,'real QA backend','Form submit and observe banner/button','HTTP'+status+' shown; loading ends',async()=>{
  s.freshWindow();const p=await h.newPage();try{
   await h.fill(p,email,password);const button=p.page.locator('button[type="submit"]');await button.click();
   await p.page.locator('.bg-red-50').waitFor();
   const actual={status:p.logs.find(l=>l.path==='/api/auth/login')?.status,message:await p.page.locator('.bg-red-50').innerText(),buttonEnabled:await button.isEnabled(),snapshot:await h.snapshot(p)};
   s.observe(actual);s.assert.equal(actual.status,status);s.assert.equal(actual.message,'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc liên hệ hỗ trợ.');s.assert.equal(actual.buttonEnabled,true);return actual;
  }finally{await h.finish(p);}
 });
 for(const field of ['email','password'])await s.caseRun('UI-MISSING-'+field.toUpperCase(),'one blank field',
  'Fill other field; submit','local validation banner; no login request',async()=>{
   const p=await h.newPage();try{
    await h.fill(p,field==='email'?'':'farmer@codex-qa.invalid',field==='password'?'':s.password);
    await p.page.locator('button[type="submit"]').click();await p.page.locator('.bg-red-50').waitFor();
    const actual={message:await p.page.locator('.bg-red-50').innerText(),requests:p.logs.filter(l=>l.path==='/api/auth/login').length};
    s.observe(actual);s.assert.equal(actual.requests,0);return actual;
   }finally{await h.finish(p);}
  });
 await s.caseRun('UI-EMAIL-FORMAT','invalid-email string in HTML email input',
  'Fill malformed email, submit, inspect validity and requests',
  'native validation rejects; no login request',async()=>{
   const p=await h.newPage();try{
    await h.fill(p,'invalid-email');await p.page.locator('button[type="submit"]').click();
    const valid=await p.page.locator('input[name="email"]').evaluate(e=>e.validity.valid);
    const actual={nativeValid:valid,requests:p.logs.filter(l=>l.path==='/api/auth/login').length};
    s.observe(actual);s.assert.equal(valid,false);s.assert.equal(actual.requests,0);return actual;
   }finally{await h.finish(p);}
  });
};

