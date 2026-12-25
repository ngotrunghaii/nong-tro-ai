/**
 * buildReportPages.js
 * Thuật toán phân trang động thông minh (Smart Pagination Engine) cho Báo cáo PDF A4:
 * - Phân bổ nội dung dựa trên chiều cao tối đa của trang A4 (USABLE_HEIGHT = 980px).
 * - Loại bỏ hoàn toàn tình trạng trang 2 bị trống hoặc trang 3 thừa (no blank pages).
 * - Bảng nối dài sang trang sau LUÔN lặp lại đầy đủ Header bảng (<thead>).
 * - Dòng "TỔNG CỘNG" chỉ xuất hiện ở cuối bảng khi đã hiển thị hết dữ liệu.
 * - Khối chữ ký và ghi chú LUÔN gắn liền với phần kết luận của trang cuối (tránh cô lập một mình trên trang trắng).
 */
const SINGLE_ROW_HEIGHT = 24;
const LINE_HEIGHT = 12;
const TABLE_WIDTH = 730;
const CELL_PADDING = 14;

// Width of the 9px table text; without a canvas (unit tests) a wide average character is assumed.
let canvasContext;
const textWidth = (text, weight) => {
  if (typeof document === 'undefined') return text.length * 5.5;
  canvasContext ??= document.createElement('canvas').getContext('2d');
  canvasContext.font = `${weight} 9px "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
  return canvasContext.measureText(text).width;
};

const countLines = (text, columnShare, weight) => {
  const available = TABLE_WIDTH * columnShare - CELL_PADDING;
  let lines = 1;
  let used = 0;
  for (const word of String(text ?? '').split(/\s+/)) {
    const width = textWidth(`${word} `, weight);
    if (used > 0 && used + width > available) { lines++; used = 0; }
    lines += Math.ceil(width / available) - 1;
    used += width > available ? width % available : width;
  }
  return lines;
};

// Long names wrap inside the fixed A4 page, so the height of a row depends on its text.
// The shares are the column widths of the two tables in ReportPrintTemplate.
const rowHeight = (row, titleShare) => Math.max(
  SINGLE_ROW_HEIGHT,
  Math.max(countLines(row.title, titleShare, 600), countLines(row.areaName, 0.2, 400)) * LINE_HEIGHT + 10
);
export const expenseRowHeight = row => rowHeight(row, 0.32);
export const harvestRowHeight = row => rowHeight(row, 0.3);

const totalHeight = (rows, heightOf) => rows.reduce((sum, row) => sum + heightOf(row), 0);
const countFitting = (rows, heightOf, available) => {
  let used = 0;
  let count = 0;
  while (count < rows.length && used + heightOf(rows[count]) <= available) used += heightOf(rows[count++]);
  return count;
};

export const buildReportPages = (data) => {
  const { metadata, summary, assessment, expenseCategories, areas, expenses, harvests } = data;
  const pages = [];

  // =========================================================================
  // TRANG 1: TỔNG QUAN ĐIỀU HÀNH, KPI, ĐÁNH GIÁ, KHU VỰC & CƠ CẤU CHI PHÍ
  // =========================================================================
  pages.push({
    pageNumber: 1,
    type: 'OVERVIEW',
    metadata,
    summary,
    assessment,
    expenseCategories: expenseCategories || [],
    areas: areas || []
  });

  // Dung lượng chiều cao khả dụng trên các trang chi tiết
  // 1123px - 42px (Mini Header) - 24px (Footer) - 44px (Padding top/bottom) = 1013px
  const USABLE_HEIGHT = 980; // Ngưỡng an toàn 980px để tránh tràn
  const TABLE_HEADER_OVERHEAD = 58; // Section Heading (28px) + thead (26px) + margin (4px)
  const TABLE_TOTAL_HEIGHT = 26;
  const SIGNATURE_BLOCK_HEIGHT = 145;
  const SECTION_GAP = 14;

  let currentExpenses = [...(expenses || [])];
  let currentHarvests = [...(harvests || [])];
  let signaturePlaced = false;

  let pageIndex = 2;

  while (currentExpenses.length > 0 || currentHarvests.length > 0 || !signaturePlaced) {
    let remainingHeight = USABLE_HEIGHT;
    const pageSections = [];

    // 1. Phân bổ Bảng Chi phí
    if (currentExpenses.length > 0) {
      const isFirstExpenseChunk = currentExpenses.length === expenses.length;
      const baseExpenseHeight = TABLE_HEADER_OVERHEAD;
      const fullExpenseHeight = baseExpenseHeight + totalHeight(currentExpenses, expenseRowHeight) + TABLE_TOTAL_HEIGHT;

      // Nếu không còn thu hoạch và trang này cần nhận chữ ký:
      const willNeedSignatureHere = currentHarvests.length === 0 && !signaturePlaced;
      const requiredHeightWithSig = fullExpenseHeight + (willNeedSignatureHere ? (SIGNATURE_BLOCK_HEIGHT + SECTION_GAP) : 0);

      if (remainingHeight >= requiredHeightWithSig) {
        // Nhét hết toàn bộ chi phí + đủ chỗ cho chữ ký
        pageSections.push({
          type: 'EXPENSES',
          title: isFirstExpenseChunk
            ? `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (${expenses.length} KHOẢN)`
            : `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (TIẾP THEO)`,
          items: currentExpenses,
          isContinuation: !isFirstExpenseChunk,
          showTotal: true,
          totalAmount: summary.totalExpensesFormatted
        });
        remainingHeight -= (fullExpenseHeight + SECTION_GAP);
        currentExpenses = [];
      } else if (remainingHeight >= fullExpenseHeight && !willNeedSignatureHere) {
        // Đủ cho chi phí (và vẫn còn bảng thu hoạch phía sau để chứa chữ ký)
        pageSections.push({
          type: 'EXPENSES',
          title: isFirstExpenseChunk
            ? `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (${expenses.length} KHOẢN)`
            : `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (TIẾP THEO)`,
          items: currentExpenses,
          isContinuation: !isFirstExpenseChunk,
          showTotal: true,
          totalAmount: summary.totalExpensesFormatted
        });
        remainingHeight -= (fullExpenseHeight + SECTION_GAP);
        currentExpenses = [];
      } else {
        // Cần cắt bớt chi phí sang trang tiếp
        const availableForRows = remainingHeight - baseExpenseHeight;
        let countToTake = Math.max(1, countFitting(currentExpenses, expenseRowHeight, availableForRows));

        // Tránh orphan row: nếu lấy hết mà không đủ chỗ cho chữ ký, giữ lại 3 dòng sang trang sau
        if (countToTake >= currentExpenses.length && willNeedSignatureHere) {
          countToTake = Math.max(1, currentExpenses.length - 3);
        } else if (currentExpenses.length - countToTake < 2 && currentExpenses.length > 3) {
          countToTake = currentExpenses.length - 2;
        }

        const chunk = currentExpenses.slice(0, countToTake);
        currentExpenses = currentExpenses.slice(countToTake);

        pageSections.push({
          type: 'EXPENSES',
          title: isFirstExpenseChunk
            ? `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (PHẦN 1)`
            : `V. CHI TIẾT CÁC KHOẢN CHI TIÊU (TIẾP THEO)`,
          items: chunk,
          isContinuation: !isFirstExpenseChunk,
          showTotal: currentExpenses.length === 0,
          totalAmount: summary.totalExpensesFormatted
        });
        remainingHeight = 0; // Trang này đã kín
      }
    } else if (expenses.length === 0 && !pages.some(p => p.sections?.some(s => s.type === 'EXPENSES'))) {
      // Trường hợp không có khoản chi nào
      pageSections.push({
        type: 'EXPENSES',
        title: 'V. CHI TIẾT CÁC KHOẢN CHI TIÊU (0 KHOẢN)',
        items: [],
        isContinuation: false,
        showTotal: true,
        totalAmount: summary.totalExpensesFormatted
      });
      remainingHeight -= (TABLE_HEADER_OVERHEAD + 28 + SECTION_GAP);
    }

    // 2. Phân bổ Bảng Thu hoạch (nếu còn chỗ)
    if (currentHarvests.length > 0 && remainingHeight > (TABLE_HEADER_OVERHEAD + totalHeight(currentHarvests.slice(0, 2), harvestRowHeight) + TABLE_TOTAL_HEIGHT)) {
      const isFirstHarvestChunk = currentHarvests.length === harvests.length;
      const baseHarvestHeight = TABLE_HEADER_OVERHEAD;
      const fullHarvestHeight = baseHarvestHeight + totalHeight(currentHarvests, harvestRowHeight) + TABLE_TOTAL_HEIGHT;
      const willNeedSignatureHere = !signaturePlaced;
      const requiredHeightWithSig = fullHarvestHeight + (willNeedSignatureHere ? (SIGNATURE_BLOCK_HEIGHT + SECTION_GAP) : 0);

      if (remainingHeight >= requiredHeightWithSig) {
        // Nhét hết toàn bộ thu hoạch + đủ chỗ cho chữ ký
        pageSections.push({
          type: 'HARVESTS',
          title: isFirstHarvestChunk
            ? `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (${harvests.length} ĐỢT)`
            : `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (TIẾP THEO)`,
          items: currentHarvests,
          isContinuation: !isFirstHarvestChunk,
          showTotal: true,
          totalRevenue: summary.totalRevenueFormatted
        });
        remainingHeight -= (fullHarvestHeight + SECTION_GAP);
        currentHarvests = [];
      } else if (remainingHeight >= fullHarvestHeight && remainingHeight - fullHarvestHeight < SIGNATURE_BLOCK_HEIGHT) {
        // Nếu lấy hết thu hoạch thì KHÔNG đủ chỗ cho chữ ký -> Giữ lại ít nhất 2 đợt thu hoạch cho trang sau
        let countToTake = Math.max(1, currentHarvests.length - 2);
        const chunk = currentHarvests.slice(0, countToTake);
        currentHarvests = currentHarvests.slice(countToTake);

        pageSections.push({
          type: 'HARVESTS',
          title: isFirstHarvestChunk
            ? `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (PHẦN 1)`
            : `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (TIẾP THEO)`,
          items: chunk,
          isContinuation: !isFirstHarvestChunk,
          showTotal: currentHarvests.length === 0,
          totalRevenue: summary.totalRevenueFormatted
        });
        remainingHeight = 0;
      } else {
        // Cần cắt bớt thu hoạch sang trang tiếp
        const availableForRows = remainingHeight - baseHarvestHeight;
        let countToTake = Math.max(1, countFitting(currentHarvests, harvestRowHeight, availableForRows));
        if (countToTake >= currentHarvests.length && currentHarvests.length > 2) {
          countToTake = currentHarvests.length - 2;
        }

        const chunk = currentHarvests.slice(0, countToTake);
        currentHarvests = currentHarvests.slice(countToTake);

        pageSections.push({
          type: 'HARVESTS',
          title: isFirstHarvestChunk
            ? `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (PHẦN 1)`
            : `VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (TIẾP THEO)`,
          items: chunk,
          isContinuation: !isFirstHarvestChunk,
          showTotal: currentHarvests.length === 0,
          totalRevenue: summary.totalRevenueFormatted
        });
        remainingHeight = 0;
      }
    } else if (harvests.length === 0 && !pages.some(p => p.sections?.some(s => s.type === 'HARVESTS')) && currentExpenses.length === 0) {
      // Trường hợp không có đợt thu hoạch nào
      pageSections.push({
        type: 'HARVESTS',
        title: 'VI. CHI TIẾT CÁC ĐỢT THU HOẠCH (0 ĐỢT)',
        items: [],
        isContinuation: false,
        showTotal: true,
        totalRevenue: summary.totalRevenueFormatted
      });
      remainingHeight -= (TABLE_HEADER_OVERHEAD + 28 + SECTION_GAP);
    }

    // 3. Phân bổ Khối Chữ ký & Lưu ý (khi đã hết dữ liệu bảng)
    if (currentExpenses.length === 0 && currentHarvests.length === 0 && !signaturePlaced) {
      if (remainingHeight >= SIGNATURE_BLOCK_HEIGHT || pageSections.length === 0) {
        pageSections.push({
          type: 'SIGNATURE',
          title: 'VII. LƯU Ý & XÁC NHẬN BÁO CÁO',
          userName: metadata.userName
        });
        signaturePlaced = true;
      }
    }

    if (pageSections.length > 0) {
      pages.push({
        pageNumber: pageIndex,
        type: 'DETAILS',
        sections: pageSections
      });
      pageIndex++;
    }
    if (pageIndex > 500) break; // Ngắt safeguard
  }

  // Gán tổng số trang đồng nhất
  const totalPages = pages.length;
  pages.forEach(p => {
    p.totalPages = totalPages;
  });

  return pages;
};
