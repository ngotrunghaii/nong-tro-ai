'use strict';
const s = require('../independent-codex/session.cjs');
const h = require('../independent-codex/browser-helpers.cjs');
const cp = require('node:child_process');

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
  if (u.pathname.startsWith('/cultivation-areas') || ['/', '/login', '/overview', '/admin', '/favicon.svg', '/logo-nth-icon.png', '/logo-nth.png', '/@react-refresh', '/node_modules/vite/dist/client/env.mjs', '/@vite-plugin-pwa/virtual:pwa-register/react'].includes(u.pathname)) {
    return true;
  }
  return ['/src/', '/node_modules/.vite/', '/@vite/', '/@id/', '/assets/', '/pwa/', '/@fs/' + s.cacheDir.replaceAll('\\', '/') + '/'].some(p => u.pathname.startsWith(p));
}

async function createCultivationPage(options = {}) {
  const context = await s.browser.newContext({ serviceWorkers: 'block' });
  const p = {
    context,
    logs: [],
    cultivationLogs: [],
    blocked: [],
    sockets: [],
    pageerrors: [],
    consoleErrors: [],
    expectedBlocks: !!options.safetyProbe,
    options
  };

  await context.routeWebSocket('**', ws => {
    p.sockets.push({ url: ws.url(), blocked: true });
    ws.close();
  });

  await context.route('**', async route => {
    const req = route.request();
    const u = new URL(req.url());

    // 1. Frontend requests: allow valid assets and SPA routes
    if (isFrontendAsset(u)) {
      return route.continue();
    }

    // 2. Reject non-backend requests
    if (u.origin !== back()) {
      p.blocked.push({ path: u.pathname, origin: u.origin, reason: 'origin-or-frontend-path-denied' });
      return route.abort('blockedbyclient');
    }

    const isCultivationApi = u.pathname.startsWith('/api/cultivation-areas');
    const isAuthLogin = req.method() === 'POST' && u.pathname === '/api/auth/login';
    const isAuthMe = req.method() === 'GET' && u.pathname === '/api/auth/me';
    const isDashboard = req.method() === 'GET' && u.pathname === '/api/dashboard/overview';
    const isWeather = req.method() === 'GET' && u.pathname === '/api/weather/overview';

    const isNotification = require('../notify-mount.cjs').list.includes(req.method() + ' ' + u.pathname);
    if (!isCultivationApi && !isAuthLogin && !isAuthMe && !isDashboard && !isWeather && !isNotification) {
      p.blocked.push({ path: u.pathname, method: req.method(), reason: 'cultivation-scope-denied' });
      return route.abort('blockedbyclient');
    }

    // Intercept cultivation area APIs
    if (isCultivationApi) {
      const log = { method: req.method(), path: u.pathname + u.search, pending: true };
      p.logs.push(log);
      p.cultivationLogs.push(log);

      // Fault injection for race test
      if (options.injectError && typeof options.injectError === 'function') {
        const errStatus = options.injectError(req, u);
        if (errStatus) {
          log.pending = false;
          log.status = errStatus;
          return route.fulfill({
            status: errStatus,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Lỗi mô phỏng mạng' })
          });
        }
      }

      // Double-submit latch
      if (options.gate && req.method() === 'POST' && u.pathname === '/api/cultivation-areas') {
        await options.gate.promise;
      }

      // Race condition delay
      if (options.raceDelay && typeof options.raceDelay === 'function') {
        const delayMs = options.raceDelay(req, u);
        if (delayMs > 0) {
          await new Promise(r => setTimeout(r, delayMs));
        }
      }

      // Forward to test backend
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
        return route.fulfill({ status: response.status, contentType: 'application/json', body: text });
      } catch (err) {
        log.pending = false;
        log.error = s.redact(err.message);
        return route.abort('failed');
      }
    }

    // Auth & ancillary endpoints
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

module.exports = async () => {
  const browserUserDoc = await s.createTestUser({
    fullName: 'Nguyen Van Nong Dan',
    email: 'nongdan-ui@codex-qa.invalid'
  });
  const browserUser = {
    _id: browserUserDoc._id.toString(),
    id: browserUserDoc._id.toString(),
    fullName: browserUserDoc.fullName,
    email: browserUserDoc.email,
    role: browserUserDoc.role,
    status: browserUserDoc.status
  };
  const browserToken = s.createToken(browserUserDoc);
  const H = 'HOI-QUY-43';

  // ── UI Case 1: Chọn "Sầu riêng" trong Combobox -> Payload và Lưu ──
  await s.caseRun(
    'UI-CROP-SELECT-DURIAN-COMBOBOX',
    H,
    'Người dùng tạo khu mới, chọn "Sầu riêng" từ gợi ý Combobox',
    'Nhập tên, chọn "Sầu riêng" từ Combobox, nhập diện tích và địa điểm, bấm "Tạo khu canh tác"',
    'Nghiệp vụ mong đợi: Frontend chuyển đổi "Sầu riêng" thành mã enum "durian", backend lưu thành công và điều hướng về danh sách.',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });
      return await withPage(async p => {
        let alertMsg = null;
        p.page.on('dialog', async d => { alertMsg = d.message(); await d.accept(); });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');

        await p.page.fill('#field-name', 'Vườn sầu riêng Ba Tri');
        
        // Click combobox and select 'Sầu riêng'
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Sầu riêng")');
        await p.page.click('li:has-text("Sầu riêng")');

        await p.page.fill('#field-areaSize', '2');
        await p.page.selectOption('#field-areaUnit', 'ha');
        await p.page.fill('#field-location', 'Ấp 1, Ba Tri, Bến Tre');
        await p.page.selectOption('#field-currentStage', 'growing');

        const [req] = await Promise.all([
          p.page.waitForRequest(r => r.url().includes('/api/cultivation-areas') && r.method() === 'POST'),
          p.page.click('button[type="submit"]')
        ]);

        const postData = req.postData();
        await p.page.waitForTimeout(500);

        const isStayedOnCreate = p.page.url().includes('/cultivation-areas/create');
        const errorVisible = await p.page.locator('.bg-red-50').isVisible();
        const errorText = errorVisible ? await p.page.locator('.bg-red-50').innerText() : null;

        s.observe({
          sentPayloadSnippet: postData?.slice(0, 300),
          cropTypeIncluded: postData?.includes('Sầu riêng'),
          errorText,
          isStayedOnCreate
        });

        // Hợp đồng đúng: Payload phải gửi mã durian (không gửi chuỗi tiếng Việt), form không báo lỗi
        s.assert.equal(
          postData?.includes('durian') && !postData?.includes('Sầu riêng'),
          true,
          `Expected payload to contain enum code "durian" and not raw "Sầu riêng", but got: ${postData?.slice(0, 300)} (error: ${errorText})`
        );

        const createdDoc = await s.CultivationArea.findOne({ user: browserUser._id, name: 'Vườn sầu riêng Ba Tri' });
        s.assert.ok(createdDoc, 'Bản ghi phải được lưu thành công vào DB');
        s.assert.equal(createdDoc.cropType, 'durian');

        return {
          sentCropType: 'durian',
          savedSuccess: true,
          id: createdDoc._id.toString()
        };
      });
    }
  );

  // ── UI Case 2: 51 khu canh tác và thống kê toàn bộ khu ──
  await s.caseRun(
    'UI-HERO-STATS-51-AREAS-CAPPED',
    H,
    'Tài khoản có 51 khu canh tác. Thẻ thống kê Hero phản ánh toàn bộ 51 khu',
    'Tạo 51 khu cho browserUser (50 khu lúa 1 ha, 1 khu bắp 5 ha là khu cũ nhất). Truy cập /cultivation-areas',
    'Nghiệp vụ mong đợi: Tổng diện tích = 55 ha; Loại cây trồng = 2.',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      const batch = [];
      // Khu cũ nhất: bắp 5 ha
      batch.push({
        user: browserUserDoc._id,
        name: 'Rẫy bắp ngoài bãi 51',
        cropType: 'corn',
        areaSize: 5,
        areaUnit: 'ha',
        areaSizeM2: 50000,
        location: 'Bãi bồi',
        currentStage: 'growing',
        status: 'active',
        createdAt: new Date(Date.UTC(2025, 0, 1))
      });
      // 50 khu lúa 1 ha mới hơn
      for (let i = 1; i <= 50; i++) {
        batch.push({
          user: browserUserDoc._id,
          name: `Ruộng lúa số ${i}`,
          cropType: 'rice',
          areaSize: 1,
          areaUnit: 'ha',
          areaSizeM2: 10000,
          location: `Vị trí ruộng ${i}`,
          currentStage: 'growing',
          status: 'active',
          createdAt: new Date(Date.UTC(2026, 1, 1, 0, 0, i))
        });
      }
      await s.CultivationArea.collection.insertMany(batch);

      return await withPage(async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Quản lý khu canh tác');
        await p.page.waitForTimeout(600);

        const statCardValues = await p.page.locator('.text-3xl.font-black').allInnerTexts();
        const totalAreasText = statCardValues[0];
        const totalAreaText = statCardValues[1];
        const uniqueCropsText = statCardValues[2];

        s.observe({
          heroStats: {
            totalAreas: totalAreasText,
            totalArea: totalAreaText,
            uniqueCrops: uniqueCropsText
          }
        });

        s.assert.equal(
          totalAreaText,
          '55 ha',
          `Expected total area across all 51 areas to be 55 ha, but got "${totalAreaText}"`
        );
        s.assert.equal(
          uniqueCropsText,
          '2',
          `Expected 2 unique crop types (rice, corn), but got "${uniqueCropsText}"`
        );

        return {
          totalAreas: totalAreasText,
          totalArea: totalAreaText,
          uniqueCrops: uniqueCropsText
        };
      });
    }
  );

  // ── UI Case 3: Quy đổi 1 ha và 1.000 m² trên giao diện ──
  await s.caseRun(
    'UI-HERO-STATS-MIXED-UNITS-NAIVE-SUM',
    H,
    'Tài khoản có 1 khu 1 ha và 1 khu 1.000 m²',
    'Tạo đúng 2 khu: 1 ha và 1.000 m². Truy cập /cultivation-areas',
    'Nghiệp vụ mong đợi: 1 ha + 1.000 m² = 1,1 ha (hiển thị "1.1 ha" hoặc "1,1 ha").',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Khu A Một Hécta',
        cropType: 'durian',
        areaSize: 1,
        areaUnit: 'ha',
        areaSizeM2: 10000,
        location: 'Vườn A',
        currentStage: 'growing',
        status: 'active'
      });

      await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Khu B Một Ngàn Mét Vuông',
        cropType: 'vegetable',
        areaSize: 1000,
        areaUnit: 'm2',
        areaSizeM2: 1000,
        location: 'Vườn B',
        currentStage: 'growing',
        status: 'active'
      });

      return await withPage(async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Quản lý khu canh tác');
        await p.page.waitForTimeout(600);

        const statCardValues = await p.page.locator('.text-3xl.font-black').allInnerTexts();
        const totalAreaRendered = statCardValues[1];

        s.observe({ totalAreaRendered });

        // Both spellings are allowed by the expectation above; the site now writes decimals the Vietnamese way.
        s.assert.ok(
          ['1.1 ha', '1,1 ha'].includes(totalAreaRendered),
          `Expected total area of 1 ha + 1000 m2 to be standardized as "1,1 ha", but got "${totalAreaRendered}"`
        );

        return {
          actualRendered: totalAreaRendered,
          expectedMath: '1.1 ha'
        };
      });
    }
  );

  // ── UI Case 4: Hai sự kiện submit khi request đang chờ ──
  await s.caseRun(
    'UI-DOUBLE-SUBMIT-DUPLICATION',
    H,
    'Người dùng kích hoạt 2 sự kiện submit nhanh khi request tạo đang pending',
    'Điền form hợp lệ, giữ request bằng gate, kích hoạt 2 sự kiện submit, sau đó release gate',
    'Nghiệp vụ mong đợi: Khóa submit đồng bộ (ref), chỉ gửi 1 request POST và tạo đúng 1 bản ghi trong DB.',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      const submitGate = latch();
      return await withPage({ gate: submitGate }, async p => {
        let dialogCount = 0;
        p.page.on('dialog', async d => { dialogCount++; await d.accept(); });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');

        await p.page.fill('#field-name', 'Khu kiểm thử Double Submit');
        
        // Select crop type from combobox
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Sầu riêng")');
        await p.page.click('li:has-text("Sầu riêng")');

        await p.page.fill('#field-areaSize', '1.5');
        await p.page.fill('#field-location', 'Đồng Nai');
        await p.page.selectOption('#field-currentStage', 'growing');

        // Dispatch 2 submit events while gate is locked
        await p.page.evaluate(() => {
          const form = document.querySelector('form');
          form.requestSubmit();
          form.requestSubmit();
        });

        await p.page.waitForTimeout(400);

        const pendingPostRequests = p.cultivationLogs.filter(l => l.method === 'POST' && l.pending);
        s.observe({ pendingRequestsCount: pendingPostRequests.length });

        // Release gate
        submitGate.release();
        await p.page.waitForTimeout(600);

        const dbRecords = await s.CultivationArea.find({ user: browserUser._id, name: 'Khu kiểm thử Double Submit' });
        s.observe({ dbRecordsCreated: dbRecords.length });

        s.assert.equal(
          dbRecords.length,
          1,
          `Expected submission lock to prevent duplicates (1 record), but system created ${dbRecords.length} duplicate records in DB`
        );

        return {
          pendingDispatched: pendingPostRequests.length,
          duplicateRecordsCreated: dbRecords.length
        };
      });
    }
  );

  // ── UI Case 5: Race condition khi đổi bộ lọc nhanh ──
  await s.caseRun(
    'UI-FILTER-RACE-CONDITION-OVERWRITE',
    H,
    'Đổi bộ lọc nhanh, request cũ (chậm hơn) về sau ghi đè request mới',
    'Tạo 1 khu rice và 1 khu cassava. Chọn lọc rice (trễ 400ms), rồi chọn ngay sang cassava (30ms)',
    'Nghiệp vụ mong đợi: Giao diện hiển thị đúng thẻ Mì của bộ lọc mới đang chọn, không bị response cũ ghi đè.',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Rẫy Mì Tân Lập',
        cropType: 'cassava',
        areaSize: 2,
        areaUnit: 'ha',
        areaSizeM2: 20000,
        location: 'Tây Ninh',
        currentStage: 'growing',
        status: 'active'
      });

      await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Ruộng Lúa Hương Sen',
        cropType: 'rice',
        areaSize: 3,
        areaUnit: 'ha',
        areaSizeM2: 30000,
        location: 'Đồng Tháp',
        currentStage: 'growing',
        status: 'active'
      });

      return await withPage({
        raceDelay: (req, url) => {
          if (url.searchParams.get('cropType') === 'rice') return 400;
          if (url.searchParams.get('cropType') === 'cassava') return 30;
          return 0;
        }
      }, async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Quản lý khu canh tác');
        await p.page.waitForTimeout(500);

        // Step 1: User switches filter to "Lúa"
        const cropSelect = p.page.locator('select').filter({ hasText: 'Tất cả loại cây' });
        await cropSelect.selectOption({ label: 'Lúa' });

        // Step 2: Very quickly, user switches filter to "Mì / sắn"
        await p.page.waitForTimeout(50);
        await cropSelect.selectOption({ label: 'Mì / Sắn' });

        // Wait for both requests to finish
        await p.page.waitForTimeout(800);

        const cardTitles = await p.page.locator('h3').allInnerTexts();
        const currentSelectedOption = await cropSelect.inputValue();

        const hasLúaCard = cardTitles.some(t => t.includes('Lúa'));
        const hasMìCard = cardTitles.some(t => t.includes('Mì'));

        s.observe({
          filterDropdownValue: currentSelectedOption,
          visibleCardsOnUI: cardTitles,
          hasLúaCard,
          hasMìCard
        });

        s.assert.ok(
          hasMìCard && !hasLúaCard,
          `Expected UI to show "Rẫy Mì Tân Lập" matching active filter "Mì / sắn", but rendered cards were: ${JSON.stringify(cardTitles)}`
        );

        return {
          filterSelected: currentSelectedOption,
          showingMìCard: hasMìCard,
          raceConditionPrevented: true
        };
      });
    }
  );

  // ── UI Case 6: Kiểm tra validation form trống phía Client ──
  await s.caseRun(
    'UI-CREATE-FORM-CLIENT-VALIDATION',
    H,
    'Bấm submit khi chưa điền thông tin bắt buộc',
    'Vào /cultivation-areas/create, bấm Tạo khu canh tác',
    'Các thông báo lỗi đỏ hiển thị dưới các trường bắt buộc; không có request nào được gửi',
    async () => {
      return await withPage(async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');

        await p.page.click('button[type="submit"]');

        const nameErr = await p.page.locator('text=Tên khu canh tác là bắt buộc').isVisible();
        const cropErr = await p.page.locator('text=Loại cây trồng là bắt buộc').isVisible();
        const areaErr = await p.page.locator('text=Diện tích là bắt buộc').isVisible();
        const locErr = await p.page.locator('text=Địa điểm là bắt buộc').isVisible();
        const stageErr = await p.page.locator('text=Giai đoạn hiện tại là bắt buộc').isVisible();

        s.observe({ nameErr, cropErr, areaErr, locErr, stageErr });
        s.assert.ok(nameErr && cropErr && areaErr && locErr && stageErr, 'Tất cả 5 trường bắt buộc phải có thông báo lỗi');
        return { clientValidationActive: true };
      });
    }
  );

  // ── UI Case 7: Luồng tạo khu canh tác thành công ──
  let createdAreaId = null;
  await s.caseRun(
    'UI-CREATE-SUCCESS-FLOW',
    H,
    'Điền đầy đủ thông tin với cropType hợp lệ',
    'Nhập thông tin hợp lệ, submit, nhận alert thành công và điều hướng về trang danh sách',
    'Hiển thị alert "Tạo khu canh tác thành công.", điều hướng về /cultivation-areas và thấy thẻ khu mới',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      return await withPage(async p => {
        let alertReceived = false;
        p.page.on('dialog', async d => {
          if (d.message().includes('thành công')) alertReceived = true;
          await d.accept();
        });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');

        await p.page.fill('#field-name', 'Vườn sầu riêng Ri6 Tân Quy');
        
        // Use combobox
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Sầu riêng")');
        await p.page.click('li:has-text("Sầu riêng")');

        await p.page.fill('#field-areaSize', '2.5');
        await p.page.selectOption('#field-areaUnit', 'ha');
        await p.page.fill('#field-plantCount', '150');
        await p.page.fill('#field-location', 'Ấp Tân Quy, Cù Lao Dung, Sóc Trăng');
        await p.page.selectOption('#field-currentStage', 'growing');
        await p.page.fill('#field-note', 'Cây năm thứ 4, đang phát triển tốt');

        await p.page.click('button[type="submit"]');

        await p.page.waitForURL('**/cultivation-areas', { timeout: 6000 });
        await p.page.waitForSelector('text=Vườn sầu riêng Ri6 Tân Quy');

        const cardVisible = await p.page.locator('text=Vườn sầu riêng Ri6 Tân Quy').isVisible();
        s.observe({ alertReceived, cardVisible });

        const dbDoc = await s.CultivationArea.findOne({ user: browserUser._id, name: 'Vườn sầu riêng Ri6 Tân Quy' });
        if (dbDoc) createdAreaId = dbDoc._id.toString();

        s.assert.ok(alertReceived, 'Phải có dialog thông báo thành công');
        s.assert.ok(cardVisible, 'Thẻ mới phải hiển thị trong danh sách');
        return { successCreated: true, id: createdAreaId };
      });
    }
  );

  // ── UI Case 8: Xem chi tiết khu canh tác ──
  await s.caseRun(
    'UI-DETAIL-VIEW-FLOW',
    H,
    'Xem trang chi tiết khu canh tác',
    'Bấm vào thẻ khu canh tác vừa tạo hoặc truy cập trực tiếp /cultivation-areas/:id',
    'Trang chi tiết hiển thị đầy đủ tên, loại cây, diện tích, giai đoạn, địa điểm và các tab con',
    async () => {
      return await withPage(async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/${createdAreaId}`);

        await p.page.waitForSelector('text=Vườn sầu riêng Ri6 Tân Quy');
        const hasCropLabel = await p.page.locator('text=Sầu riêng').first().isVisible();
        const hasLocation = await p.page.locator('text=Ấp Tân Quy, Cù Lao Dung, Sóc Trăng').isVisible();
        const hasStage = await p.page.locator('text=Sinh trưởng').first().isVisible();

        s.observe({ hasCropLabel, hasLocation, hasStage });
        s.assert.ok(hasCropLabel && hasLocation && hasStage);
        return { detailRendered: true };
      });
    }
  );

  // ── UI Case 9: Cập nhật giai đoạn qua Modal ──
  await s.caseRun(
    'UI-STAGE-UPDATE-MODAL',
    H,
    'Mở modal cập nhật giai đoạn từ trang chi tiết',
    'Bấm nút "Cập nhật giai đoạn", chọn "Ra hoa", nhập ghi chú, bấm Lưu thay đổi',
    'Giai đoạn hiện tại được đổi thành "Ra hoa", lịch sử giai đoạn xuất hiện thêm dòng mới',
    async () => {
      return await withPage(async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/${createdAreaId}`);
        await p.page.waitForSelector('button:has-text("Cập nhật giai đoạn")');

        await p.page.click('button:has-text("Cập nhật giai đoạn")');
        await p.page.waitForSelector('input[name="stage"][value="flowering"]');

        await p.page.click('input[name="stage"][value="flowering"]');
        await p.page.fill('textarea[placeholder*="Ghi chú về sự phát triển"]', 'Cây bắt đầu xả nhụy đợt 1');

        await p.page.click('button:has-text("Lưu thay đổi")');
        await p.page.waitForTimeout(600);

        const hasFloweringText = await p.page.locator('text=Ra hoa').first().isVisible();
        const hasHistoryNote = await p.page.locator('text=Cây bắt đầu xả nhụy đợt 1').isVisible();

        s.observe({ hasFloweringText, hasHistoryNote });
        s.assert.ok(hasFloweringText);
        s.assert.ok(hasHistoryNote);
        return { stageUpdated: true };
      });
    }
  );

  // ── UI Case 10: Chỉnh sửa khu canh tác qua trang Edit ──
  await s.caseRun(
    'UI-EDIT-FORM-FLOW',
    H,
    'Chỉnh sửa thông tin tại /cultivation-areas/:id/edit',
    'Truy cập /cultivation-areas/:id/edit, sửa tên khu và số cây, bấm Lưu thay đổi',
    'Cập nhật thành công, quay về trang chi tiết hoặc danh sách',
    async () => {
      return await withPage(async p => {
        let alertMsg = null;
        p.page.on('dialog', async d => { alertMsg = d.message(); await d.accept(); });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/${createdAreaId}/edit`);
        await p.page.waitForSelector('#field-name');

        await p.page.fill('#field-name', 'Vườn sầu riêng Ri6 Tân Quy (Năm 4)');
        await p.page.fill('#field-plantCount', '160');

        await p.page.click('button[type="submit"]');
        await p.page.waitForURL('**/cultivation-areas/' + createdAreaId);
        s.assert.ok(alertMsg && alertMsg.includes('khu'), 'Edit success notification must be displayed');
        await p.page.getByRole('heading', { name: "Vườn sầu riêng Ri6 Tân Quy (Năm 4)", exact: true }).waitFor();

        const updatedDoc = await s.CultivationArea.findById(createdAreaId);
        s.observe({ updatedName: updatedDoc.name, updatedPlantCount: updatedDoc.plantCount });

        s.assert.equal(updatedDoc.name, 'Vườn sầu riêng Ri6 Tân Quy (Năm 4)');
        s.assert.equal(updatedDoc.plantCount, 160);
        await p.page.goto(front() + '/cultivation-areas/' + createdAreaId + '/edit');
        await p.page.waitForSelector('#field-name');
        s.assert.equal(await p.page.locator('button[type="submit"]').isDisabled(), false);
        return { editSaved: true, successUiVerified: true, submitUnlocked: true };
      });
    }
  );

  // ── UI Case 11: Xóa mềm (Lưu trữ) từ danh sách với xác nhận ──
  await s.caseRun(
    'UI-ARCHIVE-CONFIRM-FLOW',
    H,
    'Bấm nút xóa trên thẻ khu canh tác và xác nhận hộp thoại',
    'Tại trang /cultivation-areas, bấm nút xóa trên thẻ, bấm OK trên confirm dialog',
    'Gửi PATCH /api/cultivation-areas/:id/archive, thẻ biến mất khỏi giao diện, DB chuyển status="archived"',
    async () => {
      return await withPage(async p => {
        let confirmCount = 0;
        p.page.on('dialog', async d => {
          confirmCount++;
          await d.accept();
        });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Vườn sầu riêng Ri6 Tân Quy (Năm 4)');

        const deleteBtn = p.page.locator('button[title="Xóa khu canh tác"]').first();
        await deleteBtn.click();
        await p.page.waitForTimeout(600);

        const cardStillVisible = await p.page.locator('text=Vườn sầu riêng Ri6 Tân Quy (Năm 4)').isVisible();
        const dbDoc = await s.CultivationArea.findById(createdAreaId);

        s.observe({
          confirmCount,
          cardStillVisible,
          dbStatus: dbDoc.status,
          archivedAt: dbDoc.archivedAt
        });

        s.assert.equal(confirmCount, 2, 'Dialog confirm xóa và dialog alert thành công');
        s.assert.equal(cardStillVisible, false, 'Thẻ phải biến mất khỏi danh sách');
        s.assert.equal(dbDoc.status, 'archived', 'Status trong DB chuyển thành archived');
        return { archivedSuccessfully: true };
      });
    }
  );

  // ── MỚI UI Case 12: Vòng lặp cây trồng: Tạo -> Xem Edit giữ nhãn -> Sửa sang loại khác ──
  await s.caseRun(
    'UI-CROP-CYCLE-CREATE-RELOAD-EDIT',
    'MOI-LOAI-CAY',
    'Tạo bằng nhãn "Lúa", mở trang Edit thấy nhãn "Lúa", sửa thành "Mì / sắn"',
    'Tạo với Lúa (rice), mở trang edit kiểm tra input hiển thị "Lúa", chọn sang "Mì / sắn", lưu và kiểm tra DB có "cassava"',
    'DB lưu đúng "rice", khi edit hiển thị đúng nhãn tiếng Việt "Lúa", sửa thành công sang "cassava"',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      return await withPage(async p => {
        p.page.on('dialog', async d => { await d.accept(); });
        await h.seed(p, browserToken, browserUser);

        // Step 1: Create with "Lúa"
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');
        await p.page.fill('#field-name', 'Ruộng Lúa Nàng Thơm');
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Lúa")');
        await p.page.click('li:has-text("Lúa")');
        await p.page.fill('#field-areaSize', '1');
        await p.page.fill('#field-location', 'Long An');
        await p.page.selectOption('#field-currentStage', 'growing');
        await p.page.click('button[type="submit"]');

        await p.page.waitForURL('**/cultivation-areas', { timeout: 6000 });

        const doc1 = await s.CultivationArea.findOne({ user: browserUser._id, name: 'Ruộng Lúa Nàng Thơm' });
        s.assert.ok(doc1, 'Phải tạo thành công');
        s.assert.equal(doc1.cropType, 'rice');

        // Step 2: Open Edit page
        await p.page.goto(`${front()}/cultivation-areas/${doc1._id}/edit`);
        await p.page.waitForSelector('#field-cropType');

        const editCropVal = await p.page.locator('#field-cropType').inputValue();
        s.observe({ editCropInputValue: editCropVal });
        // The edit page must show friendly Vietnamese label "Lúa"
        s.assert.equal(editCropVal, 'Lúa', `Edit page should display Vietnamese label "Lúa", but got "${editCropVal}"`);

        // Step 3: Change to "Mì / Sắn"
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Mì / Sắn")');
        await p.page.click('li:has-text("Mì / Sắn")');

        await p.page.click('button[type="submit"]');
        await p.page.waitForURL('**/cultivation-areas/' + doc1._id);
        await p.page.locator('body').filter({ hasText: doc1.name }).waitFor();

        const doc2 = await s.CultivationArea.findById(doc1._id);
        s.assert.equal(doc2.cropType, 'cassava', 'DB phải cập nhật thành cassava');

        return { created: 'rice', editDisplay: editCropVal, updated: 'cassava' };
      });
    }
  );

  // ── MỚI UI Case 13: Thử lại sau khi submit lỗi (không bị khóa vĩnh viễn) ──
  await s.caseRun(
    'UI-SUBMIT-ERROR-RETRY-ALLOWED',
    'MOI-SUBMIT-LAP',
    'Submit form bị lỗi validation phía client hoặc server, sau đó sửa lại và submit thành công',
    'Vào create, để trống diện tích bấm submit (báo lỗi), điền diện tích hợp lệ rồi submit lại',
    'Nút submit và handler không bị khóa vĩnh viễn sau lỗi; lần submit thứ hai tạo thành công khu',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      return await withPage(async p => {
        let successAlert = false;
        p.page.on('dialog', async d => {
          if (d.message().includes('thành công')) successAlert = true;
          await d.accept();
        });

        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas/create`);
        await p.page.waitForSelector('#field-name');

        await p.page.fill('#field-name', 'Khu Thử Lại Sau Lỗi');
        await p.page.click('#field-cropType');
        await p.page.waitForSelector('li:has-text("Bắp")');
        await p.page.click('li:has-text("Bắp")');
        await p.page.fill('#field-location', 'Đồng Nai');
        await p.page.selectOption('#field-currentStage', 'growing');
        // Để trống diện tích

        await p.page.click('button[type="submit"]');
        const areaErr = await p.page.locator('text=Diện tích là bắt buộc').isVisible();
        s.assert.ok(areaErr, 'Phải có lỗi diện tích');

        // Điền diện tích và bấm submit lại
        await p.page.fill('#field-areaSize', '2');
        await p.page.click('button[type="submit"]');

        await p.page.waitForURL('**/cultivation-areas', { timeout: 6000 });
        s.assert.ok(successAlert, 'Lần thử lại phải nhận alert thành công');

        const doc = await s.CultivationArea.findOne({ user: browserUser._id, name: 'Khu Thử Lại Sau Lỗi' });
        s.assert.ok(doc, 'Bản ghi phải được tạo sau lần thử lại');
        return { retriedSuccessfully: true, id: doc._id.toString() };
      });
    }
  );

  // ── MỚI UI Case 14: Lọc lỗi mạng cũ không ghi đè kết quả mới ──
  await s.caseRun(
    'UI-FILTER-RACE-STALE-ERROR-IGNORED',
    'MOI-RESPONSE-CU',
    'Đổi bộ lọc nhanh: request cũ trả về lỗi 500, request mới trả về 200 thành công',
    'Tạo 1 khu durian. Lọc rice (bị lỗi 500 mạng sau 300ms), rồi chọn ngay durian (200 sau 30ms)',
    'Giao diện hiển thị đúng khu sầu riêng của request mới; lỗi 500 của request cũ không được ghi đè hay hiển thị banner lỗi',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Vườn Sầu Riêng Chuẩn',
        cropType: 'durian',
        areaSize: 1,
        areaUnit: 'ha',
        areaSizeM2: 10000,
        location: 'Bến Tre',
        currentStage: 'growing',
        status: 'active'
      });

      return await withPage({
        injectError: (req, url) => {
          if (url.searchParams.get('cropType') === 'rice') return 500;
          return null;
        },
        raceDelay: (req, url) => {
          if (url.searchParams.get('cropType') === 'rice') return 300;
          if (url.searchParams.get('cropType') === 'durian') return 30;
          return 0;
        }
      }, async p => {
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Quản lý khu canh tác');
        await p.page.waitForTimeout(400);

        const cropSelect = p.page.locator('select').filter({ hasText: 'Tất cả loại cây' });
        // Chọn Lúa (sẽ bị 500 sau 300ms)
        await cropSelect.selectOption({ label: 'Lúa' });
        await p.page.waitForTimeout(50);
        // Chọn ngay Sầu riêng (thành công 200 sau 30ms)
        await cropSelect.selectOption({ label: 'Sầu riêng' });

        await p.page.waitForTimeout(600);

        const cardTitles = await p.page.locator('h3').allInnerTexts();
        const hasDurianCard = cardTitles.some(t => t.includes('Sầu Riêng'));
        const hasErrorBanner = await p.page.locator('.bg-red-50').isVisible();

        s.observe({ cardTitles, hasDurianCard, hasErrorBanner });
        s.assert.ok(hasDurianCard, 'Thẻ sầu riêng của bộ lọc mới phải hiển thị');
        s.assert.equal(hasErrorBanner, false, 'Lỗi 500 của request cũ không được ghi đè làm hiện banner lỗi');

        return { hasDurianCard, hasErrorBanner };
      });
    }
  );

  // ── MỚI UI Case 15: Thống kê Hero cập nhật về 0 sau khi lưu trữ khu duy nhất ──
  await s.caseRun(
    'UI-STATS-UPDATE-ZERO-AFTER-ARCHIVE',
    'MOI-THONG-KE',
    'Tài khoản có đúng 1 khu canh tác. Sau khi archive từ danh sách, Hero stats cập nhật về 0',
    'Tạo 1 khu duy nhất, vào danh sách thấy Hero stats là 1 khu. Bấm xóa và xác nhận dialog',
    'Hero stats cập nhật ngay thành 0 khu canh tác, 0 ha (hoặc 0 ha), 0 loại cây; không giữ số cũ',
    async () => {
      await s.CultivationArea.deleteMany({ user: browserUser._id });

      const area = await s.CultivationArea.create({
        user: browserUser._id,
        name: 'Khu Duy Nhất Sắp Xóa',
        cropType: 'rice',
        areaSize: 1.5,
        areaUnit: 'ha',
        areaSizeM2: 15000,
        location: 'Long An',
        currentStage: 'growing',
        status: 'active'
      });

      return await withPage(async p => {
        p.page.on('dialog', async d => { await d.accept(); });
        await h.seed(p, browserToken, browserUser);
        await p.page.goto(`${front()}/cultivation-areas`);
        await p.page.waitForSelector('text=Khu Duy Nhất Sắp Xóa');

        // Ban đầu Hero phải hiển thị 1 khu
        let statVals = await p.page.locator('.text-3xl.font-black').allInnerTexts();
        s.assert.equal(statVals[0], '1', 'Trước khi xóa phải hiển thị 1 khu');

        // Bấm xóa
        const deleteBtn = p.page.locator('button[title="Xóa khu canh tác"]').first();
        await deleteBtn.click();
        await p.page.waitForTimeout(700);

        statVals = await p.page.locator('.text-3xl.font-black').allInnerTexts();
        s.observe({ heroStatsAfterArchive: statVals });

        s.assert.equal(statVals[0], '0', `Số khu phải là 0, nhưng nhận được "${statVals[0]}"`);
        s.assert.ok(statVals[1] === '0 ha' || statVals[1] === '0' || statVals[1] === '–', `Diện tích phải là 0, nhận được "${statVals[1]}"`);

        return { statsAfterArchive: statVals };
      });
    }
  );
};
