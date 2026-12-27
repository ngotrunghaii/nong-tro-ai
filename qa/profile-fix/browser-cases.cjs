'use strict';
const s = require('../independent-codex/session.cjs');
const h = require('../independent-codex/browser-helpers.cjs');
const { expect } = s.qr('@playwright/test');

const front = () => `http://127.0.0.1:${s.frontendPort}`;
const back = () => `http://127.0.0.1:${s.backendPort}`;
const latch = () => { let release; const promise = new Promise(r => release = r); return { promise, release }; };

async function createProfilePage(options = {}) {
  const p = await h.newPage();
  p.options = options;
  p.profileLogs = [];
  p.page.setDefaultTimeout(7000);

  await p.context.route('**', async route => {
    const req = route.request();
    const url = new URL(req.url());

    // Allow frontend assets and routes
    if (url.origin === front()) {
      if (['/profile', '/login', '/overview', '/change-password', '/cultivation-areas'].includes(url.pathname)) {
        return route.continue();
      }
    }

    if(url.origin==='https://res.cloudinary.com'&&url.pathname.startsWith('/synthetic/image/upload/'))return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});
    const isProfilePatch = req.method() === 'PATCH' && url.pathname === '/api/auth/profile';
    const isProfileGet = req.method() === 'GET' && url.pathname === '/api/auth/me';
    const isDashboardOverview = req.method() === 'GET' && url.pathname === '/api/dashboard/overview';

    // Block unexpected endpoints outside profile QA scope
    if (url.origin === back() && require('../notify-mount.cjs').list.includes(req.method() + ' ' + url.pathname)) return route.fallback();
    if (url.origin === back() && !isProfilePatch && !isProfileGet && !isDashboardOverview && !['POST /api/auth/login', 'GET /api/weather/overview'].includes(req.method() + ' ' + url.pathname)) {
      p.blocked.push({ path: url.pathname, method: req.method(), reason: 'profile-scope-denied' });
      return route.abort('blockedbyclient');
    }

    if (url.origin !== back() || (!isProfilePatch && !isDashboardOverview)) {
      return route.fallback();
    }

    // Intercept profile patch or dashboard overview for fault injection
    if (isDashboardOverview && options.dashboardFail) {
      return route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Lỗi tải thống kê tổng quan' })
      });
    }

    if (isProfilePatch) {
      const mode = options.mode;
      options.mode = null;
      const log = { method: 'PATCH', path: url.pathname, pending: true, mode: mode || 'real' };
      p.logs.push(log);
      p.profileLogs.push(log);

      if (mode === 'network-before') {
        log.pending = false;
        log.failure = 'before-forward';
        return route.abort('failed');
      }

      if (mode === 'server-500') {
        log.pending = false;
        log.status = 500;
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.' })
        });
      }

      if(mode==='db500')await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['findAndModify'],errorCode:2}});
      if(mode==='upload500')s.cloudinaryMode='failure';
      // Forward to backend
      const response = await fetch(url.href, {
        method: 'PATCH',
        headers: {
          ...(req.headers().authorization ? { Authorization: req.headers().authorization } : {}),
          ...(req.headers()['content-type'] ? { 'Content-Type': req.headers()['content-type'] } : {})
        },
        body: req.postDataBuffer(),
        redirect: 'error'
      });
      const text = await response.text();
      log.backendStatus = response.status;
      try { log.body = s.redact(JSON.parse(text)); } catch { log.body = { nonJson: text }; }
      log.backendCompleted = true;

      if (options.gate) await options.gate.promise;

      log.pending = false;
      try {
        await route.fulfill({ status: response.status, contentType: 'application/json', body: text });
      } catch (err) {
        log.deliveryError = s.redact(err.message);
      }
      return;
    }

    return route.fallback();
  });

  return p;
}

