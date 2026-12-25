'use strict';
// Refined Supplemental QA Suite for Cultivation Area Fix Round 2 (Codex QA)
// Strictly follows zero-.env, isolated in-memory DB, Cloudinary boundary mock, zero external network.
const codexBin = 'C:\\Users\\PC\\AppData\\Local\\OpenAI\\Codex\\bin\\9a7ba4b9ea0c44a3';
const rgBin = 'C:\\Users\\PC\\AppData\\Local\\Programs\\Antigravity IDE\\resources\\app\\node_modules\\@vscode\\ripgrep\\bin';
for (const bin of [codexBin, rgBin]) {
  if (require('node:fs').existsSync(bin) && !process.env.PATH.includes(bin)) process.env.PATH = bin + ';' + process.env.PATH;
}
require('../cultivation-area-fix/safety.cjs');
const s = require('../independent-codex/session.cjs');
const h = require('../independent-codex/browser-helpers.cjs');
const cp = require('node:child_process');
const observer = require('./browser-observer.cjs');
observer.installStrictFinish(s, h);

s.work = __dirname;
const dest = s.path.join(__dirname, 'runtime');
const outFileName = process.argv[2] || 'supplemental-recheck-' + Date.now() + '.json';
if (s.path.basename(outFileName) !== outFileName) throw Error('QA output must be a basename');
const outFile = s.path.join(dest, outFileName);
if (s.fs.existsSync(outFile)) throw Error('Preserve existing runtime: ' + outFile);

s.fs.mkdirSync(s.path.join(s.work, 'runtime'), { recursive: true });
s.fs.mkdirSync(dest, { recursive: true });

s.redact = value => JSON.parse(JSON.stringify(value, (key, v) => {
  if (/^(token|password|newPassword|confirmPassword|resetPasswordToken|resetOtpHash|authorization)$/i.test(key)) return '[synthetic value redacted]';
  return v;
}));

s.caseRun = async (id, group, condition, steps, expected, fn) => {
  if (s.results.some(r => r.id === id)) throw Error('Trùng ID ca: ' + id);
  const entry = { id, group, condition, steps, expected, status: 'NOT RUN', actual: null };
  s.results.push(entry);
  s.current = entry;
  try {
    const value = await fn();
    entry.actual = value ?? entry.actual;
    entry.status = 'PASS';
  } catch (error) {
    entry.status = error.code === 'QA_BLOCKED' ? 'BLOCKED' : 'FAIL';
    entry.assertion = s.redact(String(error.message).slice(0, 1500));
  }
  console.log(id + ' [' + group + '] ' + entry.status + ' ' + JSON.stringify(s.redact(entry.actual ?? entry.assertion)).slice(0, 400));
  s.current = null;
};

const front = () => `http://127.0.0.1:${s.frontendPort}`;
const back = () => `http://127.0.0.1:${s.backendPort}`;
const latch = () => { let release; const promise = new Promise(r => release = r); return { promise, release }; };

const publicFiles = cp.execFileSync('rg', [
  '--files', '-g', '*.png', '-g', '*.svg', '-g', '*.webp', '-g', '*.jpg', '-g', '*.ico',
  '-g', '*.woff', '-g', '*.woff2', '-g', '*.ttf', '-g', '!**/.env*', '-g', '!**/*credential*',
  '-g', '!**/*secret*', '-g', '!**/*token*', '-g', '!**/*backup*', '-g', '!**/uploads/**',
  '-g', '!**/data/**', 'frontend/public'
], { cwd: s.root, encoding: 'utf8' }).trim().split(/\r?\n/);
const allowedPublic = new Set(publicFiles.map(p => '/' + p.replaceAll('\\', '/').replace(/^frontend\/public\//, '')));

function isFrontendAsset(u) {
  if (u.origin !== front()) return false;
  if (allowedPublic.has(u.pathname)) return true;
  // Vite's own env module may resolve through an installed dependency junction.
  const viteEnv = '/@fs/' + s.path.join(s.path.dirname(s.fr.resolve('vite/package.json')), 'dist/client/env.mjs').replaceAll('\\', '/');
  if (u.pathname === viteEnv) return true;
  if (/\.env([./]|$)|credentials|secrets|backup/i.test(u.pathname)) return false;
  if (u.pathname.startsWith('/cultivation-areas') || ['/', '/login', '/overview', '/profile', '/admin', '/favicon.svg', '/logo-nth-icon.png', '/logo-nth.png', '/@react-refresh', '/node_modules/vite/dist/client/env.mjs', '/@vite-plugin-pwa/virtual:pwa-register/react'].includes(u.pathname)) {
    return true;
  }
  return ['/src/', '/node_modules/.vite/', '/@vite/', '/@id/', '/assets/', '/pwa/', '/@fs/' + s.cacheDir.replaceAll('\\', '/') + '/'].some(p => u.pathname.startsWith(p));
}

async function createCultivationPage(options = {}) {
  const context = await s.browser.newContext({ serviceWorkers: 'block' });
  await context.addInitScript(observer.init);
  const p = {
    context,
    logs: [],
    cultivationLogs: [],
    blocked: [],
    sockets: [],
    pageerrors: [],
    consoleErrors: [],
    options
  };

  await context.addInitScript(() => {
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      renderers: new Map(),
      inject: function(renderer) { this.renderers.set(1, renderer); return 1; },
      onScheduleFiberRoot: () => {},
      onCommitFiberRoot: (_id, root) => { window.__qaFiberRoot = root; },
      onCommitFiberUnmount: () => {}
    };
  });

  await context.routeWebSocket('**', ws => {
    p.sockets.push({ url: ws.url(), blocked: true });
    ws.close();
  });

  let statsCallIndex = 0;

  await context.route('**', async route => {
    const req = route.request();
    const u = new URL(req.url());

    if (isFrontendAsset(u)) {
      return route.continue();
    }

    if (u.origin !== back()) {
      p.blocked.push({ path: u.pathname, origin: u.origin, reason: 'origin-or-frontend-path-denied' });
      return route.abort('blockedbyclient');
    }

    const isCultivationApi = u.pathname.startsWith('/api/cultivation-areas');
    const isAuthLogin = req.method() === 'POST' && u.pathname === '/api/auth/login';
    const isAuthMe = req.method() === 'GET' && u.pathname === '/api/auth/me';
    const isProfile = u.pathname.startsWith('/api/auth/profile');
    const isDashboard = req.method() === 'GET' && u.pathname === '/api/dashboard/overview';
    const isWeather = req.method() === 'GET' && u.pathname === '/api/weather/overview';

    if (!isCultivationApi && !isAuthLogin && !isAuthMe && !isProfile && !isDashboard && !isWeather) {
      p.blocked.push({ path: u.pathname, method: req.method(), reason: 'cultivation-scope-denied' });
      return route.abort('blockedbyclient');
    }

    if (isCultivationApi) {
      const log = { method: req.method(), path: u.pathname + u.search, pending: true };
      p.logs.push(log);
      p.cultivationLogs.push(log);

      if (options.requestGate) {
        const gate = options.requestGate(req, u, log);
        if (gate) {
          const rel = await gate.promise;
          if (rel?.errorStatus) {
            log.pending = false;
            log.status = rel.errorStatus;
            return route.fulfill({ status: rel.errorStatus, contentType: 'application/json',
              body: JSON.stringify({ success: false, message: rel.errorMessage }) });
          }
        }
      }

      // Fault injection
      if (options.injectError && typeof options.injectError === 'function') {
        const errStatus = options.injectError(req, u);
        if (errStatus) {
          log.pending = false;
          log.status = errStatus;
          return route.fulfill({
            status: errStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Lỗi máy chủ mô phỏng (500).' })
          });
        }
      }

      // Check for hold-before-fetch gates
      if (options.postGate && req.method() === 'POST' && u.pathname === '/api/cultivation-areas') {
        const rel = await options.postGate.promise;
        if (rel && rel.errorStatus) {
          log.pending = false;
          log.status = rel.errorStatus;
          return route.fulfill({
            status: rel.errorStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: rel.errorMessage || 'Lỗi server mô phỏng.' })
          });
        }
      }
      if (options.putGate && req.method() === 'PUT' && u.pathname.startsWith('/api/cultivation-areas/')) {
        const rel = await options.putGate.promise;
        if (rel && rel.errorStatus) {
          log.pending = false;
          log.status = rel.errorStatus;
          return route.fulfill({
            status: rel.errorStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: rel.errorMessage || 'Lỗi server mô phỏng.' })
          });
        }
      }
      if (options.patchGate && req.method() === 'PATCH' && u.pathname.includes('/archive')) {
        const rel = await options.patchGate.promise;
        if (rel && rel.errorStatus) {
          log.pending = false;
          log.status = rel.errorStatus;
          return route.fulfill({
            status: rel.errorStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: rel.errorMessage || 'Lỗi server mô phỏng.' })
          });
        }
      }
      if (options.getDetailGate && req.method() === 'GET' && options.getDetailGateId && u.pathname.includes(options.getDetailGateId)) {
        const rel = await options.getDetailGate.promise;
        if (rel && rel.errorStatus) {
          log.pending = false;
          log.status = rel.errorStatus;
          return route.fulfill({
            status: rel.errorStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: rel.errorMessage || 'Lỗi server mô phỏng.' })
          });
        }
      }

      // Forward request to backend fetch
      try {
        const headers = { ...req.headers() };
        delete headers['host'];
        delete headers['content-length'];

        const response = await fetch(u.href, {
          method: req.method(),
          headers,
          body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
          redirect: 'error'
        });

        const text = await response.text();
        log.pending = false;
        log.status = response.status;
        try { log.body = s.redact(JSON.parse(text)); } catch { log.body = { nonJson: text }; }

        // Special handling for holding RESPONSE (Race Stats requirement)
        if (options.holdFirstStatsResponse && req.method() === 'GET' && u.pathname === '/api/cultivation-areas/stats') {
          statsCallIndex++;
          if (statsCallIndex === 1) {
            // This is the first /stats response containing 1 area. Hold it with responseGate!
            if (options.firstStatsResponseCaptured) {
              options.firstStatsResponseCaptured({ status: response.status, body: JSON.parse(text) });
            }
            await options.holdFirstStatsResponse.promise;
          }
        }

        // Gate for holding stats response during unmount test
        if (options.statsResponseGate && req.method() === 'GET' && u.pathname === '/api/cultivation-areas/stats') {
          await options.statsResponseGate.promise;
        }

        return route.fulfill({ status: response.status, contentType: 'application/json', body: text });
      } catch (err) {
        log.pending = false;
        log.error = s.redact(err.message);
        return route.abort('failed');
      }
    }

    // Default proxy for auth / profile
    try {
      const headers = { ...req.headers() };
      delete headers['host'];
      delete headers['content-length'];
      const response = await fetch(u.href, {
        method: req.method(),
        headers,
        body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
        redirect: 'error'
      });
      const text = await response.text();
      return route.fulfill({ status: response.status, contentType: 'application/json', body: text });
    } catch (err) {
      return route.abort('failed');
    }
  });

  p.page = await context.newPage();
  p.page.setDefaultTimeout(8000);
  p.page.on('pageerror', e => p.pageerrors.push(e.stack || e.message));
  p.page.on('console', msg => { if (msg.type() === 'error') p.consoleErrors.push(msg.text()); });

  return p;
}

