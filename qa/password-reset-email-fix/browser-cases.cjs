'use strict';
const s = require('../independent-codex/session.cjs'), h = require('../independent-codex/browser-helpers.cjs'), api = require('./api-cases.cjs').helpers, { expect } = s.qr('@playwright/test');
const front = () => `http://127.0.0.1:${s.frontendPort}`, back = () => `http://127.0.0.1:${s.backendPort}`;
const latch = () => { let release; const promise = new Promise(r => release = r); return { promise, release }; };

async function page(options = {}) {
  const p = await h.newPage();
  p.options = options;
  p.recoveryLogs = [];
  p.page.setDefaultTimeout(7000);
  await p.context.route('**', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === front() && (url.pathname === '/forgot-password' || url.pathname === '/reset-password' || url.pathname.startsWith('/reset-password/'))) return route.continue();
    const recovery = req.method() === 'POST' && (url.pathname === '/api/auth/forgot-password' || url.pathname.startsWith('/api/auth/reset-password/'));
    if (url.origin === back() && require('../notify-mount.cjs').list.includes(req.method() + ' ' + url.pathname)) return route.fallback();
    if (url.origin === back() && !recovery && !['POST /api/auth/login', 'GET /api/auth/me', 'GET /api/dashboard/overview', 'GET /api/weather/overview'].includes(req.method() + ' ' + url.pathname)) {
      p.blocked.push({ path: s.cleanPath(url.pathname), method: req.method(), reason: 'recovery-scope-denied' });
      return route.abort('blockedbyclient');
    }
    if (url.origin !== back() || !recovery) return route.fallback();
    const mode = options.mode; options.mode = null;
    const log = { method: 'POST', path: s.cleanPath(url.pathname), pending: true, mode: mode || 'real' };
    p.logs.push(log);
    p.recoveryLogs.push(log);
    if (mode === 'network-before') { log.pending = false; log.failure = 'before-forward'; return route.abort('failed'); }
    if (mode === 'db500') await s.mongoose.connection.db.admin().command({ configureFailPoint: 'failCommand', mode: { times: 1 }, data: { failCommands: ['update'], errorCode: 2 } });
    if (mode === 'email500') s.mailMode = 'failure';
    const mail = s.mailTicket();
    const response = await fetch(url.href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-qa-mail': mail.id, ...(req.headers().authorization ? { Authorization: req.headers().authorization } : {}) },
      body: req.postDataBuffer(),
      redirect: 'error'
    });
    const text = await response.text();
    await mail.done();
    log.backendStatus = response.status;
    log.body = s.redact(JSON.parse(text));
    log.backendCompleted = true;
    if (options.gate) await options.gate.promise;
    if (mode === 'network-after') { log.pending = false; log.failure = 'response-lost-after-commit'; return route.abort('failed'); }
    log.pending = false;
    try {
      await route.fulfill({ status: response.status, contentType: 'application/json', body: text });
    } catch (error) {
      log.deliveryError = s.redact(error.message);
    }
  });
  return p;
}

async function fill(p, flow, f, password = api.newPassword, confirm = password) {
  if (flow === 'forgot') return p.page.locator('input[name=email]').fill(f.email);
  await p.page.locator('input[name=newPassword]').fill(password);
  await p.page.locator('input[name=confirmPassword]').fill(confirm);
}

async function success(p, flow) {
  await expect(p.page.getByRole('heading', { name: flow === 'forgot' ? 'Kiểm tra email của bạn' : 'Thành công!', exact: true })).toBeVisible();
}