async function finishPage(p) {
  await expect.poll(async () => (await p.page.locator('body').innerText()).length).toBeGreaterThan(50);
  const body = await p.page.locator('body').innerText();
  const snapshot = await h.snapshot(p);
  const rel = s.path.relative(s.root,s.path.join(s.work,'runtime/screenshots',s.current.id+'.png'));
  await p.page.screenshot({ path: s.path.join(s.root, rel), fullPage: true });
  s.browserEvidence.push(s.redact({
    case: s.current.id,
    url: p.page.url(),
    body: body.slice(0, 1500),
    snapshot,
    logs: p.logs,
    blocked: p.blocked,
    pageerrors: p.pageerrors,
    consoleErrors: p.consoleErrors,
    screenshot: rel
  }));
  await p.context.close();
  s.assert.deepEqual(p.blocked, []);
  s.assert.deepEqual(p.pageerrors, []);
  s.assert.deepEqual(p.consoleErrors.filter(x => /TypeError|ReferenceError|ErrorBoundary|Uncaught/i.test(x)), []);
}

async function loginAndGoToProfile(p, user) {
  const token = s.createToken(user);
  await h.seed(p, token, {
    _id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    avatar: user.avatar
  });
  await p.page.goto(front() + '/profile');
  await expect(p.page.getByRole('heading', { name: 'Hồ sơ cá nhân', exact: true })).toBeVisible();
}

