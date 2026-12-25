'use strict';
const cp = require('node:child_process');
const path = require('node:path');
const s = require('../independent-codex/session.cjs');
const h = require('./browser.cjs');
const { expect } = s.qr('@playwright/test');

const PYTHON = 'C:/Users/PC/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe';
const INSPECTOR = path.join(__dirname, 'inspect-artifacts.py');

const runCase = (id, desc, expected, fn) =>
  s.caseRun('T10-' + id, desc, 'DB + Real API + Chromium UI + Actual XLSX/PDF readback', expected, fn);

function runInspector(args) {
  const raw = cp.execFileSync(PYTHON, [INSPECTOR, ...args], {
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  });
  return JSON.parse(raw);
}

function parseVndText(text) {
  const m = String(text).replace(/\s/g, '').match(/-?[\d.]+/);
  if (!m) return NaN;
  return Number(m[0].replace(/\./g, ''));
}

function norm(str) {
  return String(str ?? '').replace(/\s+/g, ' ').trim();
}

function getSheetByName(xlsxInfo, name) {
  return xlsxInfo.sheets.find((sh) => sh.name === name);
}

function getCell(sheet, rowNum, colNum) {
  const r = sheet?.rows.find((x) => x.row === rowNum);
  return r?.cells.find((x) => x.col === colNum) || null;
}

function findRowByText(sheet, colNum, substr) {
  return sheet?.rows.find((r) => {
    const c = r.cells.find((x) => x.col === colNum);
    return c && String(c.val ?? '').includes(substr);
  });
}

function collectAllXlsxText(xlsxInfo) {
  return xlsxInfo.sheets
    .flatMap((sh) => sh.rows.flatMap((r) => r.cells.map((c) => String(c.val ?? ''))))
    .join('\n');
}

function collectAllXlsxNumericErrors(xlsxInfo) {
  const bad = [];
  for (const sh of xlsxInfo.sheets) {
    for (const r of sh.rows) {
      for (const c of r.cells) {
        if (typeof c.val === 'number' && !Number.isFinite(c.val)) {
          bad.push(`${sh.name}!R${r.row}C${c.col}=${c.val}`);
        }
        if (typeof c.val === 'string' && /^(?:NaN|Infinity|-Infinity)$/.test(c.val.trim())) {
          bad.push(`${sh.name}!R${r.row}C${c.col}=${c.val}`);
        }
        if (c.formula && (c.val === null || c.val === undefined || (typeof c.val === 'number' && !Number.isFinite(c.val)))) {
          bad.push(`${sh.name}!R${r.row}C${c.col} formula=${c.formula} cached=${c.val}`);
        }
      }
    }
  }
  return bad;
}

async function makeUserFixture(label, { fullName } = {}) {
  const user = await s.createTestUser({ fullName: fullName || `Nguyễn Văn QA ${label}` });
  const token = s.createToken(user);
  return { user, token };
}

async function createArea(user, attrs) {
  return s.Area.create({
    user: user._id,
    name: attrs.name,
    cropType: attrs.cropType || 'rice',
    areaSize: attrs.areaSize ?? 1,
    areaUnit: attrs.areaUnit || 'ha',
    location: attrs.location || 'Xã QA, An Giang',
    currentStage: attrs.currentStage || 'growing',
    status: attrs.status || 'active',
    archivedAt: attrs.archivedAt || null,
  });
}

async function createExpense(user, area, attrs) {
  return s.Expense.create({
    user: user._id,
    cultivationArea: area._id,
    season: attrs.season || null,
    title: attrs.title,
    category: attrs.category || 'other',
    amount: attrs.amount,
    expenseDate: attrs.expenseDate,
    paymentStatus: attrs.paymentStatus || 'paid',
    paymentMethod: attrs.paymentMethod || 'cash',
    supplier: attrs.supplier || '',
    note: attrs.note || '',
    archivedAt: attrs.archivedAt || null,
    ...(attrs.createdAt ? { createdAt: attrs.createdAt } : {}),
  });
}

async function createHarvest(user, area, attrs) {
  return s.Harvest.create({
    user: user._id,
    cultivationArea: area._id,
    season: attrs.season || null,
    title: attrs.title,
    harvestDate: attrs.harvestDate,
    quantity: attrs.quantity,
    unit: attrs.unit || 'kg',
    unitPrice: attrs.unitPrice ?? 0,
    buyer: attrs.buyer || '',
    quality: attrs.quality || 'good',
    paymentStatus: attrs.paymentStatus || 'paid',
    note: attrs.note || '',
    archivedAt: attrs.archivedAt || null,
    ...(attrs.createdAt ? { createdAt: attrs.createdAt } : {}),
  });
}

async function openContext(userFixture, { viewport = { width: 1440, height: 900 }, timezone = 'Asia/Ho_Chi_Minh', routePlan } = {}) {
  const p = await h.newPage();
  p.logs2 = [];
  p.dialogs = [];
  p.routePlan = routePlan || (() => ({}));
  await p.page.setViewportSize(viewport);
  const cdp = await p.context.newCDPSession(p.page);
  p.cdp = cdp;
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: timezone });
  p.page.on('dialog', async (d) => {
    p.dialogs.push({ type: d.type(), message: d.message() });
    await d.accept();
  });

  await p.context.route('**', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (
      u.origin === 'http://127.0.0.1:' + s.frontendPort &&
      /^\/(?:reports|costs-harvests|farming-logs|cultivation-areas(?:\/|$)|overview|profile|login|drafts)/.test(u.pathname)
    ) {
      return route.continue();
    }
    if (u.origin !== 'http://127.0.0.1:' + s.backendPort) return route.fallback();
    if (!/^\/api\/(?:cultivation-areas|reports|dashboard)/.test(u.pathname)) return route.fallback();

    const plan = p.routePlan(u, req) || {};
    const log = { method: req.method(), path: u.pathname, query: u.search };
    p.logs2.push(log);
    if (plan.abort) {
      log.status = 'NETWORK_ABORT';
      return route.abort('failed');
    }
    if (plan.status) {
      log.status = plan.status;
      return route.fulfill({
        status: plan.status,
        contentType: 'application/json',
        body: JSON.stringify(plan.body || { success: false, message: plan.message || 'Lỗi máy chủ giả lập QA.' }),
      });
    }
    const headers = {};
    for (const k of ['authorization', 'content-type', 'idempotency-key']) {
      if (req.headers()[k]) headers[k] = req.headers()[k];
    }
    const r = await fetch(u.href, {
      method: req.method(),
      headers,
      body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
      redirect: 'error',
    });
    const text = await r.text();
    log.status = r.status;
    return route.fulfill({ status: r.status, contentType: 'application/json', body: text });
  });

  if (userFixture) {
    const me = await s.request('GET', '/api/auth/me', undefined, userFixture.token);
    const userJson = me.data.data.user;
    await h.goto(p, '/login');
    await p.page.evaluate(
      ({ token, user }) => {
        localStorage.setItem('nong_tro_ai_token', token);
        localStorage.setItem('nong_tro_ai_user', JSON.stringify(user));
      },
      { token: userFixture.token, user: userJson }
    );
  }
  return p;
}

async function closeContext(p, shotName) {
  let shot = null;
  if (shotName && !p.page.isClosed()) {
    shot = path.join(s.work, 'runtime', 'screenshots', shotName + '.png');
    await p.page.screenshot({ path: shot, fullPage: true });
  }
  const pageerrors = p.pageerrors.slice();
  const consoleErrors = p.consoleErrors.slice();
  const blocked = p.blocked.slice();
  await p.context.close();
  return { shot, pageerrors, consoleErrors, blocked, dialogs: p.dialogs, logs: p.logs2 };
}

async function gotoReports(p) {
  await h.goto(p, '/reports');
  await expect(p.page.locator('h1').filter({ hasText: 'Báo cáo sản xuất' })).toBeVisible({ timeout: 15000 });
  await expect(p.page.locator('form button[type="submit"]')).toBeEnabled({ timeout: 15000 });
}

async function applyReportFilter(p, { areaId = 'all', dateFrom = '', dateTo = '' } = {}) {
  const select = p.page.locator('form select');
  if (areaId !== 'all') {
    await expect.poll(() => select.locator('option').evaluateAll((xs) => xs.map((x) => x.value)), { timeout: 10000 }).toContain(String(areaId));
  }
  await select.selectOption(String(areaId));
  const inputs = p.page.locator('form input[data-date-input]');
  const toVN = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
  await inputs.nth(0).fill(toVN(dateFrom));
  await inputs.nth(1).fill(toVN(dateTo));
  const waitSummary = p.page.waitForResponse((r) => r.url().includes('/api/reports/summary') && r.request().method() === 'GET');
  await p.page.locator('form button[type="submit"]').click();
  const resp = await waitSummary;
  await expect(p.page.locator('form button[type="submit"]')).toBeEnabled({ timeout: 15000 });
  await p.page.waitForTimeout(250);
  return resp.status();
}