async function finish(p) {
  await expect.poll(async () => (await p.page.locator('body').innerText()).length).toBeGreaterThan(50);
  const body = await p.page.locator('body').innerText(), snapshot = await h.snapshot(p);
  const rel = s.path.relative(s.root,s.work).replaceAll('\\','/') + '/runtime/screenshots/' + s.current.id + '.png';
  const fullRel = s.path.join(s.root, rel);
  s.fs.mkdirSync(s.path.dirname(fullRel), { recursive: true });
  await p.page.screenshot({ path: fullRel, fullPage: true });
  s.browserEvidence.push(s.redact({ case: s.current.id, url: s.cleanPath(p.page.url()), body, snapshot, logs: p.logs, blocked: p.blocked, pageerrors: p.pageerrors, consoleErrors: p.consoleErrors, screenshot: rel, formScreenshot: p.formScreenshot || null }));
  await p.context.close();
  s.assert.deepEqual(p.blocked, []);
  s.assert.deepEqual(p.pageerrors, []);
  s.assert.ok(!body.includes('Đã xảy ra sự cố hiển thị'));
  s.assert.deepEqual(p.consoleErrors.filter(x => /TypeError|ReferenceError|ErrorBoundary|error occurred/i.test(x)), []);
}

async function ui(id, flow, expected, fn, options = {}) {
  if (s.onlyIds && !s.onlyIds.includes(id)) return;
  await s.caseRun(id, 'Clean Chromium context; real forgot/reset HTTP/Mongo and memory email', 'Fill form, observe DOM/Context/request latch/database', expected, async () => {
    s.freshWindow();
    const f = await api.fixture(), issued = flow === 'reset' ? await api.issue(f) : null, p = await page(options);
    if (options.expired) await s.User.updateOne({ _id: f.user._id }, { $set: { resetPasswordExpire: new Date(Date.now() - 1) } });
    try {
      await p.page.goto(flow === 'forgot' ? front() + '/forgot-password' : front() + '/reset-password/' + (options.invalid ? 'invalid-qa-token' : issued.token));
      await expect(p.page.getByRole('heading', { name: flow === 'forgot' ? 'Khôi phục mật khẩu' : 'Tạo mật khẩu mới', exact: true })).toBeVisible();
      await expect.poll(async () => (await h.snapshot(p)).context?.isLoading).toBe(false);
      await p.page.evaluate(async()=>{
        const {default:client}=await import('/src/services/apiClient.js');const post=client.post.bind(client);window.__qaRecoverySettled=[];let sequence=0;
        client.post=(...args)=>{const id=++sequence;return post(...args).then(r=>{setTimeout(()=>window.__qaRecoverySettled.push({id,status:r.status}),0);return r;},e=>{setTimeout(()=>window.__qaRecoverySettled.push({id,status:e.response?.status||'network'}),0);throw e;});};
      });
      await fn(p, f, issued);
    } finally {
      options.gate?.release();
      await finish(p);
    }
  });
}