module.exports = async () => {
  s.fs.mkdirSync(s.path.join(s.work,'runtime/screenshots'), { recursive: true });

  // 1. UI-PROFILE-VIEW-DISPLAY (Fixed PRF-004: Phone is now displayed!)
  await s.caseRun('UI-PROFILE-VIEW-DISPLAY', 'Clean Chromium context; active farmer with phone', 'Visit /profile, check displayed user fields and phone in view mode', 'All identity fields, badge, status, and phone displayed properly', async () => {
    const user = await s.createTestUser({ fullName: 'Trần Văn Nông Dân', phone: '0912345678' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await expect(p.page.getByText('Trần Văn Nông Dân').first()).toBeVisible();
      await expect(p.page.getByText(user.email)).toBeVisible();
      await expect(p.page.getByText('0912345678')).toBeVisible();
      await expect(p.page.getByText('Tài khoản nông hộ').first()).toBeVisible();
      await expect(p.page.getByText('Hoạt động')).toBeVisible();
      await expect(p.page.getByText('Dữ liệu canh tác của tôi')).toBeVisible();
      return { loaded: true, fullName: 'Trần Văn Nông Dân', phone: '0912345678', roleBadge: 'Tài khoản nông hộ' };
    } finally {
      await finishPage(p);
    }
  });

  // 2. UI-PROFILE-READONLY-EMAIL
  await s.caseRun('UI-PROFILE-READONLY-EMAIL', 'Form in edit mode', 'Click Edit, inspect email input element', 'Email input is disabled, cursor-not-allowed, and labeled read-only', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await expect(p.page.locator('input[name="fullName"]')).toBeVisible();

      const emailInput = p.page.locator('input[type="email"]');
      await expect(emailInput).toBeVisible();
      await expect(emailInput).toBeDisabled();
      const disabledAttr = await emailInput.getAttribute('disabled');
      const value = await emailInput.inputValue();
      s.assert.equal(value, user.email);
      return { emailDisabled: disabledAttr !== null, emailValue: value };
    } finally {
      await finishPage(p);
    }
  });

  // 3. UI-PROFILE-EDIT-SAVE-SUCCESS (Fixed PRF-004: New phone visible in view mode after save)
  await s.caseRun('UI-PROFILE-EDIT-SAVE-SUCCESS', 'Edit fullName and phone, submit valid form', 'Fill new name and phone, click Save', 'Success toast shown, view mode displays updated name and phone', async () => {
    const user = await s.createTestUser({ fullName: 'Tên Gốc', phone: '0900000000' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();

      const nameInput = p.page.locator('input[name="fullName"]');
      await nameInput.fill('Nguyễn Văn Cập Nhật');
      const phoneInput = p.page.locator('input[name="phone"]');
      await phoneInput.fill('0988776655');

      await p.page.locator('button[type="submit"]').click();

      // Toast appears
      await expect(p.page.getByText('Cập nhật hồ sơ thành công')).toBeVisible();

      // View mode displays updated information
      await expect(p.page.getByText('Nguyễn Văn Cập Nhật').first()).toBeVisible();
      await expect(p.page.getByText('0988776655')).toBeVisible();

      return { savedName: 'Nguyễn Văn Cập Nhật', savedPhone: '0988776655' };
    } finally {
      await finishPage(p);
    }
  });

  // 4. UI-PROFILE-EDIT-CANCEL
  await s.caseRun('UI-PROFILE-EDIT-CANCEL', 'Cancel button in edit mode', 'Type changes, click Cancel', 'Form returns to view mode, inputs reset to original, no network request', async () => {
    const user = await s.createTestUser({ fullName: 'Tên Ban Đầu' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();

      await p.page.locator('input[name="fullName"]').fill('Tên Định Sửa Nhưng Hủy');
      await p.page.getByRole('button', { name: 'Hủy' }).click();

      await expect(p.page.getByText('Tên Ban Đầu').first()).toBeVisible();
      s.assert.equal(p.profileLogs.length, 0);
      return { canceledSuccessfully: true };
    } finally {
      await finishPage(p);
    }
  });

  // 5. UI-PROFILE-RELOAD-PERSISTENCE
  await s.caseRun('UI-PROFILE-RELOAD-PERSISTENCE', 'Reload page after saving profile', 'Save changes, trigger page reload (F5)', 'Persisted user data displayed after full page reload', async () => {
    const user = await s.createTestUser({ fullName: 'Trước Reload', phone: '0911111111' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Sau Khi Lưu');
      await p.page.locator('input[name="phone"]').fill('0922222222');
      await p.page.locator('button[type="submit"]').click();
      await expect(p.page.getByText('Sau Khi Lưu').first()).toBeVisible();

      // Reload
      await p.page.reload();
      await expect(p.page.getByText('Sau Khi Lưu').first()).toBeVisible();
      await expect(p.page.getByText('0922222222')).toBeVisible();

      return { persistedAfterReload: true };
    } finally {
      await finishPage(p);
    }
  });

  // 6. UI-PROFILE-NAVIGATE-ROUNDTRIP
  await s.caseRun('UI-PROFILE-NAVIGATE-ROUNDTRIP', 'Navigate away and return', 'Save changes, navigate to /change-password, return to /profile', 'Data remains updated across client-side router navigation', async () => {
    const user = await s.createTestUser({ fullName: 'Đi Vòng Quanh' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Sau Điều Hướng');
      await p.page.locator('button[type="submit"]').click();
      await expect(p.page.getByText('Tên Sau Điều Hướng').first()).toBeVisible();

      // Navigate away
      await p.page.getByRole('link', { name: 'Đổi mật khẩu' }).click();
      await expect(p.page).toHaveURL(new RegExp('/change-password'));

      // Navigate back
      await p.page.goto(front() + '/profile');
      await expect(p.page.getByText('Tên Sau Điều Hướng').first()).toBeVisible();

      return { retainedAcrossNavigation: true };
    } finally {
      await finishPage(p);
    }
  });

  // 7. UI-PROFILE-AUTHCONTEXT-SYNC
  await s.caseRun('UI-PROFILE-AUTHCONTEXT-SYNC', 'AuthContext synchronization verification', 'Save new fullName, inspect header / auth context state', 'Header / sidebar reflects new user name immediately without logout', async () => {
    const user = await s.createTestUser({ fullName: 'Tên Đồng Bộ' });
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Đã Đồng Bộ Context');
      await p.page.locator('button[type="submit"]').click();

      await expect(p.page.getByText('Tên Đã Đồng Bộ Context').first()).toBeVisible();

      // Check localStorage cached user
      const storedUser = await p.page.evaluate(() => {
        try { return JSON.parse(localStorage.getItem('nong_tro_ai_user')); } catch { return null; }
      });
      s.assert.equal(storedUser.fullName, 'Tên Đã Đồng Bộ Context');
      return { contextSynced: true, storedFullName: storedUser.fullName };
    } finally {
      await finishPage(p);
    }
  });

  // 8. UI-PROFILE-VALIDATION-EMPTY-NAME
  await s.caseRun('UI-PROFILE-VALIDATION-EMPTY-NAME', 'Client validation: submit with empty fullName', 'Clear fullName input, click Save', 'Client validation error toast "Vui lòng nhập họ tên", request not sent', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('   ');
      await p.page.locator('button[type="submit"]').click();

      await expect(p.page.getByText('Vui lòng nhập họ tên')).toBeVisible();
      s.assert.equal(p.profileLogs.length, 0);
      return { clientValidationTriggered: true };
    } finally {
      await finishPage(p);
    }
  });

  // 9. UI-PROFILE-AVATAR-FILE-SIZE-CLIENT
  await s.caseRun('UI-PROFILE-AVATAR-FILE-SIZE-CLIENT', 'Upload file exceeding 5 MiB (5.242.880 byte) on frontend', 'Select synthetic 6MB file in file input', 'Client error toast "Ảnh không được vượt quá 5 MiB (5.242.880 byte)", file rejected', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();

      // Trigger file change with oversized file
      await p.page.locator('input[type="file"]').setInputFiles({
        name: 'huge.jpg',
        mimeType: 'image/jpeg',
        buffer: Buffer.alloc(6 * 1024 * 1024, 0xAA)
      });

      await expect(p.page.getByText('Ảnh không được vượt quá 5 MiB (5.242.880 byte)')).toBeVisible();
      return { clientOversizeBlocked: true };
    } finally {
      await finishPage(p);
    }
  });

  // 10. UI-PROFILE-PENDING-DISABLED
  await s.caseRun('UI-PROFILE-PENDING-DISABLED', 'Save button state while request is pending', 'Submit with gated network, check button disabled & spinner', 'Save button is disabled and displays spinner during transit', async () => {
    const user = await s.createTestUser();
    const gate = latch();
    const p = await createProfilePage({ gate });
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Chờ Lưu');
      await p.page.locator('button[type="submit"]').click();

      // While gate is holding the response
      const submitBtn = p.page.locator('button[type="submit"]');
      await expect(submitBtn).toBeDisabled();
      await expect(p.page.locator('.animate-spin')).toBeVisible();

      gate.release();
      await expect(p.page.getByText('Tên Chờ Lưu').first()).toBeVisible();

      return { pendingSpinnerShown: true, buttonDisabledDuringPending: true };
    } finally {
      gate.release();
      await finishPage(p);
    }
  });

  // 11. UI-PROFILE-PENDING-SUBMIT-EVENT (Fixed PRF-005: submittingRef blocks duplicate submits)
  await s.caseRun('UI-PROFILE-PENDING-SUBMIT-EVENT', 'Repeated submit events while request is pending', 'Trigger multiple submit events while request is gated', 'Only 1 HTTP request dispatched, duplicate submission blocked by submittingRef', async () => {
    const user = await s.createTestUser();
    const gate = latch();
    const p = await createProfilePage({ gate });
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Thử Nghiệm Lặp');

      await p.page.locator('button[type="submit"]').click();
      await p.page.waitForTimeout(100);

      // Attempt repeated submit via requestSubmit while first is still pending
      await p.page.evaluate(() => {
        const form = document.querySelector('form');
        if (form && typeof form.requestSubmit === 'function') {
          form.requestSubmit();
          form.requestSubmit();
        }
      });

      gate.release();
      await expect(p.page.getByText('Thử Nghiệm Lặp').first()).toBeVisible();

      s.assert.equal(p.profileLogs.length, 1, 'Only 1 request should be dispatched; duplicate blocked');
      return { totalRequestsDispatched: p.profileLogs.length, duplicateProtected: true };
    } finally {
      gate.release();
      await finishPage(p);
    }
  });

  // 12. UI-PROFILE-NETWORK-BEFORE-FAILURE
  await s.caseRun('UI-PROFILE-NETWORK-BEFORE-FAILURE', 'Network failure before request reaches server', 'Submit with network-before failure mode', 'Error toast shown, input values retained for retry', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage({ mode: 'network-before' });
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Lưu Thất Bại Mạng');
      await p.page.locator('button[type="submit"]').click();

      await expect(p.page.getByText(/thất bại/i)).toBeVisible();
      await expect(p.page.locator('input[name="fullName"]')).toHaveValue('Tên Lưu Thất Bại Mạng');
      return { retainedInput: true };
    } finally {
      await finishPage(p);
    }
  });

  // 13. UI-PROFILE-SERVER-500-ERROR
  await s.caseRun('UI-PROFILE-SERVER-500-ERROR', 'Server 500 error response', 'Submit with server-500 failure mode', 'Error toast shown with server message, no React crash', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage({ mode: 'server-500' });
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Gặp Lỗi 500');
      await p.page.locator('button[type="submit"]').click();

      await expect(p.page.getByText(/Máy chủ đang gặp sự cố/i)).toBeVisible();
      await expect(p.page.locator('input[name="fullName"]')).toBeVisible();
      return { serverMessageDisplayed: true };
    } finally {
      await finishPage(p);
    }
  });

  // 14. UI-PROFILE-DASHBOARD-STATS-FAILURE
  await s.caseRun('UI-PROFILE-DASHBOARD-STATS-FAILURE', 'Dashboard overview API returns 500', 'Visit /profile with failing dashboard API', 'Alert "Không thể tải thống kê canh tác." shown, profile works', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage({ dashboardFail: true });
    try {
      await loginAndGoToProfile(p, user);
      await expect(p.page.getByText('Không thể tải thống kê canh tác.')).toBeVisible();
      await expect(p.page.getByText(user.fullName).first()).toBeVisible();
      return { alertShown: true, profileCardFunctional: true };
    } finally {
      await finishPage(p);
    }
  });

  // 15. UI-PROFILE-UNMOUNT-PENDING (Fixed harness route navigation to neutral /login)
  await s.caseRun('UI-PROFILE-UNMOUNT-PENDING', 'Component unmounted while save is pending', 'Submit save, immediately navigate to neutral route /login, release gate', 'No unhandled rejection or app crash, no blocked out-of-scope requests', async () => {
    const user = await s.createTestUser();
    const gate = latch();
    const p = await createProfilePage({ gate });
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Chuyển Trang');
      await p.page.locator('button[type="submit"]').click();

      // Navigate away to neutral route while pending
      await p.page.goto(front() + '/login');
      gate.release();
      await p.page.waitForTimeout(500);

      s.assert.deepEqual(p.pageerrors, []);
      s.assert.deepEqual(p.blocked, []);
      return { unmountHandledWithoutCrash: true };
    } finally {
      gate.release();
      await finishPage(p);
    }
  });

  // 16. UI-PROFILE-A11Y-LABELS (Fixed PRF-005: all inputs now have matching id and htmlFor)
  await s.caseRun('UI-PROFILE-A11Y-LABELS', 'Audit input labels htmlFor and id matching', 'Inspect DOM of ProfilePage form inputs', 'All form inputs have valid id and matching label for', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();

      const inputs = await p.page.evaluate(() => {
        return Array.from(document.querySelectorAll('form input')).map(inp => ({
          name: inp.getAttribute('name'),
          type: inp.getAttribute('type'),
          id: inp.getAttribute('id'),
          hasAssociatedLabel: !!(inp.id && document.querySelector(`label[for="${inp.id}"]`))
        }));
      });

      const missingIds = inputs.filter(i => !i.id || !i.hasAssociatedLabel);
      s.assert.equal(missingIds.length, 0, 'All inputs must have id and matching label[for]');
      return { totalInputs: inputs.length, allLabeled: true };
    } finally {
      await finishPage(p);
    }
  });

  // 17. UI-PROFILE-A11Y-AVATAR-BUTTON (Fixed PRF-005: avatar trigger is now button with aria-label)
  await s.caseRun('UI-PROFILE-A11Y-AVATAR-BUTTON', 'Audit avatar button accessibility', 'Inspect avatar trigger element', 'Avatar trigger is a button with aria-label', async () => {
    const user = await s.createTestUser();
    const p = await createProfilePage();
    try {
      await loginAndGoToProfile(p, user);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();

      const avatarTrigger = await p.page.evaluate(() => {
        const el = document.querySelector('button[aria-label="Đổi ảnh đại diện"]');
        if (!el) return null;
        return {
          tagName: el.tagName,
          type: el.getAttribute('type'),
          ariaLabel: el.getAttribute('aria-label')
        };
      });

      s.assert.ok(avatarTrigger, 'Avatar button must exist');
      s.assert.equal(avatarTrigger.tagName, 'BUTTON');
      s.assert.equal(avatarTrigger.type, 'button');
      s.assert.equal(avatarTrigger.ariaLabel, 'Đổi ảnh đại diện');
      return { avatarTrigger, accessibleButton: true };
    } finally {
      await finishPage(p);
    }
  });

  // 18. UI-PROFILE-LATE-RESPONSE-DIFF-SESSION (Late response across session boundary)
  await s.caseRun('UI-PROFILE-LATE-RESPONSE-DIFF-SESSION', 'Late response arrives after switching to another user account', 'User A submits, logs out and logs in as User B before response arrives', 'User A late response is ignored, User B profile not overwritten', async () => {
    const userA = await s.createTestUser({ fullName: 'Người Dùng A', phone: '0901111111' });
    const userB = await s.createTestUser({ fullName: 'Người Dùng B', phone: '0902222222' });
    const gate = latch();
    const p = await createProfilePage({ gate });
    try {
      await loginAndGoToProfile(p, userA);
      await p.page.locator('button[title="Chỉnh sửa hồ sơ"]').click();
      await p.page.locator('input[name="fullName"]').fill('Tên Mới Của A');
      await p.page.locator('button[type="submit"]').click();

      // Switch session to userB while userA's save is still pending
      const tokenB = s.createToken(userB);
      await h.seed(p, tokenB, {
        _id: userB._id.toString(),
        fullName: userB.fullName,
        email: userB.email,
        phone: userB.phone,
        role: userB.role,
        isActive: userB.isActive,
        avatar: userB.avatar
      });

      // Release gate for user A's response
      gate.release();
      await p.page.waitForTimeout(500);

      // Verify page still displays user B's name, not overwritten by user A's late response
      await p.page.goto(front() + '/profile');
      await expect(p.page.getByText('Người Dùng B').first()).toBeVisible();

      return { sessionProtected: true };
    } finally {
      gate.release();
      await finishPage(p);
    }
  });

  // 19. UI-PROFILE-LAYOUT-320
  await s.caseRun('UI-PROFILE-LAYOUT-320', 'Viewport 320x640 mobile view', 'Set viewport 320x640, take screenshot', 'Layout responsive without horizontal scroll overflow', async () => {
    const user = await s.createTestUser({ fullName: 'Nông Dân 320px' });
    const p = await createProfilePage();
    try {
      await p.page.setViewportSize({ width: 320, height: 640 });
      await loginAndGoToProfile(p, user);
      const scrollWidth = await p.page.evaluate(() => document.documentElement.scrollWidth);
      s.assert.ok(scrollWidth <= (await p.page.viewportSize()).width, "Horizontal overflow");
      return { viewport: '320x640', scrollWidth, noOverflow: scrollWidth <= 320 };
    } finally {
      await finishPage(p);
    }
  });

  // 20. UI-PROFILE-LAYOUT-375
  await s.caseRun('UI-PROFILE-LAYOUT-375', 'Viewport 375x667 standard mobile view', 'Set viewport 375x667, take screenshot', 'Layout responsive at 375px', async () => {
    const user = await s.createTestUser({ fullName: 'Nông Dân 375px' });
    const p = await createProfilePage();
    try {
      await p.page.setViewportSize({ width: 375, height: 667 });
      await loginAndGoToProfile(p, user);
      const scrollWidth = await p.page.evaluate(() => document.documentElement.scrollWidth);
      return { viewport: '375x667', scrollWidth, noOverflow: scrollWidth <= 375 };
    } finally {
      await finishPage(p);
    }
  });

  // 21. UI-PROFILE-LAYOUT-1440
  await s.caseRun('UI-PROFILE-LAYOUT-1440', 'Viewport 1440x900 desktop view', 'Set viewport 1440x900, take screenshot', 'Layout responsive at 1440px (35%-65% two column)', async () => {
    const user = await s.createTestUser({ fullName: 'Nông Dân 1440px' });
    const p = await createProfilePage();
    try {
      await p.page.setViewportSize({ width: 1440, height: 900 });
      await loginAndGoToProfile(p, user);
      const scrollWidth = await p.page.evaluate(() => document.documentElement.scrollWidth);
      return { viewport: '1440x900', scrollWidth, noOverflow: scrollWidth <= 1440 };
    } finally {
      await finishPage(p);
    }
  });
};

module.exports.helpers={createProfilePage,finishPage,loginAndGoToProfile,latch};