async function readReportCards(p) {
  const cards = await p.page.evaluate(() => {
    const out = {};
    const blocks = [...document.querySelectorAll('div.bg-white.rounded-xl.border.border-slate-200.p-4.flex.flex-col')];
    for (const el of blocks) {
      const label = el.children[0]?.textContent?.trim() || '';
      const val = el.children[1]?.textContent?.trim() || '';
      const sub = el.children[2]?.textContent?.trim() || '';
      out[label] = { val, sub };
    }
    return out;
  });
  return cards;
}

async function exportAndInspect(p, tag) {
  // Excel
  const excelWait = p.page.waitForEvent('download', { timeout: 60000 });
  await p.page.getByRole('button', { name: /Xuất Excel/ }).click();
  const excelDl = await excelWait;
  const xlsxPath = path.join(s.work, 'runtime', 'artifacts', `${tag}.xlsx`);
  await excelDl.saveAs(xlsxPath);
  const xlsxInfo = runInspector(['xlsx', xlsxPath]);

  // PDF (+ capture DOM text/heights from render container before removal)
  await p.page.evaluate(() => {
    window.__t10PdfPages = [];
    window.__t10PdfObs?.disconnect();
    window.__t10PdfObs = new MutationObserver(() => {
      const nodes = [...document.querySelectorAll('#export-pdf-render-container .pdf-page-container')];
      if (nodes.length) {
        window.__t10PdfPages = nodes.map((e, i) => ({
          index: i + 1,
          text: e.innerText,
          scrollHeight: e.scrollHeight,
          clientHeight: e.clientHeight,
          scrollWidth: e.scrollWidth,
          clientWidth: e.clientWidth,
        }));
      }
    });
    window.__t10PdfObs.observe(document.body, { subtree: true, childList: true });
  });
  const pdfWait = p.page.waitForEvent('download', { timeout: 90000 });
  await p.page.getByRole('button', { name: /Xuất PDF/ }).click();
  const pdfDl = await pdfWait;
  const pdfPath = path.join(s.work, 'runtime', 'artifacts', `${tag}.pdf`);
  await pdfDl.saveAs(pdfPath);
  const pdfDom = await p.page.evaluate(() => {
    window.__t10PdfObs?.disconnect();
    return window.__t10PdfPages || [];
  });
  const pdfImgDir = path.join(s.work, 'runtime', 'artifacts', `${tag}_pdf_pages`);
  const pdfInfo = runInspector(['pdf', pdfPath, pdfImgDir]);

  return { xlsxPath, xlsxInfo, pdfPath, pdfInfo, pdfDom };
}

function summarizeXlsxCore(xlsxInfo) {
  const s1 = getSheetByName(xlsxInfo, '01_Tong_quan');
  const s2 = getSheetByName(xlsxInfo, '02_Khu_canh_tac');
  const s3 = getSheetByName(xlsxInfo, '03_Chi_phi');
  const s4 = getSheetByName(xlsxInfo, '04_Thu_hoach');
  const expTotalRow = findRowByText(s3, 3, 'TỔNG CỘNG CHI PHÍ');
  const harTotalRow = findRowByText(s4, 3, 'TỔNG CỘNG DOANH THU');
  const expRows = (s3?.rows || []).filter((r) => typeof r.cells.find((c) => c.col === 1)?.val === 'number');
  const harRows = (s4?.rows || []).filter((r) => typeof r.cells.find((c) => c.col === 1)?.val === 'number');
  const areaRows = (s2?.rows || []).filter((r) => typeof r.cells.find((c) => c.col === 1)?.val === 'number');
  const catTotalRow = findRowByText(s1, 2, 'TỔNG CỘNG CHI PHÍ');
  return {
    userName: getCell(s1, 4, 3)?.val,
    period: getCell(s1, 3, 5)?.val,
    areaName: getCell(s1, 4, 5)?.val,
    kpiRevenue: getCell(s1, 7, 2)?.val,
    kpiExpenses: getCell(s1, 7, 4)?.val,
    kpiProfit: getCell(s1, 7, 6)?.val,
    yieldText: getCell(s1, 21, 5)?.val,
    catTotalPct: catTotalRow ? catTotalRow.cells.find((c) => c.col === 6)?.val : null,
    areaCount: areaRows.length,
    expCount: expRows.length,
    harCount: harRows.length,
    expTotalVal: expTotalRow ? expTotalRow.cells.find((c) => c.col === 7)?.val : 0,
    expTotalFormula: expTotalRow ? expTotalRow.cells.find((c) => c.col === 7)?.formula : null,
    harTotalQtyVal: harTotalRow ? harTotalRow.cells.find((c) => c.col === 5)?.val : 0,
    harTotalQtyFmt: harTotalRow ? harTotalRow.cells.find((c) => c.col === 5)?.numFmt : null,
    harTotalRevVal: harTotalRow ? harTotalRow.cells.find((c) => c.col === 8)?.val : 0,
    harTotalRevFormula: harTotalRow ? harTotalRow.cells.find((c) => c.col === 8)?.formula : null,
    expRows,
    harRows,
    areaRows,
    numericErrors: collectAllXlsxNumericErrors(xlsxInfo),
  };
}