async function withPage(options, fn) {
  if (typeof options === 'function') {
    fn = options;
    options = {};
  }
  const p = await createCultivationPage(options);
  try {
    return await fn(p);
  } finally {
    await h.finish(p);
  }
}

// Helper to switch session via app mechanism (AuthContext.login) within same document
async function appSwitchSession(page, user, token) {
  await page.evaluate(({ user, token }) => {
    let stack = [window.__qaFiberRoot?.current], visited = 0;
    while (stack.length && visited++ < 10000) {
      const fiber = stack.pop();
      if (!fiber) continue;
      const v = fiber.memoizedProps?.value;
      if (v && typeof v === 'object' && typeof v.login === 'function' && 'sessionRevision' in v) {
        v.login(user, token);
        return true;
      }
      if (fiber.child) stack.push(fiber.child);
      if (fiber.sibling) stack.push(fiber.sibling);
    }
    throw new Error('Không tìm thấy AuthContext.login trên React Fiber tree');
  }, { user, token });

  // Chờ React hoàn tất re-render phiên mới
  await page.waitForTimeout(300);

  return await page.evaluate(() => {
    let stack = [window.__qaFiberRoot?.current], visited = 0;
    while (stack.length && visited++ < 10000) {
      const fiber = stack.pop();
      if (!fiber) continue;
      const v = fiber.memoizedProps?.value;
      if (v && typeof v === 'object' && typeof v.login === 'function' && 'sessionRevision' in v) {
        return {
          switched: true,
          currentUserEmail: v.user?.email,
          currentRev: v.sessionRevision,
          tokenSet: !!v.token
        };
      }
      if (fiber.child) stack.push(fiber.child);
      if (fiber.sibling) stack.push(fiber.sibling);
    }
    return { switched: false };
  });
}