module.exports = async () => {
  for (const flow of ['forgot', 'reset']) await ui('UI-' + flow.toUpperCase() + '-SUCCESS', flow, 'Actual success screen, correct action/link and usable new credentials', async (p, f) => {
    await fill(p, flow, f);
    await p.page.locator('button[type=submit]').click();
    await success(p, flow);
    s.assert.equal(p.recoveryLogs.length, 1);
    s.assert.equal(p.recoveryLogs[0].backendStatus, 200);
    if (flow === 'forgot') {
      const mail = s.mailbox.at(-1);
      s.assert.equal(mail.to, f.email);
      s.observe({ requests: 1, mail: s.mailSummary(mail), snapshot: await h.snapshot(p) });
      await p.page.getByRole('link', { name: 'Quay lại đăng nhập', exact: true }).click();
      await expect(p.page.getByRole('heading', { name: 'Đăng nhập Nông Trợ AI' })).toBeVisible();
    } else {
      const doc = await s.User.findById(f.user._id);
      s.assert.equal(await doc.matchPassword(api.newPassword), true);
      await p.page.getByRole('button', { name: 'Đăng nhập ngay' }).click();
      await expect(p.page.getByRole('heading', { name: 'Đăng nhập Nông Trợ AI' })).toBeVisible();
      await p.page.locator('input[name=email]').fill(f.email);
      await p.page.locator('input[name=password]').fill(api.newPassword);
      await p.page.locator('button[type=submit]').click();
      await expect(p.page).toHaveURL(front() + '/overview', { timeout: 12000 });
      const snapshot = await h.snapshot(p);
      s.observe({ requests: 1, snapshot, newPasswordMatches: true });
      s.assert.equal(snapshot.context.user._id, String(f.user._id));
      s.assert.equal(snapshot.context.tokenPresent, true);
    }
  });

  for (const kind of ['required', 'format']) await ui('UI-FORGOT-VALIDATION-' + kind, 'forgot', 'Native email validation gives feedback and blocks request', async (p, f) => {
    await p.page.locator('input[name=email]').fill(kind === 'required' ? '' : 'invalid-email');
    await p.page.locator('button[type=submit]').click();
    const validity = await p.page.locator('input[name=email]').evaluate(e => ({ missing: e.validity.valueMissing, typeMismatch: e.validity.typeMismatch, message: e.validationMessage, focused: document.activeElement === e }));
    s.observe({ validity, requests: p.recoveryLogs.length });
    s.assert.equal(p.recoveryLogs.length, 0);
    s.assert.ok(validity.message);
    s.assert.equal(validity.focused, true);
    s.assert.equal(kind === 'required' ? validity.missing : validity.typeMismatch, true);
  });

  for (const field of ['newPassword', 'confirmPassword']) await ui('UI-RESET-REQUIRED-' + field, 'reset', 'Missing input identified by native validation; zero requests', async (p, f) => {
    await fill(p, 'reset', f);
    await p.page.locator(`input[name=${field}]`).fill('');
    await p.page.locator('button[type=submit]').click();
    const validity = await p.page.locator(`input[name=${field}]`).evaluate(e => ({ missing: e.validity.valueMissing, message: e.validationMessage, focused: document.activeElement === e }));
    s.observe({ field, validity, requests: p.recoveryLogs.length });
    s.assert.equal(validity.missing, true);
    s.assert.equal(validity.focused, true);
    s.assert.equal(p.recoveryLogs.length, 0);
  });

  await ui('UI-RESET-CONFIRM-MISMATCH', 'reset', 'Clear mismatch toast, no request, retry possible', async (p, f) => {
    await fill(p, 'reset', f, api.newPassword, 'different');
    await p.page.locator('button[type=submit]').click();
    await expect(p.page.getByText('Mật khẩu mới và xác nhận không khớp', { exact: true })).toBeVisible();
    s.observe({ requests: p.recoveryLogs.length });
    s.assert.equal(p.recoveryLogs.length, 0);
    await fill(p, 'reset', f);
    await p.page.locator('button[type=submit]').click();
    await success(p, 'reset');
  });

  // PRE-007 / PRE-002: UI minimum 6 chars and max 72 bytes UTF-8 consistency
  await ui('UI-RESET-MINIMUM-CONSISTENCY', 'reset', 'UI and API agree at minimum 6 chars and maximum 72 UTF-8 bytes', async (p, f, issued) => {
    // 5 chars rejected locally with toast, 0 requests
    await fill(p, 'reset', f, 'a'.repeat(5));
    await p.page.locator('button[type=submit]').click();
    await expect(p.page.getByText('Mật khẩu mới phải có ít nhất 6 ký tự', { exact: true })).toBeVisible();
    s.assert.equal(p.recoveryLogs.length, 0);

    // 73 bytes rejected locally with toast, 0 requests
    await fill(p, 'reset', f, 'a'.repeat(73));
    await p.page.locator('button[type=submit]').click();
    await expect(p.page.getByText('Mật khẩu mới không được vượt quá 72 byte UTF-8', { exact: true })).toBeVisible();
    s.assert.equal(p.recoveryLogs.length, 0);

    // 6 chars accepted and reaches backend successfully
    await fill(p, 'reset', f, 'a'.repeat(6));
    await p.page.locator('button[type=submit]').click();
    await success(p, 'reset');
    s.observe({ uiRequests: p.recoveryLogs.length, uiMinimum: 6, uiMaximumBytes: 72, apiStatus: p.recoveryLogs[0].backendStatus });
    s.assert.equal(p.recoveryLogs.length, 1);
    s.assert.equal(p.recoveryLogs[0].backendStatus, 200);
  });

  for (const kind of ['invalid', 'expired']) await ui('UI-RESET-TOKEN-' + kind, 'reset', 'Invalid/expired link400 produces readable error and enabled form', async (p, f) => {
    await fill(p, 'reset', f);
    await p.page.locator('button[type=submit]').click();
    await expect(p.page.getByText('Token không hợp lệ hoặc đã hết hạn.', { exact: true })).toBeVisible();
    await expect(p.page.locator('button[type=submit]')).toBeEnabled();
    s.observe({ status: p.recoveryLogs[0]?.backendStatus, snapshot: await h.snapshot(p) });
    s.assert.equal(p.recoveryLogs[0].backendStatus, 400);
  }, { [kind]: true });

  for (const flow of ['forgot', 'reset']) {
    const clickGate = latch();
    await ui('UI-' + flow.toUpperCase() + '-PENDING-CLICK', flow, 'Held real response; six physical disabled-button clicks remain one request', async (p, f) => {
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.backendCompleted).toBe(true);
      await expect(p.page.locator('button[type=submit]')).toBeDisabled();
      const r = await p.page.locator('button[type=submit]').boundingBox();
      for (let i = 0; i < 6; i++) await p.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      s.observe({ requestsWhilePending: p.recoveryLogs.length, pending: p.recoveryLogs.every(x => x.pending), db: await api.state(f.user._id) });
      s.assert.equal(p.recoveryLogs.length, 1);
      clickGate.release();
      await success(p, flow);
    }, { gate: clickGate });

    // PRE-008: Ref guard blocks duplicate requestSubmit events
    const formGate = latch();
    await ui('UI-' + flow.toUpperCase() + '-PENDING-SUBMIT', flow, 'Handler guards native repeated form.submit events during response latch', async (p, f) => {
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.backendCompleted).toBe(true);
      await p.page.locator('form').evaluate(form => { for (let i = 0; i < 4; i++) form.requestSubmit(); });
      await p.page.waitForTimeout(350);
      s.observe({ requestsWhilePending: p.recoveryLogs.length, statuses: p.recoveryLogs.map(x => x.backendStatus), method: 'Four native requestSubmit calls blocked by synchronous ref guard' });
      s.assert.equal(p.recoveryLogs.length, 1);
      formGate.release();
      await success(p, flow);
    }, { gate: formGate });

    for (const mode of [flow === 'forgot' ? 'db500' : 'db500', 'network-before']) await ui('UI-' + flow.toUpperCase() + '-ERROR-' + mode, flow, 'Error feedback; form enabled; real retry succeeds; DB reflects fault correctly', async (p, f) => {
      const before = await api.state(f.user._id);
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.pending).toBe(false);
      await expect(p.page.locator('button[type=submit]')).toBeEnabled();
      const afterError = await api.state(f.user._id), body = await p.page.locator('body').innerText();
      s.assert.deepEqual(afterError, before);
      await p.page.locator('button[type=submit]').click();
      await success(p, flow);
      s.observe({ before, afterError, bodyAfterError: body, logs: p.recoveryLogs });
      s.assert.equal(p.recoveryLogs[1].backendStatus, 200);
    }, { mode });

    await ui('UI-' + flow.toUpperCase() + '-LOSS-AFTER-COMMIT', flow, 'Lost real response does not imply rollback; retry state and token consumption documented', async (p, f, issued) => {
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.pending).toBe(false);
      await expect(p.page.locator('button[type=submit]')).toBeEnabled();
      const committed = await api.state(f.user._id), firstMail = flow === 'forgot' ? s.mailbox.at(-1) : null;
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[1]?.pending).toBe(false);
      if (flow === 'forgot') await success(p, flow);
      else await expect(p.page.getByText('Token không hợp lệ hoặc đã hết hạn.', { exact: true })).toBeVisible();
      const after = await api.state(f.user._id);
      s.observe({ committed, after, logs: p.recoveryLogs, deliveredEmailCount: s.mailAttempts.filter(x => x.case === s.current.id && x.accepted).length });
      s.assert.equal(p.recoveryLogs[0].backendStatus, 200);
      s.assert.equal(p.recoveryLogs[1].backendStatus, flow === 'forgot' ? 200 : 400);
      if (flow === 'reset') {
        s.assert.deepEqual(after, committed);
        s.assert.equal((await s.request('POST', '/api/auth/login', { email: f.email, password: api.newPassword })).status, 200);
      } else {
        s.assert.notEqual(after.resetFingerprint, committed.resetFingerprint);
        s.assert.equal((await s.reset(s.emailToken(firstMail), api.body())).status, 400);
      }
    }, { mode: 'network-after' });

    const timeout = latch();
    await ui('UI-' + flow.toUpperCase() + '-TIMEOUT', flow, 'Actual Axios10s timeout recovers form; inspect committed DB and retry with consumed/replaced token', async (p, f) => {
      await fill(p, flow, f);
      const started = s.realNow();
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.backendCompleted).toBe(true);
      await expect(p.page.getByText(flow === 'forgot' ? 'Có lỗi xảy ra. Vui lòng thử lại sau.' : 'Liên kết không hợp lệ hoặc đã hết hạn.', { exact: true })).toBeVisible({ timeout: 15000 });
      await expect(p.page.locator('button[type=submit]')).toBeEnabled();
      const elapsed = s.realNow() - started, committed = await api.state(f.user._id);
      timeout.release();
      p.options.gate = null;
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[1]?.pending).toBe(false);
      if (flow === 'forgot') await success(p, flow);
      else await expect(p.page.getByText('Token không hợp lệ hoặc đã hết hạn.', { exact: true })).toBeVisible();
      s.observe({ elapsed, committed, after: await api.state(f.user._id), logs: p.recoveryLogs });
      s.assert.ok(elapsed >= 9500);
      s.assert.equal(p.recoveryLogs[1].backendStatus, flow === 'forgot' ? 200 : 400);
      if (flow === 'reset') s.assert.deepEqual(await api.state(f.user._id), committed);
    }, { gate: timeout });

    await ui('UI-' + flow.toUpperCase() + '-RATE-429', flow, 'Actual shared429 message and recovery after QA clock quota expiry', async (p, f) => {
      for (let i = 0; i < (flow === 'forgot' ? 10 : 9); i++) s.assert.equal((await s.forgot({ email: 'absent@codex-qa.invalid' })).status, 200);
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect(p.page.getByText('Bạn đã thực hiện quá nhiều yêu cầu, vui lòng thử lại sau.', { exact: true })).toBeVisible();
      await expect(p.page.locator('button[type=submit]')).toBeEnabled();
      s.assert.equal(p.recoveryLogs[0].backendStatus, 429);
      s.freshWindow();
      if (flow === 'reset') {
        const issued = await api.issue(f);
        await p.page.goto(front() + '/reset-password/' + issued.token);
        await p.page.locator('input[name=newPassword]').waitFor();
        await fill(p, 'reset', f);
      }
      await p.page.locator('button[type=submit]').click();
      await success(p, flow);
      s.observe({ statuses: p.recoveryLogs.map(x => x.backendStatus), quotaRecovery: 'Date.now+16min; expired reset link replaced through actual forgot route' });
    });

    const late = latch();
    await ui('UI-' + flow.toUpperCase() + '-LATE-UNMOUNT-NEW-SESSION', flow, 'Late reset/forgot response after leaving cannot navigate or clear a newer valid session', async (p, f) => {
      await fill(p, flow, f);
      await p.page.locator('button[type=submit]').click();
      await expect.poll(() => p.recoveryLogs[0]?.backendCompleted).toBe(true);
      await p.page.getByRole('link', { name: 'Quay lại Đăng nhập', exact: true }).click();
      await expect(p.page.getByRole('heading', { name: 'Đăng nhập Nông Trợ AI' })).toBeVisible();
      const replacement = await api.fixture();
      await p.page.locator('input[name=email]').fill(replacement.email);
      await p.page.locator('input[name=password]').fill(replacement.password);
      await p.page.locator('button[type=submit]').click();
      await expect(p.page).toHaveURL(front() + '/overview', { timeout: 12000 });
      const before = await h.snapshot(p);
      late.release();
      await expect.poll(()=>p.page.evaluate(()=>window.__qaRecoverySettled.length)).toBeGreaterThanOrEqual(2);
      await p.page.waitForTimeout(2200);
      const after = await h.snapshot(p), body = await p.page.locator('body').innerText();
      s.observe({ before, after, lateToastVisible: body.includes(flow === 'forgot' ? 'Đã gửi yêu cầu khôi phục mật khẩu' : 'Đặt lại mật khẩu thành công!'), originalAccountState: await api.state(f.user._id) });
      s.assert.equal(body.includes(flow === 'forgot' ? 'Đã gửi yêu cầu khôi phục mật khẩu' : 'Đặt lại mật khẩu thành công!'), false);
      s.assert.equal(after.path, '/overview');
      s.assert.equal(after.tokenPresent, true);
      s.assert.equal(after.context.user._id, String(replacement.user._id));
    }, { gate: late });
  }

  // PRE-009: Input labels and eye controls accessible names
  for (const flow of ['forgot', 'reset']) await ui('UI-' + flow.toUpperCase() + '-LABELS', flow, 'Inputs have associated labels and eye controls field-specific accessible names', async p => {
    const inputs = await p.page.locator('form input').evaluateAll(es => es.map(e => ({ name: e.name, id: e.id, labels: e.labels.length, ariaLabel: e.getAttribute('aria-label') })));
    const eyes = await p.page.locator('form button[type=button]').evaluateAll(es => es.map(e => ({ ariaLabel: e.getAttribute('aria-label'), text: e.innerText, title: e.getAttribute('title') })));
    s.observe({ inputs, eyes });
    s.assert.ok(inputs.every(e => e.labels > 0 || e.ariaLabel));
    s.assert.ok(eyes.every(e => e.ariaLabel || e.text || e.title));
  });

  await ui('UI-RESET-EYE-BEHAVIOR', 'reset', 'Both visibility controls toggle password/text and back', async p => {
    const fields = ['newPassword', 'confirmPassword'];
    for (let i = 0; i < 2; i++) {
      const button = p.page.locator('form button[type=button]').nth(i);
      const input = p.page.locator(`input[name=${fields[i]}]`);
      await button.click();
      await expect(input).toHaveAttribute('type', 'text');
      await button.click();
      await expect(input).toHaveAttribute('type', 'password');
    }
    s.observe({ controls: 2, behavior: 'password→text→password' });
  });

  for (const flow of ['forgot', 'reset']) for (const width of [1440, 375, 320]) await ui('UI-' + flow.toUpperCase() + '-LAYOUT-KEYBOARD-' + width, flow, 'Stable desktop/mobile geometry, center hit checks and Tab/Enter submission', async (p, f) => {
    await p.page.setViewportSize({ width, height: width === 1440 ? 1000 : 812 });
    await p.page.waitForTimeout(600);
    const layout = await p.page.locator('form').evaluate(form => ({
      scrollWidth: document.documentElement.scrollWidth,
      controls: [...form.querySelectorAll('input,button[type=submit]')].map(e => {
        const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { name: e.name || 'submit', left: r.left, right: r.right, width: r.width, height: r.height, hit: hit === e || e.contains(hit) };
      })
    }));
    s.observe({ width, layout });
    s.assert.ok(layout.scrollWidth <= width);
    s.assert.ok(layout.controls.every(e => e.left >= 0 && e.right <= width && e.hit));
    await fill(p, flow, f);
    await p.page.locator('form input').first().focus();
    const focus = [];
    for (let i = 0; i < (flow === 'forgot' ? 2 : 5); i++) {
      focus.push(await p.page.evaluate(() => document.activeElement.name || document.activeElement.type));
      await p.page.keyboard.press('Tab');
    }
    s.observe({ width, layout, focus });
    s.assert.deepEqual(focus, flow === 'forgot' ? ['email', 'submit'] : ['newPassword', 'button', 'confirmPassword', 'button', 'submit']);
    await p.page.locator(flow === 'forgot' ? 'input[name=email]' : 'input[name=confirmPassword]').press('Enter');
    await success(p, flow);
  });

  await ui('UI-FORGOT-RESEND', 'forgot', 'Generic wording, 60 s resend cooldown, newest link works, replaced link offers a new request', async (p, f) => {
    await p.page.clock.install();
    await fill(p, 'forgot', f);
    await p.page.locator('button[type=submit]').click();
    await success(p, 'forgot');
    await expect(p.page.locator('body')).toContainText('Nếu ' + f.email + ' khớp với một tài khoản');
    const first = s.emailToken(s.mailbox.at(-1)), count = s.mailbox.length;
    await expect(p.page.getByRole('button', { name: /^Gửi lại email sau \d+ giây$/ })).toBeDisabled();
    for (let i = 0; i < 61; i++) await p.page.clock.runFor(1000);
    const resend = p.page.getByRole('button', { name: 'Gửi lại email', exact: true });
    await expect(resend).toBeEnabled();
    p.options.mode = 'network-before';
    await resend.click();
    await expect(p.page.getByRole('status').filter({ hasText: 'Có lỗi xảy ra' })).toBeVisible();
    await success(p, 'forgot');
    await resend.click();
    await expect.poll(() => s.mailbox.length).toBe(count + 1);
    await expect(p.page.getByRole('button', { name: /^Gửi lại email sau/ })).toBeDisabled();
    const second = s.emailToken(s.mailbox.at(-1));
    await p.page.getByRole('button', { name: 'Dùng email khác' }).click();
    await expect(p.page.locator('input[name=email]')).toHaveValue(f.email);
    await p.page.goto(front() + '/reset-password/' + first);
    await fill(p, 'reset', f);
    await p.page.locator('button[type=submit]').click();
    await expect(p.page.getByRole('alert')).toContainText('Liên kết đã hết hạn, đã được sử dụng hoặc không phải liên kết mới nhất.');
    await expect(p.page.getByRole('link', { name: 'Yêu cầu liên kết mới' })).toHaveAttribute('href', '/forgot-password');
    await p.page.goto(front() + '/reset-password/' + second);
    await fill(p, 'reset', f);
    await p.page.locator('button[type=submit]').click();
    await success(p, 'reset');
    s.observe({ mails: 2, cooldownSeconds: 60, firstLinkRejected: true, secondLinkWorked: true });
  });

  s.results.push({
    id: 'UI-RESET-TIMER-NOT-APPLICABLE',
    status: 'NOT APPLICABLE',
    statusLabel: 'Kh\u00f4ng \u00e1p d\u1ee5ng',
    condition: 'Static ResetPasswordPage source',
    steps: 'No success timer exists in email reset flow',
    expected: 'Timer check conditional on actual implementation',
    actual: { reason: 'Reset uses success panel and explicit login button; late responses tested separately' }
  });
};
module.exports.helpers = { ui, fill, success, page };