module.exports = async () => {
  // =========================================================================
  // CORE DATASET (Section 5 of Task 10)
  // =========================================================================
  const acc1 = await makeUserFixture('A1', { fullName: 'Nguyễn Thị Lan' });
  const acc2 = await makeUserFixture('A2', { fullName: 'Trần Văn Bình' });

  const areaA = await createArea(acc1.user, { name: 'Ruộng lúa', cropType: 'rice', areaSize: 1.25, areaUnit: 'ha', location: 'Châu Phú, An Giang' });
  const areaB = await createArea(acc1.user, { name: 'Rẫy mì', cropType: 'cassava', areaSize: 0.75, areaUnit: 'ha', location: 'Tân Biên, Tây Ninh' });
  const areaAcc2 = await createArea(acc2.user, { name: 'Vườn sầu riêng Tài khoản 2', cropType: 'durian', areaSize: 2, areaUnit: 'ha', location: 'Cai Lậy, Tiền Giang' });

  // Khu A - June 2026
  await createExpense(acc1.user, areaA, { title: 'Phân bón NPK', category: 'fertilizer', amount: 300000, expenseDate: new Date('2026-06-10T00:00:00Z'), createdAt: new Date('2026-08-01T00:00:00Z') });
  await createExpense(acc1.user, areaA, { title: 'Nhân công cấy lúa', category: 'labor', amount: 200000, expenseDate: new Date('2026-06-15T00:00:00Z'), createdAt: new Date('2026-08-01T00:00:00Z') });
  await createHarvest(acc1.user, areaA, { title: 'Thu hoạch đợt 1', quantity: 200, unit: 'kg', unitPrice: 5500, harvestDate: new Date('2026-06-20T00:00:00Z'), createdAt: new Date('2026-08-01T00:00:00Z') });
  await createHarvest(acc1.user, areaA, { title: 'Thu hoạch đợt 2', quantity: 150, unit: 'kg', unitPrice: 5000, harvestDate: new Date('2026-06-25T00:00:00Z'), createdAt: new Date('2026-08-01T00:00:00Z') });

  // Khu A - Outside June (May & July 2026)
  await createExpense(acc1.user, areaA, { title: 'NGOAI-KY-THANG-5-CHI', category: 'seed', amount: 111000, expenseDate: new Date('2026-05-15T00:00:00Z') });
  await createHarvest(acc1.user, areaA, { title: 'NGOAI-KY-THANG-5-THU', quantity: 10, unit: 'kg', unitPrice: 4000, harvestDate: new Date('2026-05-20T00:00:00Z') });
  await createExpense(acc1.user, areaA, { title: 'NGOAI-KY-THANG-7-CHI', category: 'pesticide', amount: 222000, expenseDate: new Date('2026-07-05T00:00:00Z') });
  await createHarvest(acc1.user, areaA, { title: 'NGOAI-KY-THANG-7-THU', quantity: 20, unit: 'kg', unitPrice: 6000, harvestDate: new Date('2026-07-10T00:00:00Z') });

  // Khu B - June 2026
  await createExpense(acc1.user, areaB, { title: 'Thuê máy xới đất rẫy mì', category: 'rent', amount: 300000, expenseDate: new Date('2026-06-12T00:00:00Z') });
  await createHarvest(acc1.user, areaB, { title: 'Thu hoạch củ mì tươi', quantity: 500, unit: 'kg', unitPrice: 2000, harvestDate: new Date('2026-06-22T00:00:00Z') });

  // Account 2 - June 2026
  await createExpense(acc2.user, areaAcc2, { title: 'TAI-KHOAN-2-CHI', category: 'fertilizer', amount: 999000, expenseDate: new Date('2026-06-10T00:00:00Z') });
  await createHarvest(acc2.user, areaAcc2, { title: 'TAI-KHOAN-2-THU', quantity: 100, unit: 'kg', unitPrice: 50000, harvestDate: new Date('2026-06-20T00:00:00Z') });

  // Case 1: Empty account
  await runCase('C01-EMPTY', 'Không có dữ liệu', 'Shows empty state, no export buttons, summary all zeros', async () => {
    const emptyUser = await makeUserFixture('EMPTY');
    const api = await s.request('GET', '/api/reports/summary', undefined, emptyUser.token);
    s.assert.equal(api.status, 200);
    s.assert.deepEqual(api.data.data.summary, { totalExpenses: 0, totalRevenue: 0, projectedProfit: 0, expenseCount: 0, harvestCount: 0 });
    const p = await openContext(emptyUser);
    try {
      await gotoReports(p);
      await expect(p.page.getByText('Chưa có dữ liệu')).toBeVisible();
      s.assert.equal(await p.page.getByRole('button', { name: /Xuất Excel/ }).count(), 0);
      s.assert.equal(await p.page.getByRole('button', { name: /Xuất PDF/ }).count(), 0);
      const info = await closeContext(p, 'c01-empty');
      s.assert.deepEqual(info.pageerrors, []);
      return { apiSummary: api.data.data.summary, emptyVisible: true };
    } catch (e) { await closeContext(p, 'c01-empty-fail'); throw e; }
  });

  // Cases 2, 6, 12, 13, 14, 16, 23, 24, 26, 27: Primary Khu A June 2026 + Desktop 1440 + Export Excel/PDF + Vietnamese + business dates (not createdAt!)
  await runCase('C02-C06-C12-C13-C14-C16-C23-C24-C26-C27-AREA-A-JUNE', 'Khu A Ruộng lúa tháng 06/2026 (cả chi & thu, lọc khu+thời gian, ngoài kỳ, xuất Excel/PDF, tiếng Việt, Desktop 1440px)', 'DB=UI=Excel=PDF: chi 500.000, sản lượng 350 kg, doanh thu 1.850.000, lợi nhuận 1.350.000, tên người xuất đúng, không lẫn khu B/ngoài kỳ/TK2', async () => {
    const p = await openContext(acc1, { viewport: { width: 1440, height: 900 } });
    try {
      await gotoReports(p);
      const status = await applyReportFilter(p, { areaId: String(areaA._id), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      s.assert.equal(status, 200);
      const cards = await readReportCards(p);
      const uiProfit = parseVndText(cards['Lợi nhuận dự kiến']?.val);
      const uiRev = parseVndText(cards['Tiền thu được']?.val);
      const uiExp = parseVndText(cards['Tiền đã chi']?.val);
      const uiHarSub = cards['Số đợt thu hoạch']?.sub;
      const apiSum = await s.request('GET', `/api/reports/summary?cultivationAreaId=${areaA._id}&dateFrom=2026-06-01&dateTo=2026-06-30`, undefined, acc1.token);
      const art = await exportAndInspect(p, 'areaA-june2026');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const allXlsx = collectAllXlsxText(art.xlsxInfo);
      const allPdf = art.pdfDom.map((x) => x.text).join('\n');
      const shotInfo = await closeContext(p, 'areaA-june2026-1440');

      const checks = {
        dbSummary: apiSum.data.data.summary,
        ui: { profit: uiProfit, revenue: uiRev, expenses: uiExp, harvestSub: uiHarSub },
        xlsx: {
          userName: xc.userName,
          period: xc.period,
          areaName: xc.areaName,
          kpiRevenue: xc.kpiRevenue,
          kpiExpenses: xc.kpiExpenses,
          kpiProfit: xc.kpiProfit,
          yieldText: xc.yieldText,
          expCount: xc.expCount,
          harCount: xc.harCount,
          expTotalVal: xc.expTotalVal,
          expTotalFormula: xc.expTotalFormula,
          harTotalQtyVal: xc.harTotalQtyVal,
          harTotalRevVal: xc.harTotalRevVal,
          harTotalRevFormula: xc.harTotalRevFormula,
          numericErrors: xc.numericErrors,
          expDates: xc.expRows.map((r) => r.cells.find((c) => c.col === 2)?.val),
          harDates: xc.harRows.map((r) => r.cells.find((c) => c.col === 2)?.val),
          hasExcluded: /NGOAI-KY|Rẫy mì|TAI-KHOAN-2/.test(allXlsx),
        },
        pdf: {
          pageCount: art.pdfInfo.pageCount,
          domPages: art.pdfDom.length,
          imagesStddev: art.pdfInfo.pages.map((pg) => pg.images[0]?.stddev),
          clippedPages: art.pdfDom.filter((pg) => pg.scrollHeight > pg.clientHeight + 1).map((pg) => pg.index),
          hasExcluded: /NGOAI-KY|Rẫy mì|TAI-KHOAN-2/.test(allPdf),
          hasUserName: allPdf.includes('Nguyễn Thị Lan'),
          hasAreaName: allPdf.includes('Ruộng lúa'),
          hasTotals: allPdf.includes('1.850.000') && allPdf.includes('500.000') && allPdf.includes('1.350.000') && allPdf.includes('350 kg'),
          pdfPath: art.pdfPath,
          xlsxPath: art.xlsxPath,
        },
        consoleErrors: shotInfo.consoleErrors,
        pageerrors: shotInfo.pageerrors,
      };
      s.observe(checks);

      s.assert.deepEqual(apiSum.data.data.summary, { totalExpenses: 500000, totalRevenue: 1850000, projectedProfit: 1350000, expenseCount: 2, harvestCount: 2 });
      s.assert.equal(uiExp, 500000);
      s.assert.equal(uiRev, 1850000);
      s.assert.equal(uiProfit, 1350000);
      s.assert.equal(uiHarSub, '350 kg');
      s.assert.equal(xc.kpiExpenses, 500000);
      s.assert.equal(xc.kpiRevenue, 1850000);
      s.assert.equal(xc.kpiProfit, 1350000);
      s.assert.equal(xc.expCount, 2);
      s.assert.equal(xc.harCount, 2);
      s.assert.equal(xc.expTotalVal, 500000);
      s.assert.equal(xc.harTotalQtyVal, 350);
      s.assert.equal(xc.harTotalRevVal, 1850000);
      s.assert.deepEqual(xc.numericErrors, []);
      s.assert.equal(checks.xlsx.hasExcluded, false);
      s.assert.equal(checks.pdf.hasExcluded, false);
      s.assert.equal(checks.pdf.hasTotals, true);
      s.assert.equal(art.pdfInfo.pageCount, art.pdfDom.length);
      s.assert.ok(art.pdfInfo.pages.every((pg) => pg.images[0]?.stddev > 5));
      s.assert.deepEqual(checks.pdf.clippedPages, []);
      s.assert.equal(xc.userName, 'Nguyễn Thị Lan', 'Excel metadata.userName must match logged-in user fullName');
      s.assert.equal(checks.pdf.hasUserName, true, 'PDF metadata userName must match logged-in user fullName');
      s.assert.deepEqual(shotInfo.pageerrors, []);
      s.assert.equal(allXlsx.includes('?'), false, 'Unexpected question mark in XLSX');
      return checks;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p, 'areaA-june2026-fail'); throw e; }
  });

  // Case 2b: Khu B June 2026
  await runCase('C02B-AREA-B-JUNE', 'Khu B Rẫy mì tháng 06/2026', 'Chi 300.000, sản lượng 500 kg, doanh thu 1.000.000, lợi nhuận 700.000', async () => {
    const apiSum = await s.request('GET', `/api/reports/summary?cultivationAreaId=${areaB._id}&dateFrom=2026-06-01&dateTo=2026-06-30`, undefined, acc1.token);
    s.assert.deepEqual(apiSum.data.data.summary, { totalExpenses: 300000, totalRevenue: 1000000, projectedProfit: 700000, expenseCount: 1, harvestCount: 1 });
    return apiSum.data.data.summary;
  });

  // Case 3: Multi-area (All) June 2026 + ledger-summary cross-check (all time)
  await runCase('C03-MULTI-AREA', 'Nhiều khu canh tác (Ruộng lúa + Rẫy mì tháng 06/2026)', 'Chi 800.000, sản lượng 850 kg, doanh thu 2.850.000, lợi nhuận 2.050.000; không cộng TK2', async () => {
    const apiSum = await s.request('GET', '/api/reports/summary?dateFrom=2026-06-01&dateTo=2026-06-30', undefined, acc1.token);
    const ledgerAll = await s.request('GET', '/api/cultivation-areas/ledger-summary', undefined, acc1.token);
    const reportAll = await s.request('GET', '/api/reports/summary', undefined, acc1.token);
    const ledgerSumExp = ledgerAll.data.data.areas.reduce((a, x) => a + x.totalExpenses, 0);
    const ledgerSumRev = ledgerAll.data.data.areas.reduce((a, x) => a + x.totalRevenue, 0);
    s.observe({ juneSummary: apiSum.data.data.summary, reportAll: reportAll.data.data.summary, ledgerSumExp, ledgerSumRev });
    s.assert.deepEqual(apiSum.data.data.summary, { totalExpenses: 800000, totalRevenue: 2850000, projectedProfit: 2050000, expenseCount: 3, harvestCount: 3 });
    s.assert.equal(ledgerSumExp, reportAll.data.data.summary.totalExpenses);
    s.assert.equal(ledgerSumRev, reportAll.data.data.summary.totalRevenue);
    return { june: apiSum.data.data.summary, allTimeLedgerVsReport: { ledgerSumExp, ledgerSumRev, reportAll: reportAll.data.data.summary } };
  });

  // Case 4: Expense only + Case 7: Negative profit
  await runCase('C04-C07-EXPENSE-ONLY-LOSS', 'Chỉ có chi phí & Lợi nhuận âm', 'Chi 450.000, doanh thu 0, lợi nhuận -450.000, PDF/Excel báo thâm hụt, không NaN/Infinity', async () => {
    const u = await makeUserFixture('LOSS');
    const a = await createArea(u.user, { name: 'Khu lỗ QA', cropType: 'corn', areaSize: 0.5, areaUnit: 'ha' });
    await createExpense(u.user, a, { title: 'Chi phí giống bắp', category: 'seed', amount: 450000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      const cards = await readReportCards(p);
      const art = await exportAndInspect(p, 'expense-only-loss');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const pdfText = art.pdfDom.map((x) => x.text).join('\n');
      await closeContext(p, 'c04-loss');
      s.observe({ cards, xlsx: { rev: xc.kpiRevenue, exp: xc.kpiExpenses, profit: xc.kpiProfit }, pdfHasLoss: pdfText.includes('CẢNH BÁO THÂM HỤT') || pdfText.includes('450.000') });
      s.assert.equal(parseVndText(cards['Lợi nhuận dự kiến']?.val), -450000);
      s.assert.equal(xc.kpiExpenses, 450000);
      s.assert.equal(xc.kpiRevenue, 0);
      s.assert.equal(xc.kpiProfit, -450000);
      s.assert.equal(xc.harCount, 0);
      s.assert.deepEqual(xc.numericErrors, []);
      s.assert.equal(/NaN|Infinity/.test(pdfText), false);
      return { profit: xc.kpiProfit, pdfPages: art.pdfInfo.pageCount };
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 5: Harvest only
  await runCase('C05-HARVEST-ONLY', 'Chỉ có thu hoạch', 'Chi 0, doanh thu 1.200.000, lợi nhuận 1.200.000, Excel/PDF nhất quán', async () => {
    const u = await makeUserFixture('HARONLY');
    const a = await createArea(u.user, { name: 'Khu chỉ thu', cropType: 'rice', areaSize: 1, areaUnit: 'ha' });
    await createHarvest(u.user, a, { title: 'Thu lúa đầu mùa', quantity: 200, unit: 'kg', unitPrice: 6000, harvestDate: new Date('2026-06-18T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      const art = await exportAndInspect(p, 'harvest-only');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      await closeContext(p);
      s.assert.equal(xc.kpiExpenses, 0);
      s.assert.equal(xc.kpiRevenue, 1200000);
      s.assert.equal(xc.kpiProfit, 1200000);
      s.assert.equal(xc.expCount, 0);
      s.assert.equal(xc.harCount, 1);
      s.assert.deepEqual(xc.numericErrors, []);
      return { exp: 0, rev: 1200000, profit: 1200000 };
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 8: Revenue = 0 (harvest with unitPrice = 0, and break-even test)
  await runCase('C08-ZERO-REVENUE', 'Doanh thu bằng 0 (thu hoạch đơn giá 0)', 'Doanh thu 0, không NaN/Infinity; PDF badge Hòa vốn không sai khi rev=exp', async () => {
    const u = await makeUserFixture('ZEROREV');
    const a = await createArea(u.user, { name: 'Khu giá 0', cropType: 'vegetable', areaSize: 0.25, areaUnit: 'ha' });
    await createExpense(u.user, a, { title: 'Chi chăm sóc', category: 'irrigation', amount: 100000, expenseDate: new Date('2026-06-10T00:00:00Z') });
    await createHarvest(u.user, a, { title: 'Thu dùng gia đình', quantity: 25, unit: 'kg', unitPrice: 0, harvestDate: new Date('2026-06-20T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      const art = await exportAndInspect(p, 'zero-revenue');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const pdfText = art.pdfDom.map((x) => x.text).join('\n');
      await closeContext(p);
      s.observe({ rev: xc.kpiRevenue, exp: xc.kpiExpenses, profit: xc.kpiProfit, harCount: xc.harCount });
      s.assert.equal(xc.kpiRevenue, 0);
      s.assert.equal(xc.kpiExpenses, 100000);
      s.assert.equal(xc.kpiProfit, -100000);
      s.assert.equal(xc.harCount, 1);
      s.assert.equal(/NaN|Infinity/.test(pdfText), false);
      s.assert.deepEqual(xc.numericErrors, []);
      return { rev: 0, exp: 100000, profit: -100000 };
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 8b: Break-even badge + zero-amount expense category percentage
  await runCase('C08B-BREAKEVEN-AND-ZERO-PCT', 'Hòa vốn & chi phí 0 đồng', 'PDF hiển thị nhãn HÒA VỐN (không phải Cần bổ sung dữ liệu)', async () => {
    const u = await makeUserFixture('BREAKEVEN');
    const a = await createArea(u.user, { name: 'Khu hòa vốn', cropType: 'rice', areaSize: 1, areaUnit: 'ha' });
    await createExpense(u.user, a, { title: 'Chi 100k', category: 'seed', amount: 100000, expenseDate: new Date('2026-06-10T00:00:00Z') });
    await createHarvest(u.user, a, { title: 'Thu 100k', quantity: 10, unit: 'kg', unitPrice: 10000, harvestDate: new Date('2026-06-20T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      const art = await exportAndInspect(p, 'breakeven');
      const pdfText = art.pdfDom.map((x) => x.text).join('\n');
      await closeContext(p);
      s.observe({ hasNeedDataBadge: pdfText.includes('CẦN BỔ SUNG DỮ LIỆU'), hasBreakEvenBadge: pdfText.includes('HÒA VỐN') });
      s.assert.equal(pdfText.includes('CẦN BỔ SUNG DỮ LIỆU'), false, 'Break-even PDF badge must not say Cần bổ sung dữ liệu');
      return { hasBreakEvenBadge: pdfText.includes('HÒA VỐN') };
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 9: Decimal area + Case 10: Decimal quantity + Case 11: Multiple units + Timezone UTC+7 date parity on Harvest
  await runCase('C09-C10-C11-DECIMAL-UNITS-TZ', 'Diện tích thập phân, sản lượng thập phân, nhiều đơn vị (kg/tạ/tấn/bao) và ngày UTC+7 trên Thu hoạch', 'Diện tích 0,35 ha & 125,5 m² không bị làm tròn; tổng sản lượng 94,5 kg + 6 bao thống nhất UI/Excel/PDF; numFmt tổng sản lượng hiển thị thập phân; ngày thu hoạch 23:30Z hiển thị đúng 02/10/2026 ở cả PDF và Excel', async () => {
    const u = await makeUserFixture('UNITS');
    const a1 = await createArea(u.user, { name: 'Khu thập phân 1', cropType: 'durian', areaSize: 0.35, areaUnit: 'ha' });
    const a2 = await createArea(u.user, { name: 'Khu thập phân 2', cropType: 'vegetable', areaSize: 125.5, areaUnit: 'm2' });
    // Exact decimal sums: 1.125 kg + 0.005 ton (=5 kg) + 0.25 quintal (=25 kg) = 31.125 kg; plus 2 bag
    await createHarvest(u.user, a1, { title: 'Thu kg lẻ', quantity: 1.125, unit: 'kg', unitPrice: 10000, harvestDate: new Date('2026-10-01T23:30:00Z') });
    await createHarvest(u.user, a1, { title: 'Thu tấn lẻ', quantity: 0.005, unit: 'ton', unitPrice: 2000000, harvestDate: new Date('2026-10-01T00:00:00Z') });
    await createHarvest(u.user, a1, { title: 'Thu tạ lẻ', quantity: 0.25, unit: 'quintal', unitPrice: 500000, harvestDate: new Date('2026-10-01T00:00:00Z') });
    await createHarvest(u.user, a2, { title: 'Thu theo bao', quantity: 2, unit: 'bag', unitPrice: 150000, harvestDate: new Date('2026-10-01T00:00:00Z') });
    // Also test single-unit decimal harvest on a2? Check separate single-unit export on a1? No, check a2 only? Let's export all AND single decimal kg!
    const expectedRev = 1.125 * 10000 + 0.005 * 2000000 + 0.25 * 500000 + 2 * 150000; // 11250 + 10000 + 125000 + 300000 = 446250
    const p = await openContext(u);
    try {
      await gotoReports(p);
      const cards = await readReportCards(p);
      const art = await exportAndInspect(p, 'decimal-units');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const s2 = getSheetByName(art.xlsxInfo, '02_Khu_canh_tac');
      const a2Row = findRowByText(s2, 3, 'Khu thập phân 2');
      const a2M2Cell = a2Row?.cells.find((c) => c.col === 6);
      const areaTotalRow = findRowByText(s2, 3, 'TỔNG CỘNG');
      const lateHarRow = xc.harRows.find((r) => String(r.cells.find((c) => c.col === 3)?.val).includes('Thu kg lẻ'));
      const lateHarDate = lateHarRow?.cells.find((c) => c.col === 2)?.val;
      const pdfText = art.pdfDom.map((x) => x.text).join('\n');

      // Also test single-unit decimal kg total numFmt in Excel
      const uDec = await makeUserFixture('DECKG');
      const aDec = await createArea(uDec.user, { name: 'Khu kg lẻ', cropType: 'rice', areaSize: 0.25, areaUnit: 'ha' });
      await createHarvest(uDec.user, aDec, { title: 'Đợt lẻ 1', quantity: 1.25, unit: 'kg', unitPrice: 10000, harvestDate: new Date('2026-06-10T00:00:00Z') });
      await createHarvest(uDec.user, aDec, { title: 'Đợt lẻ 2', quantity: 2.5, unit: 'kg', unitPrice: 10000, harvestDate: new Date('2026-06-11T00:00:00Z') });
      await closeContext(p);

      const pDec = await openContext(uDec);
      await gotoReports(pDec);
      const artDec = await exportAndInspect(pDec, 'single-unit-decimal-kg');
      const xcDec = summarizeXlsxCore(artDec.xlsxInfo);
      await closeContext(pDec);

      const obs = {
        expectedRev,
        uiYield: cards['Số đợt thu hoạch']?.sub,
        xlsxOverviewYield: xc.yieldText,
        xlsxSheet4Yield: xc.harTotalQtyVal,
        pdfHasConvertedYield: pdfText.includes('31,125 kg + 2 bao'),
        a2M2Val: a2M2Cell?.val,
        a2M2Fmt: a2M2Cell?.numFmt,
        areaTotalM2Fmt: areaTotalRow?.cells.find((c) => c.col === 6)?.numFmt,
        lateHarDateXlsx: lateHarDate,
        pdfHas02102026: pdfText.includes('02/10/2026'),
        singleUnitTotalVal: xcDec.harTotalQtyVal,
        singleUnitTotalFmt: xcDec.harTotalQtyFmt,
      };
      s.observe(obs);

      s.assert.equal(cards['Số đợt thu hoạch']?.sub, '31,125 kg + 2 bao');
      s.assert.equal(xc.harTotalQtyVal, '31,125 kg + 2 bao');
      s.assert.equal(xc.yieldText, '31,125 kg + 2 bao', 'Sheet 1 yield text must match converted summary');
      s.assert.equal(obs.pdfHasConvertedYield, true, 'PDF total yield must match converted summary 31,125 kg + 2 bao');
      s.assert.equal(xc.kpiRevenue, expectedRev);
      s.assert.equal(a2M2Cell?.val, 125.5);
      s.assert.ok(a2M2Cell?.numFmt?.includes('.'), `Area m2 numFmt must preserve decimals, got: ${a2M2Cell?.numFmt}`);
      s.assert.ok(obs.areaTotalM2Fmt?.includes('.'), `Area total m2 numFmt must preserve decimals, got: ${obs.areaTotalM2Fmt}`);
      s.assert.equal(String(lateHarDate).slice(0, 10), '2026-10-02', 'Harvest Excel date must match UTC+7 calendar day 2026-10-02 like PDF');
      s.assert.equal(xcDec.harTotalQtyVal, 3.75);
      s.assert.ok(xcDec.harTotalQtyFmt?.includes('.'), `Single-unit total qty numFmt must preserve decimals, got: ${xcDec.harTotalQtyFmt}`);
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 15: Cross-year date range (2025-12-01 -> 2026-01-31)
  await runCase('C15-CROSS-YEAR', 'Khoảng thời gian qua năm (12/2025 – 01/2026)', 'Lấy đúng giao dịch cuối 2025 và đầu 2026, loại trừ ngoài kỳ', async () => {
    const u = await makeUserFixture('XYEAR');
    const a = await createArea(u.user, { name: 'Khu xuyên năm', cropType: 'rice', areaSize: 1, areaUnit: 'ha' });
    await createExpense(u.user, a, { title: 'Ngoài kỳ T11-2025', category: 'seed', amount: 50000, expenseDate: new Date('2025-11-30T23:59:59Z') });
    await createExpense(u.user, a, { title: 'Chi T12-2025', category: 'fertilizer', amount: 200000, expenseDate: new Date('2025-12-31T12:00:00Z') });
    await createHarvest(u.user, a, { title: 'Thu T01-2026', quantity: 100, unit: 'kg', unitPrice: 7000, harvestDate: new Date('2026-01-02T00:00:00Z') });
    await createHarvest(u.user, a, { title: 'Ngoài kỳ T02-2026', quantity: 100, unit: 'kg', unitPrice: 7000, harvestDate: new Date('2026-02-01T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(a._id), dateFrom: '2025-12-01', dateTo: '2026-01-31' });
      const cards = await readReportCards(p);
      const art = await exportAndInspect(p, 'cross-year');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const allXlsx = collectAllXlsxText(art.xlsxInfo);
      await closeContext(p);
      s.assert.equal(parseVndText(cards['Tiền đã chi']?.val), 200000);
      s.assert.equal(parseVndText(cards['Tiền thu được']?.val), 700000);
      s.assert.equal(xc.expTotalVal, 200000);
      s.assert.equal(xc.harTotalRevVal, 700000);
      s.assert.equal(allXlsx.includes('Ngoài kỳ'), false);
      return { exp: 200000, rev: 700000, profit: 500000, period: xc.period };
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 17: Pagination overflow (>100 expenses and >100 harvests sharing SAME date) + multi-page PDF (Case 25)
  await runCase('C17-C25-PAGINATION-MULTIPAGE-PDF', 'Dữ liệu vượt phân trang (125 chi phí + 105 thu hoạch cùng ngày) & PDF nhiều trang', 'Excel/PDF đủ 125 chi phí & 105 thu hoạch không trùng/mất, đúng tổng, PDF không cắt trang tại giới hạn 25 trang', async () => {
    const u = await makeUserFixture('PAG');
    const a = await createArea(u.user, { name: 'Khu phân trang lớn', cropType: 'rice', areaSize: 2, areaUnit: 'ha' });
    const sameDate = new Date('2026-06-15T00:00:00Z');
    const expDocs = Array.from({ length: 125 }, (_, i) => ({
      user: u.user._id, cultivationArea: a._id, title: `CHI-PAG-${String(i + 1).padStart(3, '0')}`,
      category: 'fertilizer', amount: 10000 + i * 100, expenseDate: sameDate, paymentStatus: 'paid', paymentMethod: 'cash', archivedAt: null,
    }));
    await s.Expense.insertMany(expDocs);
    const harDocs = Array.from({ length: 105 }, (_, i) => ({
      user: u.user._id, cultivationArea: a._id, title: `THU-PAG-${String(i + 1).padStart(3, '0')}`,
      quantity: 10 + i, unit: 'kg', unitPrice: 5000, totalRevenue: (10 + i) * 5000, harvestDate: sameDate, paymentStatus: 'paid', quality: 'good', archivedAt: null,
    }));
    await s.Harvest.insertMany(harDocs);
    const expectedExp = expDocs.reduce((acc, d) => acc + d.amount, 0);
    const expectedQty = harDocs.reduce((acc, d) => acc + d.quantity, 0);
    const expectedRev = harDocs.reduce((acc, d) => acc + d.totalRevenue, 0);

    // Direct API pagination uniqueness check
    const expSeen = new Set();
    for (let pg = 1; pg <= 2; pg++) {
      const r = await s.request('GET', `/api/reports/details?cultivationAreaId=${a._id}&type=expense&page=${pg}&limit=100`, undefined, u.token);
      s.assert.equal(r.status, 200);
      for (const row of r.data.data.data) expSeen.add(String(row._id));
    }

    const p = await openContext(u);
    try {
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(a._id), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const art = await exportAndInspect(p, 'pagination-multipage');
      const xc = summarizeXlsxCore(art.xlsxInfo);
      const pdfText = art.pdfDom.map((x) => x.text).join('\n');
      const missingExp = expDocs.filter((d) => !pdfText.includes(d.title)).length;
      const missingHar = harDocs.filter((d) => !pdfText.includes(d.title)).length;
      const clipped = art.pdfDom.filter((pg) => pg.scrollHeight > pg.clientHeight + 1).map((pg) => pg.index);
      await closeContext(p);
      const obs = {
        expectedExp, expectedQty, expectedRev,
        apiUniqueExpenses: expSeen.size,
        xlsxExpCount: xc.expCount,
        xlsxUniqueExpTitles: new Set(xc.expRows.map((r) => r.cells.find((c) => c.col === 3)?.val)).size,
        xlsxExpTotal: xc.expTotalVal,
        xlsxHarCount: xc.harCount,
        xlsxUniqueHarTitles: new Set(xc.harRows.map((r) => r.cells.find((c) => c.col === 3)?.val)).size,
        xlsxHarQty: xc.harTotalQtyVal,
        xlsxHarRev: xc.harTotalRevVal,
        pdfPages: art.pdfInfo.pageCount,
        missingExpInPdf: missingExp,
        missingHarInPdf: missingHar,
        clippedPages: clipped,
        pdfAllNonBlank: art.pdfInfo.pages.every((pg) => pg.images[0]?.stddev > 5),
      };
      s.observe(obs);
      s.assert.equal(expSeen.size, 125, 'API pagination must return 125 unique expenses without duplicates');
      s.assert.equal(xc.expCount, 125);
      s.assert.equal(obs.xlsxUniqueExpTitles, 125);
      s.assert.equal(xc.expTotalVal, expectedExp);
      s.assert.equal(xc.harCount, 105);
      s.assert.equal(obs.xlsxUniqueHarTitles, 105);
      s.assert.equal(xc.harTotalQtyVal, expectedQty);
      s.assert.equal(xc.harTotalRevVal, expectedRev);
      s.assert.equal(missingExp, 0);
      s.assert.equal(missingHar, 0);
      s.assert.ok(art.pdfInfo.pageCount >= 6);
      s.assert.deepEqual(clipped, []);
      s.assert.equal(obs.pdfAllNonBlank, true);
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 17b: >50 areas & >4 categories & >4 areas in PDF + same-name area isolation
  await runCase('C17B-AREAS-CATEGORIES-SAMENAME', 'Nhiều hơn 50 khu canh tác, >4 nhóm chi phí, hai khu trùng tên', 'Dropdown đủ 52 khu; báo cáo 1 khu trùng tên không lẫn khu còn lại; PDF mục III & IV không âm thầm cắt bỏ 4 dòng', async () => {
    const u = await makeUserFixture('MANYAREAS');
    const created = [];
    for (let i = 1; i <= 52; i++) {
      created.push(await createArea(u.user, { name: i <= 2 ? 'Ruộng trùng tên' : `Khu phụ ${i}`, cropType: 'rice', areaSize: 0.1, areaUnit: 'ha' }));
    }
    const [dup1, dup2] = created;
    await createExpense(u.user, dup1, { title: 'CHI-DUP1', category: 'fertilizer', amount: 100000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    await createExpense(u.user, dup1, { title: 'CHI-CAT2', category: 'pesticide', amount: 90000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    await createExpense(u.user, dup1, { title: 'CHI-CAT3', category: 'seed', amount: 80000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    await createExpense(u.user, dup1, { title: 'CHI-CAT4', category: 'labor', amount: 70000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    await createExpense(u.user, dup1, { title: 'CHI-CAT5', category: 'irrigation', amount: 60000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    await createExpense(u.user, dup2, { title: 'CHI-DUP2-LEAK', category: 'fuel', amount: 999000, expenseDate: new Date('2026-06-05T00:00:00Z') });
    const p = await openContext(u);
    try {
      await gotoReports(p);
      await p.page.waitForTimeout(500);
      const optionCount = await p.page.locator('form select option').count(); // +1 for "all"
      const artAll = await exportAndInspect(p, 'many-areas-all');
      const pdfPage1 = artAll.pdfDom[0]?.text || '';
      await applyReportFilter(p, { areaId: String(dup1._id) });
      const artDup1 = await exportAndInspect(p, 'dup1-single');
      const dup1XlsxText = collectAllXlsxText(artDup1.xlsxInfo);
      await closeContext(p);
      const obs = {
        dropdownAreaOptions: optionCount - 1,
        pdfPage1HasCat5: pdfPage1.includes('Tưới tiêu'),
        pdfPage1HasOtherAreasSummary: pdfPage1.includes('48 khu canh tác khác'),
        xlsxAreasCount: summarizeXlsxCore(artAll.xlsxInfo).areaCount,
        dup1HasLeak: dup1XlsxText.includes('CHI-DUP2-LEAK'),
      };
      s.observe(obs);
      s.assert.equal(optionCount - 1, 52, 'ReportsPage dropdown must load all 52 areas (paginated beyond limit=50)');
      s.assert.equal(obs.xlsxAreasCount, 52, 'Excel areas sheet must include all 52 areas');
      s.assert.equal(obs.pdfPage1HasCat5, true, 'PDF Page 1 Section IV must include category #5');
      s.assert.equal(obs.pdfPage1HasOtherAreasSummary, true, 'PDF Page 1 Section III must account for remaining 48 areas');
      s.assert.equal(obs.dup1HasLeak, false, 'Same-name area must not leak into single-area export');
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 18: Two different accounts isolation
  await runCase('C18-ACCOUNT-ISOLATION', 'Hai tài khoản khác nhau', 'TK1 không xem/xuất được dữ liệu TK2 kể cả khi truyền thẳng cultivationAreaId của TK2', async () => {
    const rSum = await s.request('GET', `/api/reports/summary?cultivationAreaId=${areaAcc2._id}&dateFrom=2026-06-01&dateTo=2026-06-30`, undefined, acc1.token);
    const rDet = await s.request('GET', `/api/reports/details?cultivationAreaId=${areaAcc2._id}&type=expense`, undefined, acc1.token);
    const rAll = await s.request('GET', '/api/reports/summary?dateFrom=2026-06-01&dateTo=2026-06-30', undefined, acc1.token);
    s.observe({ foreignSummaryStatus: rSum.status, foreignDetailsStatus: rDet.status, acc1AllTotalExp: rAll.data.data.summary.totalExpenses });
    s.assert.equal(rSum.status, 404);
    s.assert.equal(rDet.status, 404, 'GET /api/reports/details for foreign area must return 404 like summary');
    s.assert.equal(rAll.data.data.summary.totalExpenses, 800000);
    return { foreignSummaryStatus: rSum.status, foreignDetailsStatus: rDet.status };
  });

  // Case 19: Archived cultivation area consistency
  await runCase('C19-ARCHIVED-AREA', 'Khu canh tác đã lưu trữ', 'Khu đã lưu trữ bị từ chối (404) ở cả summary và details, và không cộng ngầm vào báo cáo Tất cả khu (đồng bộ với ledger-summary)', async () => {
    const u = await makeUserFixture('ARCH');
    const active = await createArea(u.user, { name: 'Khu đang chạy', cropType: 'rice', areaSize: 1, areaUnit: 'ha' });
    const archived = await createArea(u.user, { name: 'Khu đã lưu trữ', cropType: 'corn', areaSize: 1, areaUnit: 'ha', status: 'archived', archivedAt: new Date() });
    await createExpense(u.user, active, { title: 'Chi khu chạy', category: 'seed', amount: 100000, expenseDate: new Date('2026-06-10T00:00:00Z') });
    await createExpense(u.user, archived, { title: 'CHI-KHU-LUU-TRU', category: 'seed', amount: 777000, expenseDate: new Date('2026-06-10T00:00:00Z') });
    await createHarvest(u.user, archived, { title: 'THU-KHU-LUU-TRU', quantity: 50, unit: 'kg', unitPrice: 10000, harvestDate: new Date('2026-06-15T00:00:00Z') });
    const rSingleSum = await s.request('GET', `/api/reports/summary?cultivationAreaId=${archived._id}`, undefined, u.token);
    const rSingleDet = await s.request('GET', `/api/reports/details?cultivationAreaId=${archived._id}&type=expense`, undefined, u.token);
    const rAllSum = await s.request('GET', '/api/reports/summary', undefined, u.token);
    const rAllDet = await s.request('GET', '/api/reports/details?type=expense', undefined, u.token);
    const ledger = await s.request('GET', '/api/cultivation-areas/ledger-summary', undefined, u.token);
    const ledgerTotal = ledger.data.data.areas.reduce((acc, x) => acc + x.totalExpenses, 0);
    const obs = {
      singleSummaryStatus: rSingleSum.status,
      singleDetailsStatus: rSingleDet.status,
      allSummaryExpenses: rAllSum.data.data.summary.totalExpenses,
      allDetailsCount: rAllDet.data.data.data.length,
      ledgerTotalExpenses: ledgerTotal,
    };
    s.observe(obs);
    s.assert.equal(rSingleSum.status, 404);
    s.assert.equal(rSingleDet.status, 404, 'details must also return 404 for archived area');
    s.assert.equal(rAllSum.data.data.summary.totalExpenses, ledgerTotal, 'report summary (all) must exclude archived areas like ledger-summary');
    s.assert.equal(rAllDet.data.data.data.length, 1, 'report details (all) must exclude archived area records');
    return obs;
  });

  // Invalid query params on /api/reports/details
  await runCase('C19B-DETAILS-VALIDATION', 'Tham số không hợp lệ trên /api/reports/details', 'type sai / page<=0 / limit<=0 trả 400 (không 500 hoặc Infinity)', async () => {
    const rType = await s.request('GET', '/api/reports/details?type=invalid', undefined, acc1.token);
    const rPage = await s.request('GET', '/api/reports/details?type=expense&page=0&limit=10', undefined, acc1.token);
    const rLimit = await s.request('GET', '/api/reports/details?type=expense&page=1&limit=0', undefined, acc1.token);
    const obs = { typeStatus: rType.status, page0Status: rPage.status, limit0Status: rLimit.status, limit0TotalPages: rLimit.data?.data?.pagination?.totalPages };
    s.observe(obs);
    s.assert.equal(rType.status, 400);
    s.assert.equal(rPage.status, 400);
    s.assert.equal(rLimit.status, 400);
    return obs;
  });

  // Case 21: Report API error (no garbled ?, stale data cleared/handled cleanly)
  await runCase('C21-REPORT-API-ERROR', 'API báo cáo trả lỗi 500', 'Hiển thị thông báo lỗi tiếng Việt đúng dấu (không có dấu ?), không hiển thị số liệu cũ gây nhầm lẫn', async () => {
    let failNext = false;
    const p = await openContext(acc1, {
      routePlan: (u) => {
        if (failNext && u.pathname === '/api/reports/summary') {
          return { status: 500, body: { success: false } };
        }
        return {};
      },
    });
    try {
      await gotoReports(p);
      await expect(p.page.getByRole('button', { name: /Xuất Excel/ })).toBeVisible();
      failNext = true;
      await applyReportFilter(p, { areaId: String(areaA._id), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const bodyText = await p.page.locator('body').innerText();
      const exportVisible = await p.page.getByRole('button', { name: /Xuất Excel/ }).count();
      const shotInfo = await closeContext(p, 'c21-report-error');
      const obs = {
        hasQuestionMarkCorruption: /Kh\?ng|b\?o c\?o|Vui l\?ng/.test(bodyText),
        hasProperVietnameseError: bodyText.includes('Không thể tải dữ liệu báo cáo'),
        exportVisibleDuringError: exportVisible > 0,
      };
      s.observe(obs);
      s.assert.equal(obs.hasQuestionMarkCorruption, false, 'Error message must not contain ? encoding corruption');
      s.assert.equal(obs.hasProperVietnameseError, true);
      s.assert.equal(obs.exportVisibleDuringError, false, 'Stale report data/export buttons must not remain actionable after failed filter load');
      s.assert.deepEqual(shotInfo.pageerrors, []);
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 22: Export API error (no garbled ?, no partial file, button unlocked)
  await runCase('C22-EXPORT-API-ERROR', 'API xuất dữ liệu trả lỗi 500', 'Không tải file dở dang, thông báo lỗi tiếng Việt không có dấu ?, mở khóa nút xuất', async () => {
    const p = await openContext(acc1, {
      routePlan: (u) => (u.pathname === '/api/reports/details' ? { status: 500, body: { success: false } } : {}),
    });
    const downloads = [];
    p.page.on('download', (d) => downloads.push(d));
    try {
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(areaA._id), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      await p.page.getByRole('button', { name: /Xuất Excel/ }).click();
      await expect.poll(() => p.dialogs.length, { timeout: 10000 }).toBe(1);
      await expect(p.page.getByRole('button', { name: /Xuất Excel/ })).toBeEnabled();
      const alertMsg = p.dialogs[0]?.message || '';
      await closeContext(p);
      const obs = { alertMsg, downloads: downloads.length, hasQuestionCorruption: /\?/.test(alertMsg) };
      s.observe(obs);
      s.assert.equal(downloads.length, 0);
      s.assert.equal(obs.hasQuestionCorruption, false, 'Export error alert must not contain ? corruption: ' + alertMsg);
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 28: Mobile 375px layout check
  await runCase('C28-MOBILE-375', 'Hiển thị Mobile 375px', 'Không tràn ngang (scrollWidth <= 375), đầy đủ bộ lọc/thẻ/nút xuất', async () => {
    const p = await openContext(acc1, { viewport: { width: 375, height: 812 } });
    try {
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(areaA._id), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const layout = await p.page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
      }));
      const shotInfo = await closeContext(p, 'c28-mobile-375');
      s.observe({ layout, pageerrors: shotInfo.pageerrors, consoleErrors: shotInfo.consoleErrors });
      s.assert.ok(layout.scrollWidth <= layout.clientWidth + 1, `Horizontal overflow on 375px: ${layout.scrollWidth} > ${layout.clientWidth}`);
      s.assert.deepEqual(shotInfo.pageerrors, []);
      return layout;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p); throw e; }
  });

  // Case 20 + Full 15-step E2E integration flow in Chromium (Section 9)
  await runCase('C20-E2E-15-STEPS', 'Luồng tích hợp 15 bước Chromium (tạo khu -> mùa vụ -> nhật ký -> chi phí -> thu hoạch -> báo cáo -> xuất -> sửa -> xóa -> xuất lại)', 'Mọi thay đổi CRUD cập nhật chính xác trên DB, giao diện Báo cáo, Excel và PDF', async () => {
    const u = await makeUserFixture('E2E', { fullName: 'Phạm Minh Tuấn' });
    const p = await openContext(u, { viewport: { width: 1440, height: 900 } });
    try {
      // 1. Login (already authenticated via localStorage session check on /overview)
      await h.goto(p, '/overview');
      await expect(p.page.locator('h1').first()).toBeVisible({ timeout: 15000 });

      // 2. Create cultivation area via UI
      await h.goto(p, '/cultivation-areas/create');
      await expect(p.page.locator('#field-name')).toBeVisible();
      await p.page.locator('#field-name').fill('Ruộng lúa E2E');
      await p.page.locator('#field-cropType').fill('Lúa');
      await p.page.getByRole('option', { name: 'Lúa' }).click().catch(async () => {
        await p.page.locator('ul li').filter({ hasText: /^Lúa$/ }).first().click();
      });
      await p.page.locator('#field-areaSize').fill('1.5');
      await p.page.locator('#field-areaUnit').selectOption('ha');
      await p.page.locator('#field-location').fill('Cao Lãnh, Đồng Tháp');
      await p.page.locator('#field-currentStage').selectOption('growing');
      const [areaResp] = await Promise.all([
        p.page.waitForResponse((r) => r.url().endsWith('/api/cultivation-areas') && r.request().method() === 'POST', { timeout: 15000 }),
        p.page.locator('form button[type="submit"]').evaluate((btn) => btn.click()),
      ]);
      s.assert.equal(areaResp.status(), 201);
      const areaJson = await areaResp.json();
      const areaId = areaJson.data?.id || areaJson.data?._id;
      s.assert.ok(areaId);

      // 3. Create season via UI on area detail page
      await h.goto(p, '/cultivation-areas/' + areaId);
      await p.page.getByRole('button', { name: /Thêm mùa vụ/ }).first().click();
      const sDlg = p.page.getByRole('dialog', { name: 'Thêm mùa vụ canh tác' });
      await expect(sDlg).toBeVisible();
      await sDlg.locator('input[placeholder*="Đông Xuân"]').fill('Vụ Hè Thu 2026');
      const sDates = sDlg.locator('input[data-date-input]');
      await sDates.nth(0).fill('01/06/2026');
      await sDates.nth(1).fill('30/08/2026');
      const waitSeason = p.page.waitForResponse((r) => r.url().includes('/seasons') && r.request().method() === 'POST');
      await sDlg.locator('button[type="submit"]').click();
      s.assert.equal((await waitSeason).status(), 201);
      await expect(sDlg).toHaveCount(0, { timeout: 10000 });

      // 4. Add farming log via UI
      await h.goto(p, '/farming-logs');
      await p.page.getByRole('button', { name: 'Ghi nhật ký', exact: true }).first().click();
      await expect(p.page.locator('#farminglog-area')).toBeVisible();
      await p.page.locator('#farminglog-area').selectOption(String(areaId));
      await p.page.locator('form').getByRole('button', { name: 'Ghi chú', exact: true }).click();
      await p.page.locator('#farminglog-date').fill('05/06/2026');
      await p.page.locator('#farminglog-content').fill('Làm đất chuẩn bị gieo sạ vụ Hè Thu');
      const waitLog = p.page.waitForResponse((r) => r.url().includes('/farming-logs') && r.request().method() === 'POST');
      await p.page.locator('#farminglog-submit').click();
      s.assert.equal((await waitLog).status(), 201);
      await p.page.waitForTimeout(400);

      // 5. Add two expenses via UI on /costs-harvests
      await h.goto(p, '/costs-harvests');
      await expect.poll(() => p.page.locator('select').first().locator('option').evaluateAll((xs) => xs.map((x) => x.value))).toContain(String(areaId));
      await p.page.locator('select').first().selectOption(String(areaId));

      await p.page.getByRole('button', { name: 'Ghi chi phí', exact: true }).click();
      await expect(p.page.locator('#expense-form')).toBeVisible();
      await p.page.locator('#expense-form input[placeholder]').first().fill('Phân bón đợt 1');
      await p.page.locator('#expense-form select').filter({ has: p.page.locator('option[value=fertilizer]') }).selectOption('fertilizer');
      await p.page.locator('#field-amount').fill('300000');
      await p.page.locator('#expense-form input[data-date-input]').fill('10/06/2026');
      const waitExp1 = p.page.waitForResponse((r) => r.url().includes('/expenses') && r.request().method() === 'POST');
      await p.page.locator('button[form=expense-form]').click();
      s.assert.equal((await waitExp1).status(), 201);
      await expect(p.page.locator('#expense-form')).toHaveCount(0, { timeout: 10000 });

      // 6. Add harvest via UI
      await p.page.getByRole('button', { name: 'Ghi thu hoạch', exact: true }).click();
      await expect(p.page.locator('#harvest-form')).toBeVisible();
      await p.page.locator('#harvest-form input[placeholder]').first().fill('Thu lúa E2E đợt 1');
      await p.page.locator('#harvest-form input[data-date-input]').fill('20/06/2026');
      await p.page.locator('#field-quantity').fill('200');
      await p.page.locator('#field-unitPrice').fill('5500');
      const waitHar1 = p.page.waitForResponse((r) => r.url().includes('/harvests') && r.request().method() === 'POST');
      await p.page.locator('button[form=harvest-form]').click();
      s.assert.equal((await waitHar1).status(), 201);
      await expect(p.page.locator('#harvest-form')).toHaveCount(0, { timeout: 10000 });

      // 7-11. Reports -> filter -> verify -> export Excel & PDF
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(areaId), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const cards1 = await readReportCards(p);
      const art1 = await exportAndInspect(p, 'e2e-step10');
      const xc1 = summarizeXlsxCore(art1.xlsxInfo);
      s.assert.equal(parseVndText(cards1['Tiền đã chi']?.val), 300000);
      s.assert.equal(parseVndText(cards1['Tiền thu được']?.val), 1100000);
      s.assert.equal(parseVndText(cards1['Lợi nhuận dự kiến']?.val), 800000);
      s.assert.equal(xc1.expTotalVal, 300000);
      s.assert.equal(xc1.harTotalRevVal, 1100000);

      // 12. Edit expense (300k -> 450k)
      await h.goto(p, '/costs-harvests');
      await expect.poll(() => p.page.locator('select').first().locator('option').evaluateAll((xs) => xs.map((x) => x.value))).toContain(String(areaId));
      await p.page.locator('select').first().selectOption(String(areaId));
      await p.page.locator('button[title="Sửa chi phí"]').first().click();
      await expect(p.page.locator('#expense-form')).toBeVisible();
      await p.page.locator('#field-amount').click();
      await p.page.keyboard.press('Control+A');
      await p.page.keyboard.press('Backspace');
      await p.page.locator('#field-amount').type('450000');
      const waitPutExp = p.page.waitForResponse((r) => r.url().includes('/expenses/') && r.request().method() === 'PUT');
      await p.page.locator('button[form=expense-form]').click();
      s.assert.equal((await waitPutExp).status(), 200);
      await expect(p.page.locator('#expense-form')).toHaveCount(0, { timeout: 10000 });

      // 13. Edit harvest (200 * 5500 = 1.1M -> 250 * 6000 = 1.5M)
      await p.page.locator('button[title="Sửa thu hoạch"]').first().click();
      await expect(p.page.locator('#harvest-form')).toBeVisible();
      await p.page.locator('#field-quantity').click();
      await p.page.keyboard.press('Control+A');
      await p.page.keyboard.press('Backspace');
      await p.page.locator('#field-quantity').type('250');
      await p.page.locator('#field-unitPrice').click();
      await p.page.keyboard.press('Control+A');
      await p.page.keyboard.press('Backspace');
      await p.page.locator('#field-unitPrice').type('6000');
      const waitPutHar = p.page.waitForResponse((r) => r.url().includes('/harvests/') && r.request().method() === 'PUT');
      await p.page.locator('button[form=harvest-form]').click();
      s.assert.equal((await waitPutHar).status(), 200);
      await expect(p.page.locator('#harvest-form')).toHaveCount(0, { timeout: 10000 });

      // Re-check reports after edit
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(areaId), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const cards2 = await readReportCards(p);
      s.assert.equal(parseVndText(cards2['Tiền đã chi']?.val), 450000);
      s.assert.equal(parseVndText(cards2['Tiền thu được']?.val), 1500000);
      s.assert.equal(parseVndText(cards2['Lợi nhuận dự kiến']?.val), 1050000);

      // 14. Delete (archive) expense via UI
      await h.goto(p, '/costs-harvests');
      await expect.poll(() => p.page.locator('select').first().locator('option').evaluateAll((xs) => xs.map((x) => x.value))).toContain(String(areaId));
      await p.page.locator('select').first().selectOption(String(areaId));
      const waitArch = p.page.waitForResponse((r) => r.url().includes('/archive') && r.request().method() === 'PATCH');
      await p.page.locator('button[title="Xóa chi phí"]').first().click();
      s.assert.equal((await waitArch).status(), 200);
      await p.page.waitForTimeout(300);

      // 15. Re-export Excel & PDF after edit + delete (exp=0, rev=1.5M, profit=1.5M)
      await gotoReports(p);
      await applyReportFilter(p, { areaId: String(areaId), dateFrom: '2026-06-01', dateTo: '2026-06-30' });
      const cards3 = await readReportCards(p);
      const art3 = await exportAndInspect(p, 'e2e-step15');
      const xc3 = summarizeXlsxCore(art3.xlsxInfo);
      const pdf3 = art3.pdfDom.map((x) => x.text).join('\n');
      const info = await closeContext(p, 'e2e-step15-reports');

      const obs = {
        step10: { exp: xc1.expTotalVal, rev: xc1.harTotalRevVal, profit: xc1.kpiProfit },
        step13: { exp: parseVndText(cards2['Tiền đã chi']?.val), rev: parseVndText(cards2['Tiền thu được']?.val), profit: parseVndText(cards2['Lợi nhuận dự kiến']?.val) },
        step15: {
          uiExp: parseVndText(cards3['Tiền đã chi']?.val),
          uiRev: parseVndText(cards3['Tiền thu được']?.val),
          uiProfit: parseVndText(cards3['Lợi nhuận dự kiến']?.val),
          xlsxExp: xc3.expTotalVal,
          xlsxRev: xc3.harTotalRevVal,
          xlsxProfit: xc3.kpiProfit,
          pdfHas1500: pdf3.includes('1.500.000'),
        },
        pageerrors: info.pageerrors,
      };
      s.observe(obs);
      s.assert.equal(obs.step15.uiExp, 0);
      s.assert.equal(obs.step15.uiRev, 1500000);
      s.assert.equal(obs.step15.uiProfit, 1500000);
      s.assert.equal(obs.step15.xlsxExp, 0);
      s.assert.equal(obs.step15.xlsxRev, 1500000);
      s.assert.equal(obs.step15.xlsxProfit, 1500000);
      s.assert.equal(obs.step15.pdfHas1500, true);
      s.assert.deepEqual(info.pageerrors, []);
      return obs;
    } catch (e) { if (!p.page.isClosed()) await closeContext(p, 'e2e-fail'); throw e; }
  });
};
