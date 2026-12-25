'use strict';
const s=require('../independent-codex/session.cjs');
function classify(a,frontend=false){
 s.assert.equal(a.fileDenied.length,a.expectedDenied.files);s.assert.equal(a.tcpDenied.length,a.expectedDenied.tcp);s.assert.equal(a.tlsDenied,a.expectedDenied.tls);
 const self=[],wildcards=[],unknown=[],hosts=['0.0.0.0','::','0000:0000:0000:0000:0000:0000:0000:0000'];
 for(const entry of a.dnsDenied){
  const stack=entry?.callsite||[];
  if(entry.hostKind==='promise-probe-or-non-loopback')self.push(entry);
  else if(entry.hostKind==='probe.invalid'&&stack.some(x=>/registrationFixSelfCheck|registration-fix[\\/]safety\.cjs/.test(x)))self.push(entry);
  else if(frontend&&hosts.includes(entry.hostKind)&&stack.some(x=>/lookupAndListen \(node:net:/.test(x))&&stack.some(x=>/Server\.listen \(node:net:/.test(x))&&stack.some(x=>viteCallsite().pattern.test(x)))wildcards.push(entry);
  else unknown.push(entry);
 }
 s.assert.equal(self.length,2);s.assert.deepEqual(unknown,[]);
 if(frontend)s.assert.deepEqual(wildcards.map(e=>e.hostKind).sort(),hosts.sort());else s.assert.deepEqual(wildcards,[]);
 s.assert.ok(a.tcpAllowed.every(e=>['127.0.0.1','localhost','::1'].includes(e.host)&&s.ports.has(e.port)&&e.port!==5000));
 return {selfCheck:self,wildcardBindProbesDenied:wildcards,unknown,guardUnchanged:true};
}
// Line numbers move with each Vite release: read the probe's position from the installed source, then match it exactly.
function viteCallsite(){
 const file=s.path.join(s.root,'frontend/node_modules/vite/dist/node/chunks/node.js'),lines=s.fs.readFileSync(file,'utf8').split(/\r?\n/);
 const starts=lines.flatMap((x,i)=>x.includes('async function isPortAvailable')?[i]:[]);s.assert.equal(starts.length,1);
 const start=starts[0],listen=start+13;
 return {lines,start,listen,pattern:new RegExp('frontend[\\\\/]node_modules[\\\\/]vite[\\\\/]dist[\\\\/]node[\\\\/]chunks[\\\\/]node\\.js:'+(listen+1)+':10')};
}
module.exports=async()=>{
 await s.caseRun('SAFETY-FINAL-FIX','Unchanged guard; classified deny audit','Match operation, host and exact verified Vite callsite; reject unknowns','Only self-checks and three blocked Vite tryListen wildcard probes',async()=>{
  const {lines,start,listen}=viteCallsite();
  s.assert.ok(lines[start].includes('async function isPortAvailable'));s.assert.ok(lines[start+1].includes('for (const host of wildcardHosts)'));
  s.assert.ok(lines[start+4].includes('function tryListen'));s.assert.ok(lines[listen].trim()==='server.listen(port, host);');
  const actual={backend:classify(s.audit),frontend:classify(s.audit.frontendProcess,true),sourceProof:{file:'frontend/node_modules/vite/dist/node/chunks/node.js',lines:(start+1)+'-'+(listen+1),operation:'blocked listener availability probe, not outbound connection'},browserUnexpected:s.browserEvidence.flatMap(e=>e.blocked)};
  s.observe(actual);s.assert.deepEqual(actual.browserUnexpected,[]);
 });
 await s.caseRun('SAFETY-CLASSIFIER-REJECTS-UNKNOWN','Synthetic audit entries; no network','Try same wildcard host with wrong callsite, wrong host with same callsite, and wrong operation','Classifier rejects each; does not just increase expected count',async()=>{
  const original=s.audit.frontendProcess,entries=original.dnsDenied.slice(original.expectedDenied.dns);
  const bad=[{...entries[0],callsite:['at arbitrarySource.js:1']},{...entries[0],hostKind:'203.0.113.4'},{...entries[0],callsite:entries[0].callsite.map(x=>x.replace('Server.listen','Socket.connect'))}];
  for(const entry of bad)s.assert.throws(()=>classify({...original,dnsDenied:[...original.dnsDenied.slice(0,2),entry,...entries.slice(1)]},true));
  return {rejected:bad.length};
 });
};

