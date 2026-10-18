'use strict';
// Native SMTP fixture. Nodemailer composes, authenticates and sends every message itself.
const net = require('node:net');
const { registerHooks } = require('node:module');
const { pathToFileURL } = require('node:url');
function decodeQuotedPrintable(text) {
  const bytes=[];text=text.replace(/=\r?\n/g,'');
  for(let i=0;i<text.length;i++){if(text[i]==='='&&/^[0-9a-f]{2}$/i.test(text.slice(i+1,i+3))){bytes.push(parseInt(text.slice(i+1,i+3),16));i+=2;}else bytes.push(text.charCodeAt(i)&255);}
  return Buffer.from(bytes).toString('utf8');
}
function decodeWord(text) {
  return text.replace(/\?=\s+=\?/g,'?==?').replace(/=\?utf-8\?([bq])\?([^?]*)\?=/gi,(_,type,data)=>type.toLowerCase()==='b'?Buffer.from(data,'base64').toString('utf8'):decodeQuotedPrintable(data.replaceAll('_',' ')));
}
function parseMessage(raw, recipients) {
  const split=raw.indexOf('\r\n\r\n'),headers=raw.slice(0,split).replace(/\r\n[ \t]+/g,' '),body=raw.slice(split+4);
  const boundary=/boundary="?([^";\r\n]+)/i.exec(headers)?.[1];
  const parts=boundary?body.split('--'+boundary).slice(1,-1):['\r\n'+headers+'\r\n\r\n'+body];
  const mail={to:recipients[0],subject:decodeWord(/^subject:\s*(.*)$/im.exec(headers)?.[1]||''),text:'',html:''};
  for(let part of parts){part=part.replace(/^\r\n/,'');const pos=part.indexOf('\r\n\r\n');if(pos<0)continue;const h=part.slice(0,pos),b=part.slice(pos+4).replace(/\r\n$/,'');const decoded=/quoted-printable/i.test(h)?decodeQuotedPrintable(b):/base64/i.test(h)?Buffer.from(b.replace(/\s/g,''),'base64').toString('utf8'):b;
    if(/content-type:\s*text\/plain/i.test(h))mail.text=decoded;
    if(/content-type:\s*text\/html/i.test(h))mail.html=decoded;
  }
  return mail;
}
exports.create = s => {
  let server,realMailer,sequence=0,closedPort;const plans=new Map(),sockets=new Set();
  const state={port:null,plans,sockets,events:[],rawLogs:[],native:true};
  const record=(plan,event,detail={})=>state.events.push({case:plan?.case,event,...detail});
  const redactText=text=>{for(const secret of [...(s.qaTokens||[]),s.password,'qa-synthetic-password','smtp-round2-secret'])if(secret)text=text.replaceAll(secret,'[synthetic redacted]');return text;};
  for(const level of ['log','error','warn']){const original=console[level];console[level]=(...args)=>{const text=args.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');state.rawLogs.push({case:s.current?.id,level,text});original.call(console,redactText(text));};}
  async function acceptData(connection,raw) {
    const p=connection.plan;if(!p){connection.socket.end('550 Unknown QA transaction\r\n');return;}
    const mail=parseMessage(raw,connection.recipients);p.wireMail=mail;record(p,'DATA',{recipientCount:connection.recipients.length,bytes:Buffer.byteLength(raw),authenticated:connection.authenticated});
    const tokens=[...mail.text.matchAll(/\/reset-password\/([a-f0-9]{64})/g)].map(x=>x[1]);for(const token of tokens)s.qaTokens.add(token);
    if(p.mode==='pause-failure'){s.mailGate.mail=p.options;s.mailGate.entered.release();await s.mailGate.promise;}
    if(p.gate){p.seen?.release();await p.gate.promise;}
    if(p.dbFailUpdates && p.failAt !== 'rcpt') await failUpdates(p);
    if(p.mode==='failure-cleanup-db-fail')await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['update'],errorCode:2}});
    if(['failure','pause-failure','failure-cleanup-db-fail','data-reject','secret-error'].includes(p.mode)){
      p.attempt.accepted=false;let detail='QA_SMTP_FAILURE';
      if(p.mode==='secret-error')detail+=' '+tokens[0]+' '+s.password+' qa-synthetic-password '+mail.to+' '+require('node:crypto').createHash('sha256').update(tokens[0]).digest('hex')+' '+process.env.FRONTEND_URL+'/reset-password/'+tokens[0]+' MIME-SECRET-MARKER';
      connection.socket.write('550 5.7.1 '+detail+'\r\n');return;
    }
    if(p.mode==='lost-ack'){p.attempt.accepted=false;p.deliveryUncertain=true;connection.socket.destroy();return;}
    p.attempt.accepted=true;s.mailbox.push(mail);connection.socket.write('250 2.0.0 queued QA\r\n');
  }
  async function failUpdates(plan) {
    await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:plan.dbFailUpdates},data:{failCommands:['update'],...(plan.writeConcernError ? {writeConcernError:{code:64,errmsg:'QA_DB_ACK_MARKER'}} : {errorCode:2})}});
    record(plan,'DB_FAILPOINT',{updates:plan.dbFailUpdates,at:plan.failAt||'after-DATA'});
  }
  function handle(socket) {
    socket.setNoDelay(true);sockets.add(socket);const c={socket,buffer:'',data:false,recipients:[],authenticated:false,busy:false};socket.setEncoding('latin1');socket.on('error',()=>{});socket.on('close',()=>sockets.delete(socket));socket.write('220 qa-loopback.invalid ESMTP\r\n');
    async function drain(){if(c.busy)return;c.busy=true;try{while(true){if(c.data){const end=c.buffer.indexOf('\r\n.\r\n');if(end<0)break;const raw=c.buffer.slice(0,end).replace(/(^|\r\n)\.\./g,'$1.');c.buffer=c.buffer.slice(end+5);c.data=false;await acceptData(c,raw);continue;}const end=c.buffer.indexOf('\r\n');if(end<0)break;const line=c.buffer.slice(0,end);c.buffer=c.buffer.slice(end+2);const [command,...rest]=line.split(' ');const arg=rest.join(' ');
      if(command==='EHLO'||command==='HELO'){const id=/^qa-([0-9]+)\.invalid$/.exec(arg)?.[1];c.plan=plans.get(Number(id));record(c.plan,'EHLO');if(c.plan?.mode==='timeout')continue;socket.write('250-qa-loopback.invalid\r\n250-AUTH PLAIN\r\n250 SIZE 1048576\r\n');}
      else if(command==='AUTH'){const decoded=Buffer.from(arg.split(' ').at(-1),'base64').toString().split('\0');c.authenticated=decoded[1]==='qa-synthetic-user'&&decoded[2]==='qa-synthetic-password';record(c.plan,'AUTH',{valid:c.authenticated});socket.write(c.plan?.mode==='auth-reject'||!c.authenticated?'535 5.7.8 QA auth rejected\r\n':'235 2.7.0 authenticated\r\n');}
      else if(command==='MAIL'){c.from=/<([^>]*)>/.exec(arg)?.[1];record(c.plan,'MAIL',{senderValid:c.from==='qa@codex-qa.invalid'});socket.write(c.plan?.mode==='mail-reject'?'550 5.1.0 sender rejected\r\n':'250 sender OK\r\n');}
      else if(command==='RCPT'){if(c.plan?.failAt==='rcpt'&&c.plan.dbFailUpdates)await failUpdates(c.plan);const address=/<([^>]*)>/.exec(arg)?.[1]||'';if(c.plan)(c.plan.rcptAttempts??=[]).push(address);if(c.plan?.mode==='rcpt-reject'||/\s|[\r\n]/.test(address)||!address.endsWith('.invalid'))socket.write('550 5.1.1 recipient rejected\r\n');else{c.recipients.push(address);socket.write('250 recipient OK\r\n');}}
      else if(command==='DATA'){c.data=true;socket.write('354 End with dot\r\n');}
      else if(command==='QUIT'){socket.end('221 bye\r\n');}
      else if(command==='RSET'||command==='NOOP')socket.write('250 OK\r\n');
      else socket.write('500 Unsupported QA SMTP command\r\n');
    }}catch(e){record(c.plan,'FIXTURE_ERROR',{message:e.message});socket.destroy();}finally{c.busy=false;}}
    socket.on('data',chunk=>{c.buffer+=chunk;void drain();});
  }
  state.install=async()=>{
    const module=await import(pathToFileURL(s.path.join(s.root,'backend/node_modules/nodemailer/dist/esm/nodemailer.js')).href);realMailer=module.default;
    server=net.createServer(handle);await new Promise(r=>server.listen(0,'127.0.0.1',r));state.port=server.address().port;s.ports.add(state.port);
    const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));closedPort=probe.address().port;await new Promise(r=>probe.close(r));s.ports.add(closedPort);
    Object.assign(process.env,{EMAIL_HOST:'127.0.0.1',EMAIL_PORT:String(state.port),EMAIL_USER:'qa-synthetic-user',EMAIL_PASS:'qa-synthetic-password',EMAIL_FROM:'qa@codex-qa.invalid'});
    globalThis.__qaRealSmtp={createTransport(options){
      s.assert.equal(options.host,'127.0.0.1');s.assert.equal(Number(options.port),state.port);s.assert.equal(options.secure,false);
      const plan={id:++sequence,case:s.current?.id,mode:s.mailMode||'capture',...s.nextSmtpPlan};s.mailMode=null;s.nextSmtpPlan=null;plans.set(plan.id,plan);s.mailTransportCalls++;
      const transport=realMailer.createTransport({...options,name:'qa-'+plan.id+'.invalid',port:plan.mode==='connection-error'?closedPort:options.port,connectionTimeout:500,greetingTimeout:500,socketTimeout:plan.mode==='timeout'?500:10000,logger:false,debug:false});
      const send=transport.sendMail.bind(transport);
      transport.sendMail=function(options,...args){plan.options=options;for(const token of [...(options.text||'').matchAll(/\/reset-password\/([a-f0-9]{64})/g)])s.qaTokens.add(token[1]);plan.attempt={case:plan.case,to:options.to,mode:plan.mode,accepted:false};s.mailAttempts.push(plan.attempt);record(plan,'SENDMAIL',{realImplementation:true});
        const promise=send(options,...args);if(!promise?.then)return promise;
        return promise.then(info=>{plan.info={accepted:info.accepted,rejected:info.rejected};return info;},error=>{plan.error={name:error.name,code:error.code,responseCode:error.responseCode};throw error;});
      };return transport;
    }};
    registerHooks({resolve(spec,ctx,next){if(spec==='nodemailer'&&ctx.parentURL?.endsWith('/services/emailService.js'))return {url:'qa:real-smtp-nodemailer',shortCircuit:true};return next(spec,ctx);},load(url,ctx,next){if(url==='qa:real-smtp-nodemailer')return {format:'module',shortCircuit:true,source:'export default globalThis.__qaRealSmtp;'};return next(url,ctx);}});
    record(null,'LISTEN',{host:'127.0.0.1',port:state.port,nodemailer:s.br('nodemailer/package.json').version,shortFixtureTimeoutMs:500});
  };
  state.stop=async()=>{for(const socket of sockets)socket.destroy();if(server?.listening)await new Promise(r=>server.close(r));};
  return state;
};
