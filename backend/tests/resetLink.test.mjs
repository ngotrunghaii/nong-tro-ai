import test from 'node:test';
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

// Use only in the isolated Node test process. No connection to MongoDB or SMTP.
for (const key of Object.keys(process.env)) {
  if (/^(EMAIL_|SMTP_|FRONTEND_UR|DOTENV_)/.test(key)) delete process.env[key];
}
Object.assign(process.env, {
  EMAIL_HOST:'smtp.invalid', EMAIL_PORT:'2525', EMAIL_USER:'qa@example.invalid',
  EMAIL_PASS:randomBytes(12).toString('hex'), EMAIL_FROM:'qa@example.invalid',
});
const mocks = new Map([
  ['../models/User.js', 'export default {}'],
  ['../utils/generateToken.js', 'export default null'],
  ['../services/cloudinaryService.js', 'export const uploadImageBuffer = null, deleteImageByPublicId = null'],
  ['../services/smsService.js', 'export const sendSms = null, normalizeVietnamPhone = null'],
  ['nodemailer', 'export default {}'],
]);
const hook = registerHooks({
  resolve(name, context, next) {
    if (!mocks.has(name)) return next(name, context);
    return {shortCircuit:true, url:'data:text/javascript,' + encodeURIComponent(mocks.get(name) + ';/*' + name + '*/')};
  },
});
const {default: User} = await import('../models/User.js');
const {default: mailer} = await import('nodemailer');
const {forgotPassword} = await import('../src/controllers/authController.js');
hook.deregister();

const site = 'https://www.nongtroai.id.vn';
async function request(url, mode = 'production', options = {}) {
  process.env.NODE_ENV = mode;
  if (url === undefined) delete process.env.FRONTEND_URL;
  else process.env.FRONTEND_URL = url;
  process.env.FRONTEND_UR = 'https://typo.invalid';
  const email = 'reset@example.invalid';
  const fake = randomBytes(32).toString('hex');
  let mail, issued = false, active = false;
  const logs = [];
  const user = { _id:'qa', email, fullName:'QA',
    createPasswordResetToken() { issued = true; this.resetPasswordToken = 'qa-hash'; return fake; },
    async save() {},
  };
  User.findOne = async () => options.unknown ? null : user;
  User.updateOne = async (_, update) => { active = update.$set?.resetPasswordState === 'active'; };
  mailer.createTransport = () => ({ async sendMail(message) {
    if (options.fail) throw new Error('Provider ' + email + ' ' + fake);
    mail = message;
  }});
  const res = {status(n){this.code=n; return this;},json(data){this.body=data;}};
  const log = console.error;
  console.error = (...args) => logs.push(args);
  try {
    await forgotPassword({
      body:{email,frontendUrl:'https://untrusted.invalid'},
      headers:{host:'untrusted.invalid','x-forwarded-host':'untrusted.invalid'},
    }, res, err => { throw err; });
  } finally { console.error = log; }
  const visible = JSON.stringify([res,logs]);
  assert.ok(![fake,email,'qa-hash','untrusted.invalid','Provider'].some(x => visible.includes(x)));
  assert.equal(res.code,200);
  assert.equal(res.body.success,true);
  assert.deepEqual(res.body.data,{});
  const href = mail?.html.match(/href="([^"]+)"/)?.[1];
  return {mail,href,issued,active,logs,body:res.body,expectedPath:'/reset-password/' + fake};
}

for (const [name,config,mode,origin] of [
  ['configured frontend',site,'production',site],
  ['trailing slash',site + '/','production',site],
  ['alternate HTTPS origin and port','https://qa.invalid:8443///','production','https://qa.invalid:8443'],
  ['local fallback',undefined,'development','http://localhost:5173'],
  ['local explicit URL','http://127.0.0.1:4173/','development','http://127.0.0.1:4173'],
]) {
  test(name + ' applies to the HTML button, visible link and plain text', async () => {
    const {mail, href, expectedPath, issued, active} = await request(config,mode);
    assert.ok(issued && active);
    assert.ok(href === origin + expectedPath, 'Wrong origin or reset path');
    assert.equal(mail.html.split(href).length,3);
    assert.ok(mail.text.split('\n').includes(href));
    assert.ok(!mail.html.includes('untrusted.invalid') && !mail.text.includes('typo.invalid'));
  });
}

test('Production never issues or mails a link with a missing or invalid frontend', async () => {
  const generic = await request(site, 'production', {unknown:true});
  for (const config of [undefined,'','  ','not-a-url','ftp://qa.invalid','http://qa.invalid',
    'https://qa.invalid/path','https://qa.invalid?url=other','https://qa.invalid#fragment',
    'https://user@qa.invalid','https://qa.invalid:99999','https://localhost:5173',
    'https://local.localhost.','https://127.0.0.1','https://127.1','https://[::1]',
    'https://[::ffff:127.0.0.1]','http://localhost:5173']) {
    const result = await request(config);
    assert.ok(!result.mail && !result.issued && !result.active);
    assert.deepEqual(result.body, generic.body);
  }
});

test('Missing SMTP settings are reported as ECONFIG without details', async () => {
  const saved = process.env.EMAIL_PASS, logs = [], log = console.error;
  delete process.env.EMAIL_PASS;
  console.error = (...args) => logs.push(args);
  let result;
  try { result = await request(site); } finally { console.error = log; process.env.EMAIL_PASS = saved; }
  assert.ok(result.issued && !result.active && !result.mail);
  assert.deepEqual(result.logs, [['Reset email send/activation failed', { code: 'ECONFIG' }]]);
});

test('Transport failure is private, non-enumerating and does not activate a reset', async () => {
  const failure = await request(site,'production',{fail:true});
  const unknown = await request(site,'production',{unknown:true});
  const delivered = await request(site);
  assert.ok(failure.issued && !failure.active && !failure.mail);
  assert.deepEqual(failure.body,unknown.body);
  assert.deepEqual(failure.body,delivered.body);
});
