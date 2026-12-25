import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire, registerHooks } from 'node:module';

const express = createRequire(import.meta.url)('express');
const MINUTE = 60 * 1000;
let instance = 0;
// Lets the memory tests see the private map; the shipped module does not export it.
registerHooks({
  load(url, context, next) {
    const module = next(url, context);
    return url.endsWith('authLimits.js?inspect') ? { ...module, source: `${module.source}\nexport { knownAddresses };` } : module;
  },
});

// Real limits with empty counters, a virtual clock and stand-in controllers: password "ok" signs in, "bad" does not.
const start = async (t) => {
  const limits = await import(`../src/middleware/authLimits.js?unit=${++instance}`);
  const realNow = Date.now;
  let offset = 0;
  Date.now = () => realNow() + offset;
  const calls = { login: 0, register: 0 };
  const signIn = (req, res) => { calls.login++; res.status(req.body.password === 'ok' ? 200 : 401).json({}); };
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.post('/login', limits.loginLimits, signIn);
  app.post('/link', limits.googleLinkLimits, signIn);
  app.post('/register', limits.registerLimits, (req, res) => { calls.register++; res.status(req.body.status ?? 201).json({}); });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { Date.now = realNow; server.close(); });
  const post = async (path, body, ip = '10.0.0.1') => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body),
    });
    return { status: response.status, retryAfter: Number(response.headers.get('retry-after')), headers: response.headers, ...await response.json() };
  };
  const login = (email, password, ip) => post('/login', { email, password }, ip);
  const repeat = async (times, run) => { const all = []; for (let i = 0; i < times; i++) all.push((await run(i)).status); return all; };
  return { calls, post, login, repeat, wait: (ms) => { offset += ms; } };
};
const count = (statuses, status) => statuses.filter((value) => value === status).length;

test('BUG-11: many correct sign-ins in a short time are accepted', async (t) => {
  const s = await start(t);
  assert.equal(count(await s.repeat(20, () => s.login('a@qa.invalid', 'ok')), 200), 20);
});

test('wrong passwords: limited per account whatever the letter case, others on the network continue, opens again', async (t) => {
  const s = await start(t);
  const statuses = await s.repeat(12, (i) => s.login(i % 2 ? 'A@QA.invalid' : 'a@qa.invalid', 'bad'));
  assert.deepEqual([count(statuses, 401), count(statuses, 429), s.calls.login], [10, 2, 10]);
  const refused = await s.login('a@qa.invalid', 'ok');
  assert.equal(refused.status, 429);
  assert.ok(refused.retryAfter > 0 && refused.retryAfter <= 900);
  assert.match(refused.message, /thử lại sau 15 phút\.$/);
  assert.equal([...refused.headers.keys()].some((name) => name.includes('ratelimit')), false);
  assert.equal((await s.login('b@qa.invalid', 'ok')).status, 200);
  s.wait(15 * MINUTE + 1000);
  assert.equal((await s.login('a@qa.invalid', 'ok')).status, 200);
});

test('parallel wrong passwords cannot pass the limit together', async (t) => {
  const s = await start(t);
  const statuses = (await Promise.all(Array.from({ length: 40 }, () => s.login('a@qa.invalid', 'bad')))).map((r) => r.status);
  assert.deepEqual([count(statuses, 401), s.calls.login], [10, 10]);
});

test('attack from many addresses is limited without locking out the owner', async (t) => {
  const s = await start(t);
  assert.equal((await s.login('a@qa.invalid', 'ok', '10.9.9.9')).status, 200);
  const statuses = await s.repeat(60, (i) => s.login('a@qa.invalid', 'bad', `10.1.${i}.1`));
  assert.equal(count(statuses, 401), 50);
  assert.equal((await s.login('a@qa.invalid', 'ok', '10.2.0.1')).status, 429);
  assert.equal((await s.login('a@qa.invalid', 'ok', '10.9.9.9')).status, 200);
});

test('linking Google shares the failures of the password form and ignores an email in the body', async (t) => {
  const s = await start(t);
  const credential = `h.${Buffer.from(JSON.stringify({ email: 'A@qa.invalid' })).toString('base64url')}.s`;
  await s.repeat(6, () => s.login('a@qa.invalid', 'bad'));
  const statuses = await s.repeat(6, (i) => s.post('/link', { credential, password: 'bad', email: `x${i}@qa.invalid` }));
  assert.deepEqual([count(statuses, 401), count(statuses, 429)], [4, 2]);
  for (const broken of [undefined, 1, 'x', 'a.b.c', `a.${Buffer.from('null').toString('base64url')}.c`]) {
    assert.equal((await s.post('/link', { credential: broken, password: 'bad' }, '10.3.0.1')).status, 401);
  }
});

