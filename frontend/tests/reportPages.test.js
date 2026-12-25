import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReportPages, expenseRowHeight, harvestRowHeight } from '../src/features/reports/utils/buildReportPages.js';

const LONG = 'Vườn sầu riêng Tân Châu lô số 1 dọc kênh có tên rất dài để thử xuống dòng trong bảng báo cáo';
const rows = (count, prefix, long) => Array.from({ length: count }, (_, index) => ({
  title: `${prefix} ${index}${long && index % 2 ? ` ${LONG}` : ''}`,
  areaName: long && index % 3 === 0 ? LONG : 'Khu 1',
}));
const build = (expenses, harvests) => buildReportPages({ metadata: {}, summary: {}, expenses, harvests });
// 1123px page - 44px padding - 50px header - 24px footer.
const PAGE_ROOM = 1005;

for (const long of [false, true]) for (const [expenseCount, harvestCount] of [[0, 0], [1, 1], [3, 0], [36, 5], [40, 24], [67, 24], [200, 90]]) {
  test(`Report pages keep every row once and never overflow: ${expenseCount}/${harvestCount}${long ? ' long names' : ''}`, () => {
    const expenses = rows(expenseCount, 'Chi', long), harvests = rows(harvestCount, 'Thu', long);
    const pages = build(expenses, harvests);
    const sections = pages.flatMap(page => page.sections || []);
    const items = type => sections.filter(section => section.type === type).flatMap(section => section.items);
    assert.deepEqual(items('EXPENSES'), expenses);
    assert.deepEqual(items('HARVESTS'), harvests);
    assert.equal(sections.filter(section => section.type === 'SIGNATURE').length, 1);
    for (const type of ['EXPENSES', 'HARVESTS']) assert.equal(sections.filter(section => section.type === type && section.showTotal).length, 1);
    for (const page of pages.slice(1)) {
      const height = page.sections.reduce((sum, section) => {
        if (section.type === 'SIGNATURE') return sum + 145;
        const heightOf = section.type === 'EXPENSES' ? expenseRowHeight : harvestRowHeight;
        return sum + 68 + section.items.reduce((total, row) => total + heightOf(row), 0) + (section.showTotal ? 26 : 0);
      }, 0);
      assert.ok(height <= PAGE_ROOM, `page ${page.pageNumber}: ${height}px`);
      assert.equal(page.totalPages, pages.length);
    }
  });
}

test('A row grows with its wrapped text', () => {
  assert.equal(expenseRowHeight({ title: 'Phân bón', areaName: 'Khu 1' }), 24);
  assert.ok(expenseRowHeight({ title: LONG, areaName: 'Khu 1' }) > 24);
  assert.ok(harvestRowHeight({ title: 'Đợt 1', areaName: 'x'.repeat(150) }) > 60);
});