// Helper to navigate via React Router within the same component tree
async function appNavigate(page, toUrl) {
  await page.evaluate((to) => {
    let stack = [window.__qaFiberRoot?.current], visited = 0;
    while (stack.length && visited++ < 10000) {
      const fiber = stack.pop();
      if (!fiber) continue;
      const v = fiber.memoizedProps?.value;
      if (v && v.navigator && typeof v.navigator.push === 'function') {
        v.navigator.push(to);
        return true;
      }
      if (fiber.child) stack.push(fiber.child);
      if (fiber.sibling) stack.push(fiber.sibling);
    }
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, toUrl);
}

(async () => {
  const started = new Date().toISOString();
  try {
    console.log('=== KHỞI ĐỘNG SUITE BỔ SUNG KHU CANH TÁC (REFINED HARNESS) ===');
    await require('../cultivation-area/backend.cjs')();
    await require('./frontend.cjs')(true);
    process.env.FRONTEND_URL = front();

    const testUserDoc = await s.createTestUser({
      fullName: 'Nong Dan Bo Sung',
      email: 'nongdan-bosung@codex-qa.invalid'
    });
    const testUser = {
      _id: testUserDoc._id.toString(),
      id: testUserDoc._id.toString(),
      fullName: testUserDoc.fullName,
      email: testUserDoc.email,
      role: testUserDoc.role,
      status: testUserDoc.status,
      isActive: true
    };
    const testToken = s.createToken(testUserDoc);

    const userBDoc = await s.createTestUser({
      fullName: 'Nong Dan Phien B',
      email: 'nongdan-phienb@codex-qa.invalid'
    });
    const userB = {
      _id: userBDoc._id.toString(),
      id: userBDoc._id.toString(),
      fullName: userBDoc.fullName,
      email: userBDoc.email,
      role: userBDoc.role,
      status: userBDoc.status,
      isActive: true
    };
    const tokenB = s.createToken(userBDoc);
    await require('./pending-cases.cjs')({ s, h, observer, withPage, createCultivationPage, appSwitchSession, appNavigate, latch, front, testUserDoc, testUser, testToken, userBDoc, userB, tokenB });

    // =========================================================================
    // NHÓM 1: ARCHIVE VÀ PHÂN TRANG
    // =========================================================================
    const G1 = 'NHOM-1-ARCHIVE-PAGINATION';

    // Ca 1: Có 3 khu A, B, C; archive B -> chỉ B biến mất, A & C còn hiển thị và trong DB
    await s.caseRun(
      'SUPP-ARCHIVE-3-AREAS-REMOVE-B-KEEP-AC',
      G1,
      'Tài khoản có 3 khu A, B, C. Người dùng archive khu B',
      'Tạo khu A (lúa 1 ha), B (mì 2 ha), C (sầu riêng 3 ha). Vào danh sách, bấm xóa khu B, confirm dialog',
      'Kỳ vọng: Chỉ khu B biến mất trên UI; A và C còn hiển thị. DB: B status=archived, A/C status=active. Thống kê cập nhật: 2 khu, 4 ha, 2 loại.',
      async () => {
        await s.CultivationArea.deleteMany({ user: testUserDoc._id });

        const [areaA, areaB, areaC] = await Promise.all([
          s.CultivationArea.create({
            user: testUserDoc._id, name: 'Khu A Lúa', cropType: 'rice', areaSize: 1, areaUnit: 'ha', areaSizeM2: 10000,
            location: 'Đồng 1', currentStage: 'growing', status: 'active', createdAt: new Date(Date.UTC(2026, 0, 1))
          }),
          s.CultivationArea.create({
            user: testUserDoc._id, name: 'Khu B Mì Sắn', cropType: 'cassava', areaSize: 2, areaUnit: 'ha', areaSizeM2: 20000,
            location: 'Đồng 2', currentStage: 'growing', status: 'active', createdAt: new Date(Date.UTC(2026, 0, 2))
          }),
          s.CultivationArea.create({
            user: testUserDoc._id, name: 'Khu C Sầu Riêng', cropType: 'durian', areaSize: 3, areaUnit: 'ha', areaSizeM2: 30000,
            location: 'Đồng 3', currentStage: 'growing', status: 'active', createdAt: new Date(Date.UTC(2026, 0, 3))
          })
        ]);

        return await withPage(async p => {
          let dialogMessage = null;
          p.page.on('dialog', async d => {
            dialogMessage = d.message();
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas`);
          await p.page.waitForSelector('text=Quản lý khu canh tác');
          await p.page.waitForSelector('text=Khu B Mì Sắn');

          let initialCardTitles = await p.page.locator('h3').allInnerTexts();
          s.assert.ok(initialCardTitles.some(t => t.includes('Khu B Mì Sắn')), 'Phải thấy Khu B ban đầu');

          // Bấm nút xóa trên thẻ Khu B
          const bCard = p.page.locator('div.rounded-2xl', { hasText: 'Khu B Mì Sắn' });
          const deleteBtn = bCard.locator('button[title="Xóa khu canh tác"], button[aria-label="Xóa"]');
          
          // Chờ response archive và refresh
          const archivePromise = p.page.waitForResponse(r => r.url().includes('/archive') && r.status() === 200);
          await deleteBtn.click();
          await archivePromise;
          await p.page.waitForTimeout(600);

          const cardTitlesAfter = await p.page.locator('h3').allInnerTexts();
          const hasA = cardTitlesAfter.some(t => t.includes('Khu A Lúa'));
          const hasB = cardTitlesAfter.some(t => t.includes('Khu B Mì Sắn'));
          const hasC = cardTitlesAfter.some(t => t.includes('Khu C Sầu Riêng'));

          // Kiểm tra DB
          const dbA = await s.CultivationArea.findById(areaA._id).lean();
          const dbB = await s.CultivationArea.findById(areaB._id).lean();
          const dbC = await s.CultivationArea.findById(areaC._id).lean();

          // Kiểm tra Hero stats trên UI
          const statsValues = await p.page.locator('.text-3xl.font-black').allInnerTexts();
          const totalAreasUI = statsValues[0];
          const totalAreaUI = statsValues[1];
          const uniqueCropsUI = statsValues[2];

          s.observe({
            initialCardTitles,
            cardTitlesAfter,
            uiCards: { hasA, hasB, hasC },
            dbStatus: { A: dbA.status, B: dbB.status, C: dbC.status, bArchivedAt: dbB.archivedAt },
            heroStatsUI: { totalAreasUI, totalAreaUI, uniqueCropsUI },
            dialogMessage
          });

          s.assert.equal(hasB, false, 'Khu B phải biến mất khỏi UI');
          s.assert.equal(hasA && hasC, true, 'Khu A và C phải còn nguyên trên UI');
          s.assert.equal(dbB.status, 'archived', 'DB khu B phải chuyển thành archived');
          s.assert.ok(dbB.archivedAt, 'DB khu B phải có archivedAt');
          s.assert.equal(dbA.status, 'active', 'DB khu A phải giữ active');
          s.assert.equal(dbC.status, 'active', 'DB khu C phải giữ active');

          s.assert.equal(totalAreasUI, '2', 'Hero stats phải hiển thị 2 khu');
          s.assert.equal(totalAreaUI, '4 ha', 'Hero stats phải hiển thị 4 ha');
          s.assert.equal(uniqueCropsUI, '2', 'Hero stats phải hiển thị 2 loại cây');

          return {
            bRemovedFromUI: !hasB,
            acRetainedOnUI: hasA && hasC,
            dbBArchived: dbB.status === 'archived',
            statsUpdated: totalAreasUI === '2' && totalAreaUI === '4 ha' && uniqueCropsUI === '2'
          };
        });
      }
    );

    // Ca 2: Archive bản ghi cuối của trang 2 -> quay về trang 1 hợp lệ, hiển thị 10 khu còn lại, cập nhật phân trang
    await s.caseRun(
      'SUPP-ARCHIVE-PAGE2-LAST-RECORD-PAGINATION',
      G1,
      'Tạo 11 khu (trang 1 có 10 khu, trang 2 có đúng 1 khu). User sang trang 2 và xóa khu đó',
      'Chèn 11 khu. Sang trang 2 bằng nút Next. Bấm xóa khu duy nhất của trang 2. Assert tự lùi về trang 1, hiện 10 khu, totalItems=10, totalPages=1',
      'Kỳ vọng: Quay về trang 1 hợp lệ, hiển thị 10 khu còn lại, totalItems=10, totalPages=1. Không để trang rỗng giả.',
      async () => {
        await s.CultivationArea.deleteMany({ user: testUserDoc._id });

        const batch = [];
        for (let i = 1; i <= 11; i++) {
          batch.push({
            user: testUserDoc._id,
            name: `Khu Số ${i < 10 ? '0' + i : i}`,
            cropType: 'rice',
            areaSize: 1,
            areaUnit: 'ha',
            areaSizeM2: 10000,
            location: `Vị trí ${i}`,
            currentStage: 'growing',
            status: 'active',
            createdAt: new Date(Date.UTC(2026, 1, 1, 0, 0, i))
          });
        }
        await s.CultivationArea.collection.insertMany(batch);

        return await withPage(async p => {
          p.page.on('dialog', async d => { await d.accept(); });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas`);
          await p.page.waitForSelector('text=Quản lý khu canh tác');
          await p.page.waitForTimeout(400);

          // Bấm Next sang trang 2
          const nextBtn = p.page.locator('button:has(svg.lucide-chevron-right)');
          await nextBtn.click();
          await p.page.waitForTimeout(600);

          let cardsOnPage2 = await p.page.locator('h3').allInnerTexts();
          s.assert.equal(cardsOnPage2.length, 1, 'Trang 2 ban đầu phải có đúng 1 khu');
          const lastAreaName = cardsOnPage2[0];

          // Xóa khu duy nhất trên trang 2
          const targetCard = p.page.locator('div.rounded-2xl', { hasText: lastAreaName });
          const archivePromise = p.page.waitForResponse(r => r.url().includes('/archive') && r.status() === 200);
          await targetCard.locator('button[title="Xóa khu canh tác"], button[aria-label="Xóa"]').click();
          await archivePromise;
          await p.page.waitForTimeout(800);

          const cardsAfterDelete = await p.page.locator('h3').allInnerTexts();
          const activeInDB = await s.CultivationArea.countDocuments({ user: testUserDoc._id, status: 'active' });
          const archivedInDB = await s.CultivationArea.countDocuments({ user: testUserDoc._id, status: 'archived' });
          const paginationSummary = await p.page.locator('p:has-text("Tìm thấy")').innerText().catch(() => '');

          s.observe({
            lastAreaName,
            cardsAfterDelete,
            activeCountInDB: activeInDB,
            archivedCountInDB: archivedInDB,
            paginationSummary
          });

          s.assert.equal(activeInDB, 10, 'DB phải còn đúng 10 bản ghi active');
          s.assert.equal(archivedInDB, 1, 'DB phải có 1 bản ghi archived');

          // Yêu cầu nghiêm ngặt: UI không được báo rỗng "Bạn chưa có khu canh tác nào" khi còn 10 khu!
          const hasEmptyNotice = cardsAfterDelete.some(t => t.includes('chưa có khu canh tác'));
          s.assert.equal(hasEmptyNotice, false, 'Không được hiển thị thông báo rỗng giả khi còn 10 khu');
          s.assert.equal(cardsAfterDelete.length, 10, `Phải tự động hiển thị 10 khu còn lại, thực tế nhận ${cardsAfterDelete.length} thẻ`);

          // Kiểm tra phân trang
          s.assert.ok(paginationSummary.includes('10 khu canh tác'), `Phân trang phải cập nhật tổng 10 khu: "${paginationSummary}"`);

          return {
            activeCountInDB: activeInDB,
            archivedCountInDB: archivedInDB,
            cardsRemainingCount: cardsAfterDelete.length,
            hasEmptyNotice,
            paginationSummary
          };
        });
      }
    );

    // Ca 2b: Giữ request xóa khu, điều hướng sang /profile, thả response archive
    await s.caseRun(
      'SUPP-ARCHIVE-LATE-RESPONSE-AFTER-UNMOUNT',
      G1,
      'Bấm xóa khu, request PATCH bị giữ mạng, người dùng điều hướng sang /profile, sau đó response trả về',
      'Tạo 1 khu. Vào danh sách. Bấm xóa và confirm dialog (request PATCH bị giữ bởi patchGate). Bấm link "Hồ sơ" trong sidebar. Thả patchGate.',
      'Kỳ vọng: Không có alert "Đã xóa khu canh tác" khi đã unmount. Không crash React, URL giữ nguyên /profile.',
      async () => {
        await s.CultivationArea.deleteMany({ user: testUserDoc._id });
        await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Archive Unmount Test', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          areaSizeM2: 10000, location: 'An Giang', currentStage: 'growing', status: 'active'
        });

        const patchGate = latch();
        return await withPage({ patchGate }, async p => {
          let alertTriggered = null;
          p.page.on('dialog', async d => {
            alertTriggered = d.message();
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas`);
          await p.page.waitForSelector('text=Quản lý khu canh tác');
          await p.page.waitForSelector('text=Khu Archive Unmount Test');

          // Bấm nút xóa (dialog confirm hiện lên, on('dialog') bấm accept)
          const bCard = p.page.locator('div.rounded-2xl', { hasText: 'Khu Archive Unmount Test' });
          const deleteBtn = bCard.locator('button[title="Xóa khu canh tác"], button[aria-label="Xóa"]');
          await deleteBtn.click();
          await p.page.waitForTimeout(300);

          // Rời trang trong cùng document: bấm link sidebar /profile
          alertTriggered = null; // reset before navigation
          await p.page.locator('aside nav a[href="/profile"]').click();
          await p.page.waitForURL('**/profile', { timeout: 6000 });
          await p.page.waitForTimeout(200);

          // Thả patchGate
          patchGate.release();
          await observer.handler(p.page, 'list:handleDelete');

          const finalUrl = p.page.url();
          s.observe({ alertTriggered, finalUrl });

          s.assert.equal(alertTriggered, null, `Không được alert sau khi đã unmount, thực tế alert: "${alertTriggered}"`);
          s.assert.ok(finalUrl.includes('/profile'), `Phải ở lại /profile, thực tế: "${finalUrl}"`);

          return { alertTriggered, finalUrl };
        });
      }
    );

    // =========================================================================
    // NHÓM 2: RACE STATS & UNMOUNT
    // =========================================================================
    const G2 = 'NHOM-2-RACE-STATS-UNMOUNT';

    // Ca 3: Race thống kê: gọi backend, lưu sẵn response chứa 1 khu, giữ RESPONSE đó.
    // Archive khu, nhận response mới chứa 0 khu, sau đó thả response cũ. UI phải tiếp tục hiển thị 0.
    await s.caseRun(
      'SUPP-STATS-RACE-STALE-RESPONSE-IGNORED',
      G2,
      'Lưu sẵn RESPONSE /stats chứa 1 khu và giữ nó. Archive khu, nhận response mới (0 khu), thả response cũ',
      'Giữ RESPONSE đầu tiên (đã có body 1 khu). Archive khu cuối -> /stats thứ hai trả về 0 khu và cập nhật UI thành 0. Thả response cũ.',
      'Kỳ vọng: UI tiếp tục hiển thị 0. Response cũ không được ghi đè làm sống lại số liệu cũ.',
      async () => {
        await s.CultivationArea.deleteMany({ user: testUserDoc._id });
        await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Đơn Lẻ Cuối Cùng', cropType: 'rice', areaSize: 2, areaUnit: 'ha',
          areaSizeM2: 20000, location: 'Đồng', currentStage: 'growing', status: 'active'
        });

        const holdFirstStatsResponse = latch();
        let capturedStaleData = null;

        return await withPage({
          holdFirstStatsResponse,
          firstStatsResponseCaptured: (data) => { capturedStaleData = data; }
        }, async p => {
          p.page.on('dialog', async d => { await d.accept(); });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas`);
          await p.page.waitForSelector('text=Quản lý khu canh tác');
          await p.page.waitForSelector('text=Khu Đơn Lẻ Cuối Cùng');

          // Lúc này request 1 đã gửi tới backend, backend đã trả về data chứa 1 khu,
          // và response đang BỊ GIỮ bởi holdFirstStatsResponse.
          s.observe({ capturedStaleData });

          // Người dùng bấm xóa khu duy nhất
          const card = p.page.locator('div.rounded-2xl', { hasText: 'Khu Đơn Lẻ Cuối Cùng' });
          const deleteBtn = card.locator('button[title="Xóa khu canh tác"], button[aria-label="Xóa"]');

          // Thao tác xóa sẽ trigger /archive, rồi trigger fetchHeroStats() mới
          // Request /stats mới này KHÔNG bị giữ, sẽ về trước và trả về 0 khu.
          const archivePromise = p.page.waitForResponse(r => r.url().includes('/archive') && r.status() === 200);
          const newStatsPromise = p.page.waitForResponse(r => r.url().includes('/stats') && r.status() === 200);
          await deleteBtn.click();
          await archivePromise;
          await newStatsPromise;
          await p.page.waitForTimeout(400);

          let statsAfterArchive = await p.page.locator('.text-3xl.font-black').allInnerTexts();
          s.observe({ statsAfterArchive });
          s.assert.equal(statsAfterArchive[0], '0', 'Hero stats phải hiển thị 0 khu sau khi xóa');

          // Bây giờ THẢ response /stats cũ (chứa 1 khu)
          holdFirstStatsResponse.release();
          await p.page.waitForTimeout(600);

          let statsAfterReleaseOld = await p.page.locator('.text-3xl.font-black').allInnerTexts();
          s.observe({ statsAfterReleaseOld });

          // Hợp đồng đúng: Hero stats phải tiếp tục hiển thị 0 khu / 0 ha!
          const isOverwrittenByStale = statsAfterReleaseOld[0] === '1' || statsAfterReleaseOld[1] === '2 ha';

          s.assert.equal(
            statsAfterReleaseOld[0],
            '0',
            `Expected Hero stats to maintain "0" areas, but stale response overwrote UI to "${statsAfterReleaseOld[0]}"`
          );

          return {
            capturedStaleData,
            statsAfterArchive,
            statsAfterReleaseOld,
            isOverwrittenByStale
          };
        });
      }
    );

    // Ca 4: Kiểm tra response /stats sau unmount không gọi setState bằng quan sát trực tiếp setter
    await s.caseRun(
      'SUPP-STATS-UNMOUNT-NO-STATE-UPDATE', G2,
      'Real stats response positive control, then late stats after same-document unmount',
      'Observe actual setter from mounted backend response. Remount list, hold another response, unmount, release and await handler finally.',
      'Mounted response invokes actual setter; late unmounted response completes without setter or render error.',
      async () => {
        const options = { statsResponseGate: latch() };
        return withPage(options, async p => {
          await h.seed(p, testToken, testUser);
          await p.page.goto(front() + '/cultivation-areas');
          const controlId = await observer.begin(p.page, 'list:fetchHeroStats');
          options.statsResponseGate.release();
          await observer.done(p.page, controlId);
          const control = await p.page.evaluate(() => window.__qaEvents.filter(e => e.type === 'setter' && e.name === 'heroStats'));
          s.assert.ok(control.length > 0, 'Real mounted response must call the actual heroStats setter');
          s.assert.ok(control.every(e => !e.unmounted));
          await appNavigate(p.page, '/profile');
          await p.page.waitForURL('**/profile');
          options.statsResponseGate = latch();
          await appNavigate(p.page, '/cultivation-areas');
          const lateId = await observer.begin(p.page, 'list:fetchHeroStats', 2);
          await p.page.locator('aside nav a[href="/profile"]').click();
          await p.page.waitForURL('**/profile');
          await p.page.evaluate(() => { window.__listPageUnmounted = true; });
          options.statsResponseGate.release();
          await observer.done(p.page, lateId);
          const calls = await p.page.evaluate(() => window.__qaEvents.filter(e => e.type === 'setter' && e.unmounted));
          s.assert.deepEqual(calls, [], 'No actual setter invocation after unmount');
          s.assert.ok((await p.page.locator('body').innerText()).length > 0);
          return { mountedResponseSetterCalls: control.length, lateHandlerCompleted: true, unmountedSetterCalls: calls };
        });
      }
    );
    // =========================================================================
    // NHÓM 3: RESPONSE TẠO/SỬA MUỘN & RETRY (Unmount, Session Switch, Double Edit, Retry 500)
    // =========================================================================
    const G3 = 'NHOM-3-LATE-RESPONSE-RETRY';

    // Ca 5: Giữ request tạo khu, rời trang trong cùng document, thả response phiên A
    await s.caseRun(
      'SUPP-CREATE-LATE-RESPONSE-AFTER-UNMOUNT',
      G3,
      'Submit tạo khu, giữ request, bấm link rời trang trong cùng document, thả response 201',
      'Điền form tạo. Giữ POST bằng gate. Submit. Bấm link "Hồ sơ" trong sidebar. Thả gate POST.',
      'Kỳ vọng: Không alert thành công và không navigate về danh sách từ request cũ.',
      async () => {
        const createGate = latch();
        return await withPage({ postGate: createGate }, async p => {
          let alertTriggered = null;
          p.page.on('dialog', async d => {
            alertTriggered = d.message();
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/create`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Vườn Unmount Pending');
          await p.page.click('#field-cropType');
          await p.page.waitForSelector('li:has-text("Lúa")');
          await p.page.click('li:has-text("Lúa")');
          await p.page.fill('#field-areaSize', '1');
          await p.page.fill('#field-location', 'Hậu Giang');
          await p.page.selectOption('#field-currentStage', 'growing');

          // Submit form (request POST sẽ bị giữ bởi createGate)
          await p.page.click('button[type="submit"]');
          await p.page.waitForTimeout(300);

          // Rời trang unmount: bấm link trong cùng document (sidebar a[href="/profile"])
          await p.page.locator('aside nav a[href="/profile"]').click();
          await p.page.waitForURL('**/profile', { timeout: 6000 });
          await p.page.waitForTimeout(200);

          // Thả gate POST
          createGate.release();
          await observer.handler(p.page, 'create:handleSubmit');

          const finalUrl = p.page.url();
          s.observe({ alertTriggered, finalUrl });

          s.assert.equal(alertTriggered, null, `Expected NO alert after unmount, but got: "${alertTriggered}"`);
          s.assert.ok(finalUrl.includes('/profile'), `Expected to stay on /profile, but was redirected to "${finalUrl}"`);

          return { alertTriggered, finalUrl };
        });
      }
    );

    // Ca 6: Giữ request sửa khu, rời trang trong cùng document, thả response phiên A
    await s.caseRun(
      'SUPP-EDIT-LATE-RESPONSE-AFTER-UNMOUNT',
      G3,
      'Submit sửa khu, giữ request, bấm link rời trang trong cùng document, thả response 200',
      'Vào trang sửa. Giữ PUT bằng gate. Submit. Bấm link "Hồ sơ" trong sidebar. Thả gate PUT.',
      'Kỳ vọng: Không alert thành công và không navigate về danh sách từ request cũ.',
      async () => {
        const doc = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Sửa Late Unmount', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          areaSizeM2: 10000, location: 'Vị trí', currentStage: 'growing', status: 'active'
        });

        const putGate = latch();
        return await withPage({ putGate }, async p => {
          let alertTriggered = null;
          p.page.on('dialog', async d => {
            alertTriggered = d.message();
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/${doc._id}/edit`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Khu Sửa Đã Đổi Tên Unmount');
          await p.page.click('button[type="submit"]');
          await p.page.waitForTimeout(300);

          // Rời trang trong cùng document
          await p.page.locator('aside nav a[href="/profile"]').click();
          await p.page.waitForURL('**/profile', { timeout: 6000 });
          await p.page.waitForTimeout(200);

          // Thả gate PUT
          putGate.release();
          await observer.handler(p.page, 'edit:handleSubmit');

          const finalUrl = p.page.url();
          s.observe({ alertTriggered, finalUrl });

          s.assert.equal(alertTriggered, null, `Expected NO alert after unmount on edit, but got: "${alertTriggered}"`);
          s.assert.ok(finalUrl.includes('/profile'), `Expected to stay on /profile, but was redirected to "${finalUrl}"`);

          return { alertTriggered, finalUrl };
        });
      }
    );

    // Ca 7: Giữ request tạo khu User A, đổi phiên sang User B theo cơ chế ứng dụng, thả response User A (201)
    await s.caseRun(
      'SUPP-CREATE-LATE-RESPONSE-SESSION-SWITCH',
      G3,
      'User A submit tạo khu bị trễ mạng. Ứng dụng đổi sang phiên User B. Response tạo của User A về sau đó',
      'Điền form User A. Giữ POST bằng gate. Submit. Gọi AuthContext.login(UserB). Xác nhận revision đổi. Thả gate POST. Kiểm tra form User B sử dụng được, không kẹt isSubmitting/submittingRef.',
      'Kỳ vọng: Không có alert hay điều hướng từ User A. Form trên phiên User B sử dụng được, không kẹt disable, User B submit thành công.',
      async () => {
        const createGate = latch();
        return await withPage({ postGate: createGate }, async p => {
          const dialogs = [];
          p.page.on('dialog', async d => {
            dialogs.push(d.message());
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/create`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Vườn Của User A');
          await p.page.click('#field-cropType');
          await p.page.waitForSelector('li:has-text("Lúa")');
          await p.page.click('li:has-text("Lúa")');
          await p.page.fill('#field-areaSize', '1.2');
          await p.page.fill('#field-location', 'Cần Thơ');
          await p.page.selectOption('#field-currentStage', 'growing');

          await p.page.click('button[type="submit"]');
          await p.page.waitForTimeout(300);

          // Chuyển sang phiên User B bằng cơ chế AuthContext.login trong cùng document
          const switchRes = await appSwitchSession(p.page, userB, tokenB);
          s.observe({ switchRes });
          s.assert.ok(switchRes.switched, 'Phải chuyển phiên thành công');
          s.assert.equal(switchRes.currentUserEmail, userB.email, 'User hiện tại phải là User B');

          // Thả gate POST của User A (trả về 201 muộn)
          createGate.release();
          await observer.handler(p.page, 'create:handleSubmit');

          s.observe({ dialogsBeforeSubmitB: [...dialogs] });
          s.assert.equal(dialogs.length, 0, `Expected NO alert on User B session, but got: "${dialogs.join(', ')}"`);
          s.assert.ok(p.page.url().includes('/cultivation-areas/create'), 'Không được navigate về danh sách từ request của User A');

          // FORM CỦA USER B PHẢI SỬ DỤNG ĐƯỢC: không bị disable, không kẹt submittingRef
          const isButtonDisabled = await p.page.locator('button[type="submit"]').isDisabled();
          s.assert.equal(isButtonDisabled, false, 'Form phiên User B phải mở khóa (không kẹt isSubmitting/disabled)');

          // User B điền và submit form của chính mình
          await p.page.fill('#field-name', 'Vườn Mới Của User B');
          await p.page.click('button[type="submit"]');
          await p.page.waitForURL('**/cultivation-areas', { timeout: 6000 });

          s.assert.ok(dialogs.includes('Tạo khu canh tác thành công.'), 'User B phải tạo thành công');
          return { dialogs, userBSubmitSuccess: true };
        });
      }
    );

    // Ca 8: Giữ request sửa khu User A, đổi phiên sang User B theo cơ chế ứng dụng, thả response User A (lỗi 500)
    await s.caseRun(
      'SUPP-EDIT-LATE-RESPONSE-SESSION-SWITCH',
      G3,
      'User A submit sửa khu bị trễ mạng. Ứng dụng đổi sang phiên User B. Response sửa của User A về lỗi 500 sau đó',
      'Vào form sửa User A. Giữ PUT bằng gate. Submit. Gọi AuthContext.login(UserB). Thả gate PUT với lỗi 500. Kiểm tra không alert/apiError User A và form không kẹt.',
      'Kỳ vọng: Không có alert hay lỗi gián đoạn phiên User B. Form không kẹt isSubmitting.',
      async () => {
        const doc = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Sửa Session Switch', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          areaSizeM2: 10000, location: 'Vị trí', currentStage: 'growing', status: 'active'
        });

        const putGate = latch();
        return await withPage({ putGate }, async p => {
          let alertTriggered = null;
          p.page.on('dialog', async d => {
            alertTriggered = d.message();
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/${doc._id}/edit`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Khu Sửa Đổi Tên Session Switch');
          await p.page.click('button[type="submit"]');
          await p.page.waitForTimeout(300);

          // Chuyển sang phiên User B
          const switchRes = await appSwitchSession(p.page, userB, tokenB);
          s.observe({ switchRes });
          s.assert.ok(switchRes.switched, 'Phải chuyển phiên thành công');
          s.assert.equal(switchRes.currentUserEmail, userB.email, 'User hiện tại phải là User B');

          // Thả gate PUT của User A với lỗi 500
          putGate.release({ errorStatus: 500, errorMessage: 'Lỗi 500 phiên A' });
          await observer.handler(p.page, 'edit:handleSubmit');

          s.assert.ok(!(await p.page.locator('body').innerText()).includes("Lỗi 500 phiên A"), 'Old-session API error must be absent');
          s.observe({ alertTriggered });
          s.assert.equal(alertTriggered, null, `Expected NO alert on User B session on edit error, but got: "${alertTriggered}"`);

          const isButtonDisabled = await p.page.locator('button[type="submit"]').isDisabled();
          s.assert.equal(isButtonDisabled, false, 'Form phiên User B phải mở khóa sau khi request cũ trả về lỗi');

          return { alertTriggered, switchRes, formUsable: !isButtonDisabled };
        });
      }
    );

    // Ca 8b: Race tải chi tiết trang sửa giữa khu A và B: A về sau không ghi đè B
    await s.caseRun(
      'SUPP-EDIT-DETAIL-LOAD-RACE-BETWEEN-AREAS',
      G3,
      'Mở trang sửa khu A, GET khu A bị trễ mạng. Chuyển sang sửa khu B trong cùng component; B về trước, A về sau',
      'Tạo khu A ("Vườn Lúa Cũ A") và khu B ("Vườn Bắp Mới B"). Giữ GET khu A. Mở /edit A. Điều hướng sang /edit B trong cùng component. B tải xong hiển thị "Vườn Bắp Mới B". Thả GET khu A.',
      'Kỳ vọng: Form giữ nguyên dữ liệu Khu B, không bị Khu A ghi đè, không có lỗi từ Khu A, spinner tắt chuẩn.',
      async () => {
        await s.CultivationArea.deleteMany({ user: testUserDoc._id });
        const areaA = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Vườn Lúa Cũ A', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          areaSizeM2: 10000, location: 'Đồng Cũ A', currentStage: 'growing', status: 'active'
        });
        const areaB = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Vườn Bắp Mới B', cropType: 'corn', areaSize: 2, areaUnit: 'ha',
          areaSizeM2: 20000, location: 'Đồng Mới B', currentStage: 'harvesting', status: 'active'
        });

        const getDetailGateA = latch();
        return await withPage({
          getDetailGate: getDetailGateA,
          getDetailGateId: areaA._id.toString()
        }, async p => {
          await h.seed(p, testToken, testUser);
          // 1. Vào /edit của khu A (request GET /cultivation-areas/:idA sẽ bị giữ bởi getDetailGateA)
          await p.page.goto(`${front()}/cultivation-areas/${areaA._id}/edit`);
          await p.page.waitForSelector('text=Đang tải thông tin khu canh tác...');

          // 2. Chuyển sang /edit của khu B trong cùng component qua client router
          await appNavigate(p.page, `/cultivation-areas/${areaB._id}/edit`);
          await p.page.waitForSelector('#field-name');
          const nameB = await p.page.inputValue('#field-name');
          s.assert.equal(nameB, 'Vườn Bắp Mới B', 'Khu B phải tải xong và hiển thị đúng tên trên form');

          // 3. Thả GET khu A (về muộn sau khi khu B đã tải xong)
          const responsePromise = p.page.waitForResponse(r => r.url().includes(`/api/cultivation-areas/${areaA._id}`));
          getDetailGateA.release();
          const resA = await responsePromise;
          s.assert.equal(resA.status(), 200, 'GET khu A phải trả về 200');
          await observer.handler(p.page, 'edit:fetchData');

          const finalName = await p.page.inputValue('#field-name');
          s.assert.equal(await p.page.inputValue('#field-areaSize'), '2');
          s.assert.equal(await p.page.inputValue('#field-location'), areaB.location);
          s.assert.equal(await p.page.inputValue('#field-currentStage'), 'harvesting');
          s.observe({ nameB, finalName });

          s.assert.equal(
            finalName,
            'Vườn Bắp Mới B',
            `Form phải giữ dữ liệu Khu B, thực tế bị ghi đè thành: "${finalName}"`
          );

          return { nameB, finalName, preservedB: finalName === 'Vườn Bắp Mới B' };
        });
      }
    );

    // Ca 9: Double-submit trên trang chỉnh sửa (CultivationAreaEditPage.jsx)
    await s.caseRun(
      'SUPP-EDIT-DOUBLE-SUBMIT-GUARD',
      G3,
      'Người dùng kích hoạt 2 submit liên tiếp trên trang sửa khu khi request PUT đang pending',
      'Tạo 1 khu. Vào /edit. Giữ PUT bằng gate. Dispatch 2 sự kiện submit. Thả gate.',
      'Kỳ vọng: Chỉ duy nhất 1 request PUT được gửi đi nhờ khóa submittingRef.',
      async () => {
        const doc = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Sửa Double Submit', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          areaSizeM2: 10000, location: 'Long An', currentStage: 'growing', status: 'active'
        });

        const putGate = latch();
        return await withPage({ putGate }, async p => {
          let dialogCount = 0;
          p.page.on('dialog', async d => { dialogCount++; await d.accept(); });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/${doc._id}/edit`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Khu Sửa Đã Đổi Tên');
          await p.page.fill('#field-areaSize', '2.5');

          // Dispatch 2 submit events while locked
          await p.page.evaluate(() => {
            const form = document.querySelector('form');
            form.requestSubmit();
            form.requestSubmit();
          });
          await p.page.waitForTimeout(300);

          const pendingPuts = p.cultivationLogs.filter(l => l.method === 'PUT' && l.pending);
          s.observe({ pendingPutsCount: pendingPuts.length });

          putGate.release();
          await p.page.waitForTimeout(600);

          const totalPutsDispatched = p.cultivationLogs.filter(l => l.method === 'PUT').length;
          s.observe({ totalPutsDispatched });

          s.assert.equal(totalPutsDispatched, 1, `Expected only 1 PUT request, but got ${totalPutsDispatched}`);

          return { pendingPutsCount: pendingPuts.length, totalPutsDispatched };
        });
      }
    );

    // Ca 10: Retry sau lỗi server 500 trên trang tạo
    await s.caseRun(
      'SUPP-CREATE-RETRY-AFTER-SERVER-500',
      G3,
      'Lần 1 submit bị lỗi server 500 mạng. Sau đó người dùng bấm submit lại lần 2',
      'Điền form. Lần 1: inject error 500 -> hiển thị lỗi đỏ, mở khóa submit. Lần 2: server trả 201 thành công.',
      'Kỳ vọng: Submit lần 2 thành công, tạo bản ghi trong DB, nhận alert thành công và điều hướng.',
      async () => {
        let attempts = 0;
        return await withPage({
          injectError: (req, url) => {
            if (req.method() === 'POST' && url.pathname === '/api/cultivation-areas') {
              attempts++;
              if (attempts === 1) return 500; // chỉ lỗi lần 1
            }
            return null;
          }
        }, async p => {
          let successAlert = false;
          p.page.on('dialog', async d => {
            if (d.message().includes('thành công')) successAlert = true;
            await d.accept();
          });

          await h.seed(p, testToken, testUser);
          await p.page.goto(`${front()}/cultivation-areas/create`);
          await p.page.waitForSelector('#field-name');

          await p.page.fill('#field-name', 'Vườn Thử Lại Sau 500');
          await p.page.click('#field-cropType');
          await p.page.waitForSelector('li:has-text("Bắp")');
          await p.page.click('li:has-text("Bắp")');
          await p.page.fill('#field-areaSize', '1.5');
          await p.page.fill('#field-location', 'Đồng Nai');
          await p.page.selectOption('#field-currentStage', 'growing');

          // Submit lần 1 -> nhận 500
          await p.page.click('button[type="submit"]');
          await p.page.waitForTimeout(500);

          const hasErrorBanner = await p.page.locator('.bg-red-50').isVisible();
          const errorMsg = hasErrorBanner ? await p.page.locator('.bg-red-50').innerText() : null;
          s.observe({ attempt1: { hasErrorBanner, errorMsg } });

          // Submit lần 2 -> thành công
          await p.page.click('button[type="submit"]');
          await p.page.waitForURL('**/cultivation-areas', { timeout: 6000 });

          const createdDoc = await s.CultivationArea.findOne({ user: testUserDoc._id, name: 'Vườn Thử Lại Sau 500' });
          s.observe({ attempt2: { successAlert, docCreated: !!createdDoc } });

          s.assert.ok(hasErrorBanner, 'Lần 1 phải có banner lỗi đỏ');
          s.assert.ok(successAlert, 'Lần 2 phải nhận alert thành công');
          s.assert.ok(createdDoc, 'DB phải có bản ghi được tạo sau lần 2');

          return { retriedAfterServer500Successfully: true, docId: createdDoc?._id?.toString() };
        });
      }
    );

    // =========================================================================
    // NHÓM 4: TỌA ĐỘ SAI KIỂU (Boolean, Array, Object in lat/lng, Array in coordinates)
    // =========================================================================
    const G4 = 'NHOM-4-COORDINATES-TYPE-VALIDATION';

    const baseArea = (extra = {}) => ({
      name: 'Vườn Tọa Độ Type Test',
      cropType: 'rice',
      areaSize: 1,
      areaUnit: 'ha',
      location: 'Ấp 1, Xã Bình Thành',
      currentStage: 'growing',
      ...extra
    });

    // Ca 11: POST với latitude: true (boolean)
    await s.caseRun(
      'SUPP-COORD-CREATE-BOOLEAN-REJECTED',
      G4,
      'POST /api/cultivation-areas với latitude=true (boolean)',
      'Gửi JSON latitude: true, longitude: 106.5',
      'Kỳ vọng: HTTP 400 Bad Request (không được tự ép thành số 1), 0 upload, 0 bản ghi',
      async () => {
        const before = await s.CultivationArea.countDocuments({ user: testUserDoc._id });
        const r = await s.request('POST', '/api/cultivation-areas', baseArea({ latitude: true, longitude: 106.5 }), testToken);
        const after = await s.CultivationArea.countDocuments({ user: testUserDoc._id });

        s.observe({ status: r.status, body: r.data, countBefore: before, countAfter: after });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for boolean latitude, got ${r.status}`);
        s.assert.equal(after, before, 'DB không được tạo bản ghi');
        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 12: POST với latitude: [10.5] (mảng) hoặc []
    await s.caseRun(
      'SUPP-COORD-CREATE-ARRAY-REJECTED',
      G4,
      'POST /api/cultivation-areas với latitude=[10.5] (mảng)',
      'Gửi JSON latitude: [10.5], longitude: 106.5',
      'Kỳ vọng: HTTP 400 Bad Request (không ép mảng thành số), 0 upload, 0 bản ghi',
      async () => {
        const before = await s.CultivationArea.countDocuments({ user: testUserDoc._id });
        const r = await s.request('POST', '/api/cultivation-areas', baseArea({ latitude: [10.5], longitude: 106.5 }), testToken);
        const after = await s.CultivationArea.countDocuments({ user: testUserDoc._id });

        s.observe({ status: r.status, body: r.data, countBefore: before, countAfter: after });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for array latitude, got ${r.status}`);
        s.assert.equal(after, before, 'DB không được tạo bản ghi');
        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 13: POST với latitude: { val: 10.5 } (object)
    await s.caseRun(
      'SUPP-COORD-CREATE-OBJECT-REJECTED',
      G4,
      'POST /api/cultivation-areas với latitude={ val: 10.5 } (object)',
      'Gửi JSON latitude: { val: 10.5 }, longitude: 106.5',
      'Kỳ vọng: HTTP 400 Bad Request, 0 upload, 0 bản ghi',
      async () => {
        const before = await s.CultivationArea.countDocuments({ user: testUserDoc._id });
        const r = await s.request('POST', '/api/cultivation-areas', baseArea({ latitude: { val: 10.5 }, longitude: 106.5 }), testToken);
        const after = await s.CultivationArea.countDocuments({ user: testUserDoc._id });

        s.observe({ status: r.status, body: r.data, countBefore: before, countAfter: after });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for object latitude, got ${r.status}`);
        s.assert.equal(after, before, 'DB không được tạo bản ghi');
        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 14: POST với coordinates: [10.5, 106.5] (mảng thay vì object { lat, lng })
    await s.caseRun(
      'SUPP-COORD-CREATE-COORDINATES-ARRAY-REJECTED',
      G4,
      'POST /api/cultivation-areas với coordinates=[10.5, 106.5] (mảng)',
      'Gửi JSON coordinates: [10.5, 106.5]',
      'Kỳ vọng: HTTP 400 Bad Request, 0 upload, 0 bản ghi',
      async () => {
        const before = await s.CultivationArea.countDocuments({ user: testUserDoc._id });
        const r = await s.request('POST', '/api/cultivation-areas', baseArea({ coordinates: [10.5, 106.5] }), testToken);
        const after = await s.CultivationArea.countDocuments({ user: testUserDoc._id });

        s.observe({ status: r.status, body: r.data, countBefore: before, countAfter: after });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for array coordinates, got ${r.status}`);
        s.assert.equal(after, before, 'DB không được tạo bản ghi');
        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 15: PUT với latitude: true (boolean)
    await s.caseRun(
      'SUPP-COORD-UPDATE-BOOLEAN-REJECTED',
      G4,
      'PUT /api/cultivation-areas/:id với latitude=true (boolean)',
      'Tạo khu mẫu có location. Gửi PUT latitude: true, longitude: 106.5',
      'Kỳ vọng: HTTP 400 Bad Request, DB không bị đổi vĩ độ thành 1',
      async () => {
        const doc = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Test Update Boolean', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          location: 'Ấp 1', latitude: 10.5, longitude: 106.5, coordinates: { lat: 10.5, lng: 106.5 }, currentStage: 'growing', status: 'active'
        });

        const r = await s.request('PUT', `/api/cultivation-areas/${doc._id}`, { latitude: true, longitude: 106.5, version: doc.__v }, testToken);
        const afterDoc = await s.CultivationArea.findById(doc._id).lean();

        s.observe({ status: r.status, body: r.data, afterLatitude: afterDoc.latitude });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for boolean latitude update, got ${r.status}`);
        s.assert.equal(afterDoc.latitude, 10.5, 'DB latitude phải giữ nguyên 10.5');

        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 16: PUT với coordinates: [10.5, 106.5] (mảng)
    await s.caseRun(
      'SUPP-COORD-UPDATE-ARRAY-REJECTED',
      G4,
      'PUT /api/cultivation-areas/:id với coordinates=[10.5, 106.5] (mảng)',
      'Tạo khu mẫu có location. Gửi PUT coordinates: [10.5, 106.5]',
      'Kỳ vọng: HTTP 400 Bad Request, DB không đổi',
      async () => {
        const doc = await s.CultivationArea.create({
          user: testUserDoc._id, name: 'Khu Test Update Array', cropType: 'rice', areaSize: 1, areaUnit: 'ha',
          location: 'Ấp 1', latitude: 10.5, longitude: 106.5, coordinates: { lat: 10.5, lng: 106.5 }, currentStage: 'growing', status: 'active'
        });

        const r = await s.request('PUT', `/api/cultivation-areas/${doc._id}`, { coordinates: [10.5, 106.5], version: doc.__v }, testToken);
        const afterDoc = await s.CultivationArea.findById(doc._id).lean();

        s.observe({ status: r.status, body: r.data, afterLatitude: afterDoc.latitude });
        s.assert.equal(r.status, 400, `Expected HTTP 400 for array coordinates update, got ${r.status}`);
        return { status: r.status, rejected: r.status === 400 };
      }
    );

    // Ca 17: Giữ các ca hợp lệ (số 0, chuỗi số multipart, xóa cả cặp)
    await s.caseRun(
      'SUPP-COORD-PRESERVE-VALID-ZERO-AND-CLEAR',
      G4,
      'Kiểm chứng các ca hợp lệ vẫn hoạt động: (0, 0), chuỗi số "10.5", và xóa cả cặp bằng null/rỗng',
      '1. POST tọa độ (0, 0) -> lưu số 0. 2. POST chuỗi số "10.5", "106.5" -> lưu 10.5, 106.5. 3. PUT xóa cả cặp -> lưu null',
      'Kỳ vọng: Cả 3 thao tác đều trả về HTTP 201/200 và dữ liệu DB khớp hoàn toàn.',
      async () => {
        // 1. Tọa độ (0, 0)
        const r1 = await s.request('POST', '/api/cultivation-areas', baseArea({ name: 'Vườn Tọa Độ 0', latitude: 0, longitude: 0 }), testToken);
        s.assert.equal(r1.status, 201);
        const doc1 = await s.CultivationArea.findById(r1.data.data._id || r1.data.data.id).lean();
        s.assert.equal(doc1.latitude, 0);
        s.assert.equal(doc1.longitude, 0);

        // 2. Chuỗi số multipart
        const r2 = await s.request('POST', '/api/cultivation-areas', baseArea({ name: 'Vườn Chuỗi Số', latitude: '10.8231', longitude: '106.6297' }), testToken);
        s.assert.equal(r2.status, 201);
        const doc2 = await s.CultivationArea.findById(r2.data.data._id || r2.data.data.id).lean();
        s.assert.equal(doc2.latitude, 10.8231);
        s.assert.equal(doc2.longitude, 106.6297);

        // 3. PUT xóa cả cặp
        const r3 = await s.request('PUT', `/api/cultivation-areas/${doc2._id}`, { latitude: '', longitude: '', version: doc2.__v }, testToken);
        s.assert.equal(r3.status, 200);
        const doc3 = await s.CultivationArea.findById(doc2._id).lean();
        s.assert.equal(doc3.latitude, null);
        s.assert.equal(doc3.longitude, null);

        return {
          zeroCoordinatesSaved: doc1.latitude === 0 && doc1.longitude === 0,
          stringCoordinatesParsed: doc2.latitude === 10.8231 && doc2.longitude === 106.6297,
          clearedToNull: doc3.latitude === null && doc3.longitude === null
        };
      }
    );

  } catch (err) {
    console.error('Lỗi nghiêm trọng trong suite:', err);
    s.results.push({ id: 'ENVIRONMENT', status: 'BLOCKED', assertion: s.redact(String(err.stack || err.message)) });
  } finally {
    console.log('=== DỌN DẸP TIẾN TRÌNH VÀ TÀI NGUYÊN ===');
    if (s.browser) await s.browser.close();
    if (s.frontendChild && !s.frontendChild.killed) {
      const stop = new Promise(r => s.frontendChild.once('exit', r));
      if (s.frontendChild.connected) s.frontendChild.send('shutdown');
      await stop;
    }
    if (s.server) await new Promise(r => s.server.close(r));
    await s.mongoose.disconnect();
    if (s.mongo) await s.mongo.stop();
    Date.now = s.realNow;

    const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0 };
    for (const r of s.results) counts[r.status] = (counts[r.status] || 0) + 1;

    const byGroup = {};
    for (const r of s.results) {
      byGroup[r.group || 'ENV'] = byGroup[r.group || 'ENV'] || { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0 };
      byGroup[r.group || 'ENV'][r.status]++;
    }

    const evidence = s.redact({
      round: 'QA_SUA_BO_SUNG_KHU_CANH_TAC',
      date: '2026-10-14',
      timezone: 'Asia/Saigon',
      started,
      finished: new Date().toISOString(),
      uniqueCases: new Set(s.results.map(r => r.id)).size,
      counts,
      byGroup,
      results: s.results,
      browserEvidence: s.browserEvidence,
      apiEvidence: s.apiEvidence,
      audit: s.audit,
      limitations: [
        'Router/controller/model gốc chạy trên MongoDB in-memory cách ly (127.0.0.1); không dùng DB thật.',
        'Cloudinary được mock tại biên upload_stream/destroy; không có lưu trữ hay mạng ngoài.',
        'Frontend chạy Vite dev (envFile:false) + Playwright Chromium headless.',
        'Không truy cập bất kỳ tệp .env*; mọi khóa/token là giả lập.'
      ]
    });

    s.fs.writeFileSync(outFile, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
    if (counts.FAIL || counts.BLOCKED || counts['NOT RUN']) process.exitCode = 1;
    console.log(`Đã xuất kết quả kiểm thử vào ${outFile}`);
    console.log('Tổng kết:', counts);
  }
})();