test('BUG-12: one address creates at most 20 accounts per hour, also in parallel', async (t) => {
  const s = await start(t);
  const register = (body, ip) => s.post('/register', body, ip);
  await s.repeat(10, () => register({ status: 400 })); // mistakes do not use up the accounts
  const results = await Promise.all(Array.from({ length: 30 }, () => register({})));
  assert.deepEqual([results.filter((r) => r.status === 201).length, s.calls.register], [20, 30]);
  const refused = results.find((r) => r.status === 429);
  assert.ok(refused.retryAfter > 0 && refused.retryAfter <= 3600);
  assert.match(refused.message, /yêu cầu đăng ký, vui lòng thử lại sau 60 phút\.$/);
  assert.equal((await register({}, '10.0.0.2')).status, 201);
  s.wait(60 * MINUTE + 1000);
  assert.equal((await register({})).status, 201);
});

test('every registration request counts towards 60 per hour, every sign-in towards 100 per 15 minutes', async (t) => {
  const s = await start(t);
  assert.equal(count(await s.repeat(62, () => s.post('/register', { status: 409 })), 409), 60);
  assert.equal(count(await s.repeat(102, () => s.login('a@qa.invalid', 'ok')), 200), 100);
});

test('an address known for one account keeps every other limit and gives nothing to another account', async (t) => {
  const s = await start(t);
  const home = '10.9.9.9';
  assert.equal((await s.login('a@qa.invalid', 'ok', home)).status, 200);
  await s.login('b@qa.invalid', 'bad', home); // a failure must not make the address known
  for (let i = 0; i < 100; i++) await s.login(i % 2 ? 'a@qa.invalid' : 'b@qa.invalid', 'bad', `10.1.${i}.1`);
  assert.equal((await s.login('b@qa.invalid', 'ok', home)).status, 429);
  assert.equal((await s.login('a@qa.invalid', 'ok', '10.2.0.1')).status, 429);
  // Known address: the password is still checked, 10 failures per account and 30 per address still apply.
  assert.deepEqual((await s.repeat(11, () => s.login('a@qa.invalid', 'bad', home))).slice(-2), [401, 429]);
  const others = await s.repeat(40, (i) => s.login(`c${i}@qa.invalid`, 'bad', home));
  assert.equal(count(others, 401), 19); // 30 minus 10 for "a" and 1 for "b"
  assert.equal((await s.login('a@qa.invalid', 'ok', home)).status, 429);
  s.wait(15 * MINUTE + 1000);
  assert.equal(count(await s.repeat(102, () => s.login('a@qa.invalid', 'ok', home)), 200), 100);
});

test('counters are removed after they expire but never while they are in force; old known addresses are removed', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 0, 1) });
  const { knownAddresses, loginLimits } = await import('../src/middleware/authLimits.js?inspect');
  // Runs the real middleware chain; `status` is what the controller would answer, null means the client left first.
  const attempt = async (email, ip, status) => {
    const req = { ip, body: { email }, headers: {}, app: { get: () => false }, socket: {} };
    const res = Object.assign(new EventEmitter(), { statusCode: 200, headersSent: false, set() { return this; }, json() { return this; } });
    res.status = (code) => { res.statusCode = code; return res; };
    let reached = 0;
    for (const middleware of loginLimits) {
      reached = 0;
      await middleware(req, res, () => { reached = 1; });
      if (!reached) break;
    }
    if (reached && status !== null) res.statusCode = status;
    if (status !== null) res.emit('finish');
    res.emit('close');
    await new Promise(setImmediate);
    return { status: reached ? status : res.statusCode, account: req.loginAccount };
  };
  const [, total, failures, pair, account] = loginLimits;

  t.mock.timers.tick(14 * MINUTE); // start just before the library's clean-up, the worst moment
  const { account: a } = await attempt('a@qa.invalid', '10.0.0.1', 401);
  for (let i = 0; i < 9; i++) await attempt('a@qa.invalid', '10.0.0.1', i % 2 ? 401 : null); // leaving early counts too
  t.mock.timers.tick(14 * MINUTE); // one clean-up has run
  assert.equal((await pair.getKey(`10.0.0.1 ${a}`)).totalHits, 10);
  assert.equal((await attempt('a@qa.invalid', '10.0.0.1', 200)).status, 429);
  t.mock.timers.tick(MINUTE + 1000);
  assert.equal((await attempt('a@qa.invalid', '10.0.0.1', 200)).status, 200);

  const unknown = [];
  for (let i = 0; i < 300; i++) unknown.push([`10.3.${i % 250}.${i >> 8}`, (await attempt(`none${i}@qa.invalid`, `10.3.${i % 250}.${i >> 8}`, 401)).account]);
  t.mock.timers.tick(15 * MINUTE); t.mock.timers.tick(15 * MINUTE);
  for (const [ip, id] of unknown) {
    const left = await Promise.all([total.getKey(ip), failures.getKey(ip), pair.getKey(`${ip} ${id}`), account.getKey(id)]);
    assert.deepEqual(left, [undefined, undefined, undefined, undefined]);
  }

  assert.equal(knownAddresses.size, 1, 'only successful sign-ins are remembered');
  t.mock.timers.tick(30 * 24 * 60 * MINUTE);
  await attempt('b@qa.invalid', '10.0.0.2', 200);
  assert.equal(knownAddresses.size, 1, 'the address of "a" expired and must be gone');
});
