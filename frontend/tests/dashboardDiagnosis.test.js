import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

let vite;
let RecentDiagnosis;

before(async () => {
  // Load only the JSX component in memory, without the app, environment files or HTTP listener.
  vite = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envDir: false,
    publicDir: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const component = await vite.ssrLoadModule('/src/components/overview/OverviewRecentDiagnosis.jsx');
  RecentDiagnosis = component.default;
});
after(async () => vite?.close());

function render(diagnoses) {
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(RecentDiagnosis, { diagnoses })));
}

function record(id, mainDiagnosis) {
  return {
    _id: id, source: 'ai-vision', cropType: 'rice', createdAt: '2026-04-09T08:00:00Z',
    result: {
      status: 'QA', severity: 'medium', confidence: 40, mainDiagnosis, possibleCause: 'QA',
      diseaseCandidates: [], observations: [], recommendations: [], preventionTips: [],
      whenToAskExpert: 'QA', disclaimer: 'QA',
    },
  };
}

test('Uses nested results in API order, even on the same date, and keeps the three-card limit', () => {
  const titles = ['Kết quả QA thứ nhất', 'Không đủ dữ liệu để kết luận', 'Tên rất dài '.repeat(50).trim()];
  const items = titles.map((title, i) => record(String(i), title));
  const html = render([...items, record('4', 'Ngoài danh sách')]);
  let last = -1;
  for (const title of titles) {
    assert.ok(html.indexOf(title) > last);
    last = html.indexOf(title);
  }
  assert.doesNotMatch(html, /Không rõ kết quả|Ngoài danh sách/);
  assert.match(html, /Lúa/);
  assert.match(html, /Chưa có ảnh/);
});

test('Missing or invalid results never become a diagnosis or an inconclusive result', () => {
  const item = record('1', 'Không được hiện');
  for (const value of [
    null, undefined, {}, { mainDiagnosis: 'Không được hiện' },
    { ...item, result: null }, { ...item, result: { mainDiagnosis: 'Không được hiện' } },
    record('2', '  '), { ...item, source: 'ai-unavailable' }, { ...item, source: 'rule-based-fallback' },
  ]) {
    const html = render([value]);
    assert.match(html, /Dữ liệu chẩn đoán không hợp lệ/);
    assert.doesNotMatch(html, /Không được hiện|Không đủ dữ liệu|Invalid Date|undefined/);
  }
});

test('Keeps image fields from current and legacy records', () => {
  const item = record('1', 'QA');
  const url = 'https://qa.invalid/photo.png';
  for (const fields of [{ image: { url } }, { images: [{ url }] }, { images: [{ secureUrl: url }] }]) {
    assert.ok(render([{ ...item, ...fields }]).includes('src="' + url + '"'));
  }
});

test('Empty or malformed lists show no cards', () => {
  for (const items of [undefined, null, [], {}, 'bad']) assert.equal(render(items), '');
});
