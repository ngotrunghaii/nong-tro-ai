'use strict';
const s=require('../independent-codex/session.cjs'),api=require('./api-cases.cjs').helpers,h=require('../independent-codex/browser-helpers.cjs'),{expect}=s.qr('@playwright/test');
module.exports=async()=>{
 const {ui,fill,success}=require('./browser-cases.cjs').helpers;
 await ui('UI-RESET-OWN-SESSION-NEW-LOGIN','reset','Reset current signed-in account; real /me rejects old JWT and clears UI session; new credential logs in through UI and /me200',async(p,f)=>{
  await p.page.evaluate(({user,token})=>{const stack=[window.__qaFiberRoot?.current];while(stack.length){const n=stack.pop();if(!n)continue;const v=n.memoizedProps?.value;if(v&&typeof v.login==='function'&&typeof v.logout==='function'){v.login(user,token);return;}if(n.child)stack.push(n.child);if(n.sibling)stack.push(n.sibling);}throw Error('QA_CONTEXT_UNAVAILABLE');},{user:f.sessionUser,token:f.token});
  await expect.poll(async()=>(await h.snapshot(p)).context?.tokenPresent).toBe(true);
  await fill(p,'reset',f);await p.page.locator('button[type=submit]').click();await success(p,'reset');
  const rejected=await p.page.evaluate(async()=>{const {default:client}=await import('/src/services/apiClient.js');try{const r=await client.get('/auth/me');return {status:r.status};}catch(e){return {status:e.response?.status,code:e.response?.data?.code};}});
  s.assert.deepEqual(rejected,{status:401,code:'SESSION_INVALID'});await expect.poll(async()=>(await h.snapshot(p)).context?.tokenPresent).toBe(false);const cleared=await h.snapshot(p);s.assert.equal(cleared.tokenPresent,false);
  await p.page.getByRole('link',{name:'Quay l\u1ea1i \u0110\u0103ng nh\u1eadp',exact:true}).click();await expect(p.page.getByRole('heading',{name:'\u0110\u0103ng nh\u1eadp N\u00f4ng Tr\u1ee3 AI'})).toBeVisible();
  await p.page.locator('input[name=email]').fill(f.email);await p.page.locator('input[name=password]').fill(api.newPassword);await p.page.locator('button[type=submit]').click();await expect(p.page).toHaveURL('http://127.0.0.1:'+s.frontendPort+'/overview',{timeout:12000});
  await expect(p.page.getByRole('heading',{name:"Tổng quan canh tác hôm nay",exact:true})).toBeVisible();const final=await h.snapshot(p);s.assert.equal(final.context.user._id,String(f.user._id));s.assert.equal(final.context.tokenPresent,true);
  const profile=await h.callMe(p);s.assert.equal(profile.status,200);const doc=await s.User.findById(f.user._id);s.assert.equal(doc.authVersion,1);s.assert.equal(await doc.matchPassword(api.newPassword),true);s.assert.equal(await doc.matchPassword(f.password),false);s.observe({rejected,cleared,final,version:doc.authVersion,newMe:profile.status,newPasswordMatches:true,oldPasswordMatches:false});
 });
};
