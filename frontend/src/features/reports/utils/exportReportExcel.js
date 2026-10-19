import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { normalizeReportData, toExcelReportDate } from './reportNormalizer';
import { summarizeHarvestQuantities, formatHarvestQuantitySummary } from '../../../utils/harvestUnits';

/**
 * exportReportToExcel
 * Xuất sổ tính Excel (.xlsx) 4 Sheet cao cấp chuẩn Dashboard & Báo cáo Tài chính Doanh nghiệp:
 * - 01_Tong_quan: Dashboard KPI Cards, Khối nhận xét điều hành, Bảng chỉ tiêu & Cơ cấu chi phí.
 * - 02_Khu_canh_tac: Bảng danh sách khu canh tác + Dòng tổng diện tích m².
 * - 03_Chi_phi: Bảng chi tiết chi phí + Dòng tổng cộng (Formula + Pre-calculated Result).
 * - 04_Thu_hoach: Bảng chi tiết thu hoạch + Dòng tổng cộng (Formula + Pre-calculated Result).
 */
export const exportReportToExcel = async (rawReportData, customFilters = {}, { isCurrent = () => true } = {}) => {
  try {
    const data = normalizeReportData(rawReportData, customFilters);
    const { metadata, summary, assessment, expenseCategories, areas, expenses, harvests } = data;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Nông Trợ AI';
    workbook.lastModifiedBy = 'Hệ thống Quản lý Nông Trợ AI';
    workbook.created = new Date();
    workbook.modified = new Date();

    const isProfitable = summary.status === 'PROFITABLE';
    const isLoss = summary.status === 'LOSS';

    // Helper: Định dạng Header bảng
    const styleHeader = (cell, customBg = 'FF047857') => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: customBg }
      };
      cell.font = {
        name: 'Segoe UI',
        color: { argb: 'FFFFFFFF' },
        bold: true,
        size: 10.5
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF065F46' } },
        left: { style: 'thin', color: { argb: 'FF065F46' } },
        bottom: { style: 'thin', color: { argb: 'FF065F46' } },
        right: { style: 'thin', color: { argb: 'FF065F46' } }
      };
    };

    // Helper: Định dạng Cell dữ liệu
    const styleCell = (cell, isEven = false) => {
      cell.font = { name: 'Segoe UI', size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
      if (isEven) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' }
        };
      }
    };

    // =========================================================================
    // SHEET 1: 01_Tong_quan (EXECUTIVE DASHBOARD)
    // =========================================================================
    const wsOverview = workbook.addWorksheet('01_Tong_quan', {
      views: [{ showGridLines: true }]
    });

    wsOverview.columns = [
      { key: 'A', width: 6 },
      { key: 'B', width: 22 },
      { key: 'C', width: 22 },
      { key: 'D', width: 22 },
      { key: 'E', width: 22 },
      { key: 'F', width: 22 },
      { key: 'G', width: 22 }
    ];

    // 1.1 Banner Tiêu đề Dashboard
    wsOverview.mergeCells('B1:G1');
    const mainTitle = wsOverview.getCell('B1');
    mainTitle.value = 'NÔNG TRỢ AI — BÁO CÁO ĐIỀU HÀNH CANH TÁC & TÀI CHÍNH';
    mainTitle.font = { name: 'Segoe UI', size: 15, bold: true, color: { argb: 'FF047857' } };
    mainTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    mainTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
    mainTitle.border = { bottom: { style: 'medium', color: { argb: 'FF059669' } } };
    wsOverview.getRow(1).height = 32;

    // 1.2 Khối Metadata (Thông tin báo cáo)
    wsOverview.getCell('B3').value = 'Mã báo cáo:';
    wsOverview.getCell('B3').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF475569' } };
    wsOverview.getCell('C3').value = metadata.reportCode;
    wsOverview.getCell('C3').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF047857' } };

    wsOverview.getCell('D3').value = 'Kỳ báo cáo:';
    wsOverview.getCell('D3').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF475569' } };
    wsOverview.getCell('E3').value = metadata.period;
    wsOverview.getCell('E3').font = { name: 'Segoe UI', size: 9.5 };

    wsOverview.getCell('F3').value = 'Ngày xuất:';
    wsOverview.getCell('F3').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF475569' } };
    wsOverview.getCell('G3').value = metadata.exportDate;
    wsOverview.getCell('G3').font = { name: 'Segoe UI', size: 9.5 };

    wsOverview.getCell('B4').value = 'Người xuất:';
    wsOverview.getCell('B4').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF475569' } };
    wsOverview.getCell('C4').value = metadata.userName;
    wsOverview.getCell('C4').font = { name: 'Segoe UI', size: 9.5 };

    wsOverview.getCell('D4').value = 'Khu vực:';
    wsOverview.getCell('D4').font = { name: 'Segoe UI', bold: true, size: 9.5, color: { argb: 'FF475569' } };
    wsOverview.mergeCells('E4:G4');
    wsOverview.getCell('E4').value = metadata.cultivationAreaName;
    wsOverview.getCell('E4').font = { name: 'Segoe UI', size: 9.5 };

    // 1.3 KHỐI KPI CARDS (DASHBOARD BLOCKS)
    // Card 1: Doanh thu (B6:C8)
    wsOverview.mergeCells('B6:C6');
    const card1Title = wsOverview.getCell('B6');
    card1Title.value = 'TỔNG DOANH THU';
    card1Title.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF1E40AF' } };
    card1Title.alignment = { horizontal: 'center', vertical: 'middle' };
    card1Title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };

    wsOverview.mergeCells('B7:C7');
    const card1Value = wsOverview.getCell('B7');
    card1Value.value = summary.totalRevenue;
    card1Value.numFmt = '#,##0 "₫"';
    card1Value.font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: 'FF1D4ED8' } };
    card1Value.alignment = { horizontal: 'center', vertical: 'middle' };
    card1Value.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };

    wsOverview.mergeCells('B8:C8');
    const card1Sub = wsOverview.getCell('B8');
    card1Sub.value = `${summary.harvestCount} đợt thu hoạch`;
    card1Sub.font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FF3B82F6' } };
    card1Sub.alignment = { horizontal: 'center', vertical: 'middle' };
    card1Sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };

    // Card 2: Chi phí (D6:E8)
    wsOverview.mergeCells('D6:E6');
    const card2Title = wsOverview.getCell('D6');
    card2Title.value = 'TỔNG CHI PHÍ';
    card2Title.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF92400E' } };
    card2Title.alignment = { horizontal: 'center', vertical: 'middle' };
    card2Title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };

    wsOverview.mergeCells('D7:E7');
    const card2Value = wsOverview.getCell('D7');
    card2Value.value = summary.totalExpenses;
    card2Value.numFmt = '#,##0 "₫"';
    card2Value.font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: 'FFB45309' } };
    card2Value.alignment = { horizontal: 'center', vertical: 'middle' };
    card2Value.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };

    wsOverview.mergeCells('D8:E8');
    const card2Sub = wsOverview.getCell('D8');
    card2Sub.value = `${summary.expenseCount} khoản mục chi`;
    card2Sub.font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FFD97706' } };
    card2Sub.alignment = { horizontal: 'center', vertical: 'middle' };
    card2Sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };

    // Card 3: Lợi nhuận ròng (F6:G8) - Tự đổi màu theo trạng thái lãi/lỗ
    const profitBg = isProfitable ? 'FFF0FDF4' : isLoss ? 'FFFEF2F2' : 'FFF8FAFC';
    const profitBorder = isProfitable ? 'FF86EFAC' : isLoss ? 'FFFCA5A5' : 'FFCBD5E1';
    const profitColor = isProfitable ? 'FF15803D' : isLoss ? 'FFDC2626' : 'FF475569';

    wsOverview.mergeCells('F6:G6');
    const card3Title = wsOverview.getCell('F6');
    card3Title.value = 'LỢI NHUẬN RÒNG';
    card3Title.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: profitColor } };
    card3Title.alignment = { horizontal: 'center', vertical: 'middle' };
    card3Title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: profitBg } };

    wsOverview.mergeCells('F7:G7');
    const card3Value = wsOverview.getCell('F7');
    card3Value.value = summary.netProfit;
    card3Value.numFmt = '#,##0 "₫"';
    card3Value.font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: profitColor } };
    card3Value.alignment = { horizontal: 'center', vertical: 'middle' };
    card3Value.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: profitBg } };

    wsOverview.mergeCells('F8:G8');
    const card3Sub = wsOverview.getCell('F8');
    card3Sub.value = `Margin: ${summary.profitMarginFormatted} | ROI: ${summary.roiFormatted}`;
    card3Sub.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: profitColor } };
    card3Sub.alignment = { horizontal: 'center', vertical: 'middle' };
    card3Sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: profitBg } };

    // Thêm border cho các Cards
    const applyCardBorder = (startCol, endCol, borderColor) => {
      for (let r = 6; r <= 8; r++) {
        for (let c of [startCol, endCol]) {
          const cell = wsOverview.getCell(`${c}${r}`);
          cell.border = {
            top: r === 6 ? { style: 'thin', color: { argb: borderColor } } : undefined,
            bottom: r === 8 ? { style: 'thin', color: { argb: borderColor } } : undefined,
            left: c === startCol ? { style: 'thin', color: { argb: borderColor } } : undefined,
            right: c === endCol ? { style: 'thin', color: { argb: borderColor } } : undefined
          };
        }
      }
    };
    applyCardBorder('B', 'C', 'FFBFDBFE');
    applyCardBorder('D', 'E', 'FFFDE68A');
    applyCardBorder('F', 'G', profitBorder);

    // 1.4 KHỐI NHẬN XÉT ĐIỀU HÀNH (EXECUTIVE BRIEFING)
    wsOverview.mergeCells('B10:G12');
    const briefingCell = wsOverview.getCell('B10');
    briefingCell.value = `• ĐÁNH GIÁ CHUNG: ${assessment.summary}\n• KHUYẾN NGHỊ VẬN HÀNH: ${assessment.recommendation}`;
    briefingCell.font = { name: 'Segoe UI', size: 9.5, color: { argb: 'FF0F172A' } };
    briefingCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    briefingCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: profitBg } };
    briefingCell.border = {
      top: { style: 'thin', color: { argb: profitBorder } },
      left: { style: 'thin', color: { argb: profitBorder } },
      bottom: { style: 'thin', color: { argb: profitBorder } },
      right: { style: 'thin', color: { argb: profitBorder } }
    };
    wsOverview.getRow(10).height = 18;
    wsOverview.getRow(11).height = 18;
    wsOverview.getRow(12).height = 18;

    // 1.5 BẢNG TÓM TẮT CHỈ SỐ KINH TẾ (SUMMARY TABLE)
    wsOverview.getCell('B14').value = 'I. CHỈ TIÊU KINH TẾ TỔNG HỢP';
    wsOverview.getCell('B14').font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF0F172A' } };

    const metricHeaders = ['STT', 'Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Tỷ lệ / Đánh giá'];
    wsOverview.mergeCells('C15:D15');
    wsOverview.mergeCells('F15:G15');
    
    wsOverview.getCell('B15').value = 'STT';
    wsOverview.getCell('C15').value = 'Chỉ tiêu sản xuất & tài chính';
    wsOverview.getCell('E15').value = 'Giá trị';
    wsOverview.getCell('F15').value = 'Đánh giá / Diễn giải';
    
    ['B15', 'C15', 'D15', 'E15', 'F15', 'G15'].forEach(pos => styleHeader(wsOverview.getCell(pos)));
    wsOverview.getRow(15).height = 24;

    const metricRows = [
      { stt: 1, name: 'Tổng doanh thu', val: summary.totalRevenue, fmt: '#,##0 "₫"', eval: `Ghi nhận từ ${summary.harvestCount} đợt thu hoạch`, color: 'FF1D4ED8' },
      { stt: 2, name: 'Tổng chi phí', val: summary.totalExpenses, fmt: '#,##0 "₫"', eval: `Hạch toán từ ${summary.expenseCount} khoản chi`, color: 'FFB45309' },
      { stt: 3, name: 'Lợi nhuận ròng', val: summary.netProfit, fmt: '#,##0 "₫"', eval: isProfitable ? 'Đạt hiệu quả sinh lời dương' : isLoss ? 'Thâm hụt chi phí sản xuất' : 'Hòa vốn', color: profitColor },
      { stt: 4, name: 'Tỷ suất lợi nhuận (Profit Margin)', val: summary.profitMargin / 100, fmt: '0.00%', eval: 'Lợi nhuận ròng / Tổng doanh thu', color: profitColor },
      { stt: 5, name: 'Tỷ suất hoàn vốn (ROI)', val: summary.roi / 100, fmt: '0.00%', eval: 'Lợi nhuận ròng / Tổng chi phí đầu tư', color: profitColor },
      { stt: 6, name: 'Tổng sản lượng thu hoạch', val: summary.totalYieldText, fmt: '@', eval: 'Sản lượng đã thu theo các đơn vị', color: 'FF0F172A' }
    ];

    let metricRowIdx = 16;
    metricRows.forEach((item, index) => {
      wsOverview.mergeCells(`C${metricRowIdx}:D${metricRowIdx}`);
      wsOverview.mergeCells(`F${metricRowIdx}:G${metricRowIdx}`);

      const isEven = index % 2 === 1;
      ['B', 'C', 'D', 'E', 'F', 'G'].forEach(col => styleCell(wsOverview.getCell(`${col}${metricRowIdx}`), isEven));

      wsOverview.getCell(`B${metricRowIdx}`).value = item.stt;
      wsOverview.getCell(`B${metricRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };

      wsOverview.getCell(`C${metricRowIdx}`).value = item.name;
      wsOverview.getCell(`C${metricRowIdx}`).font = { name: 'Segoe UI', size: 9.5, bold: true };

      const valCell = wsOverview.getCell(`E${metricRowIdx}`);
      valCell.value = item.val;
      valCell.numFmt = item.fmt;
      valCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: item.color } };
      valCell.alignment = { horizontal: typeof item.val === 'number' ? 'right' : 'center', vertical: 'middle' };

      const evalCell = wsOverview.getCell(`F${metricRowIdx}`);
      evalCell.value = item.eval;
      evalCell.font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FF64748B' } };

      wsOverview.getRow(metricRowIdx).height = 20;
      metricRowIdx++;
    });

    // 1.6 BẢNG CƠ CẤU CHI PHÍ CANH TÁC
    const costStartRow = metricRowIdx + 1;
    wsOverview.getCell(`B${costStartRow}`).value = 'II. CƠ CẤU CHI PHÍ CANH TÁC THEO NHÓM';
    wsOverview.getCell(`B${costStartRow}`).font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF0F172A' } };

    const costHeaderRowIdx = costStartRow + 1;
    wsOverview.mergeCells(`C${costHeaderRowIdx}:D${costHeaderRowIdx}`);
    wsOverview.mergeCells(`F${costHeaderRowIdx}:G${costHeaderRowIdx}`);

    wsOverview.getCell(`B${costHeaderRowIdx}`).value = 'STT';
    wsOverview.getCell(`C${costHeaderRowIdx}`).value = 'Nhóm chi phí';
    wsOverview.getCell(`E${costHeaderRowIdx}`).value = 'Số tiền (VNĐ)';
    wsOverview.getCell(`F${costHeaderRowIdx}`).value = 'Tỷ trọng (%)';

    ['B', 'C', 'D', 'E', 'F', 'G'].forEach(col => styleHeader(wsOverview.getCell(`${col}${costHeaderRowIdx}`)));
    wsOverview.getRow(costHeaderRowIdx).height = 24;

    let costDataRowIdx = costHeaderRowIdx + 1;
    if (expenseCategories.length > 0) {
      expenseCategories.forEach((cat, index) => {
        wsOverview.mergeCells(`C${costDataRowIdx}:D${costDataRowIdx}`);
        wsOverview.mergeCells(`F${costDataRowIdx}:G${costDataRowIdx}`);

        const isEven = index % 2 === 1;
        ['B', 'C', 'D', 'E', 'F', 'G'].forEach(col => styleCell(wsOverview.getCell(`${col}${costDataRowIdx}`), isEven));

        wsOverview.getCell(`B${costDataRowIdx}`).value = cat.stt;
        wsOverview.getCell(`B${costDataRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };

        wsOverview.getCell(`C${costDataRowIdx}`).value = cat.category;
        wsOverview.getCell(`C${costDataRowIdx}`).font = { name: 'Segoe UI', size: 9.5, bold: true };

        const amtCell = wsOverview.getCell(`E${costDataRowIdx}`);
        amtCell.value = cat.amount;
        amtCell.numFmt = '#,##0 "₫"';
        amtCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFB45309' } };
        amtCell.alignment = { horizontal: 'right', vertical: 'middle' };

        const pctCell = wsOverview.getCell(`F${costDataRowIdx}`);
        pctCell.value = cat.percentage / 100;
        pctCell.numFmt = '0.00%';
        pctCell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF047857' } };
        pctCell.alignment = { horizontal: 'center', vertical: 'middle' };

        wsOverview.getRow(costDataRowIdx).height = 20;
        costDataRowIdx++;
      });

      // Total Row cơ cấu chi phí
      wsOverview.mergeCells(`B${costDataRowIdx}:D${costDataRowIdx}`);
      wsOverview.mergeCells(`F${costDataRowIdx}:G${costDataRowIdx}`);

      ['B', 'C', 'D', 'E', 'F', 'G'].forEach(col => {
        const cell = wsOverview.getCell(`${col}${costDataRowIdx}`);
        styleCell(cell);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      });

      const totalLabel = wsOverview.getCell(`B${costDataRowIdx}`);
      totalLabel.value = 'TỔNG CỘNG CHI PHÍ';
      totalLabel.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF991B1B' } };
      totalLabel.alignment = { horizontal: 'center', vertical: 'middle' };

      const totalAmtCell = wsOverview.getCell(`E${costDataRowIdx}`);
      // Gán CẢ formula VÀ result tính sẵn để đảm bảo hiển thị trên mọi viewer
      totalAmtCell.value = {
        formula: `SUM(E${costHeaderRowIdx + 1}:E${costDataRowIdx - 1})`,
        result: summary.totalExpenses
      };
      totalAmtCell.numFmt = '#,##0 "₫"';
      totalAmtCell.font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FFDC2626' } };
      totalAmtCell.alignment = { horizontal: 'right', vertical: 'middle' };

      const totalPctCell = wsOverview.getCell(`F${costDataRowIdx}`);
      totalPctCell.value = 1;
      totalPctCell.numFmt = '0.00%';
      totalPctCell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF047857' } };
      totalPctCell.alignment = { horizontal: 'center', vertical: 'middle' };
      wsOverview.getRow(costDataRowIdx).height = 22;
    }


    // =========================================================================
    // SHEET 2: 02_Khu_canh_tac (DANH SÁCH KHU CANH TÁC)
    // =========================================================================
    const wsAreas = workbook.addWorksheet('02_Khu_canh_tac', {
      views: [{ state: 'frozen', ySplit: 3, showGridLines: true }]
    });

    wsAreas.columns = [
      { key: 'stt', width: 8 },
      { key: 'id', width: 16 },
      { key: 'name', width: 28 },
      { key: 'cropType', width: 22 },
      { key: 'area', width: 18 },
      { key: 'areaM2', width: 20 },
      { key: 'location', width: 32 },
      { key: 'stage', width: 20 },
      { key: 'status', width: 18 }
    ];

    wsAreas.mergeCells('A1:I1');
    const areaTitle = wsAreas.getCell('A1');
    areaTitle.value = 'DANH SÁCH KHU CANH TÁC ÁP DỤNG';
    areaTitle.font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FF047857' } };
    areaTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    areaTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
    wsAreas.getRow(1).height = 28;

    const areaHeaders = ['STT', 'Mã khu', 'Tên khu canh tác', 'Cây trồng chính', 'Diện tích', 'Quy đổi (m²)', 'Vị trí / Địa chỉ', 'Giai đoạn', 'Trạng thái'];
    const areaHeaderRow = wsAreas.getRow(3);
    areaHeaderRow.values = areaHeaders;
    areaHeaderRow.height = 25;
    areaHeaders.forEach((_, idx) => styleHeader(areaHeaderRow.getCell(idx + 1)));
    wsAreas.autoFilter = 'A3:I3';

    let totalAreaM2 = 0;

    if (areas.length > 0) {
      areas.forEach((area, index) => {
        totalAreaM2 += Number(area.areaSizeM2) || 0;

        const row = wsAreas.addRow([
          area.stt,
          area.id,
          area.name,
          area.cropType,
          area.areaFormatted,
          area.areaSizeM2,
          area.location,
          area.currentStage,
          area.status
        ]);
        row.height = 20;
        const isEven = index % 2 === 1;
        for (let c = 1; c <= 9; c++) styleCell(row.getCell(c), isEven);

        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(3).font = { name: 'Segoe UI', size: 10, bold: true };
        row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(6).numFmt = '#,##0';
        row.getCell(8).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(9).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(9).font = { name: 'Segoe UI', bold: true, color: { argb: 'FF047857' } };
      });

      // Total Row Khu canh tác
      const areaTotalRow = wsAreas.addRow([
        '',
        '',
        `TỔNG CỘNG (${areas.length} KHU VỰC)`,
        '',
        '',
        { formula: `SUM(F4:F${3 + areas.length})`, result: totalAreaM2 },
        '',
        '',
        ''
      ]);
      areaTotalRow.height = 24;
      for (let c = 1; c <= 9; c++) {
        styleCell(areaTotalRow.getCell(c));
        areaTotalRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
      }
      areaTotalRow.getCell(3).font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FF047857' } };
      areaTotalRow.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
      areaTotalRow.getCell(6).numFmt = '#,##0';
      areaTotalRow.getCell(6).font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF047857' } };
    } else {
      const row = wsAreas.addRow(['-', '-', 'Chưa có khu canh tác nào được ghi nhận', '-', '-', 0, '-', '-', '-']);
      wsAreas.mergeCells(`A${row.number}:I${row.number}`);
      row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell(1).font = { name: 'Segoe UI', italic: true, color: { argb: 'FF64748B' } };
      row.height = 24;
      for (let c = 1; c <= 9; c++) styleCell(row.getCell(c));
    }


    // =========================================================================
    // SHEET 3: 03_Chi_phi (DANH SÁCH CHI PHÍ)
    // =========================================================================
    const wsExpenses = workbook.addWorksheet('03_Chi_phi', {
      views: [{ state: 'frozen', ySplit: 3, showGridLines: true }]
    });

    wsExpenses.columns = [
      { key: 'stt', width: 8 },
      { key: 'date', width: 16 },
      { key: 'title', width: 34 },
      { key: 'category', width: 22 },
      { key: 'area', width: 26 },
      { key: 'paymentMethod', width: 18 },
      { key: 'amount', width: 24 },
      { key: 'note', width: 34 }
    ];

    wsExpenses.mergeCells('A1:H1');
    const expTitle = wsExpenses.getCell('A1');
    expTitle.value = 'DANH SÁCH CÁC KHOẢN CHI TIÊU CANH TÁC';
    expTitle.font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FF047857' } };
    expTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    expTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
    wsExpenses.getRow(1).height = 28;

    const expHeaders = ['STT', 'Ngày ghi nhận', 'Tên khoản chi', 'Danh mục', 'Khu canh tác', 'Phương thức', 'Số tiền (VNĐ)', 'Ghi chú'];
    const expHeaderRow = wsExpenses.getRow(3);
    expHeaderRow.values = expHeaders;
    expHeaderRow.height = 25;
    expHeaders.forEach((_, idx) => styleHeader(expHeaderRow.getCell(idx + 1)));
    wsExpenses.autoFilter = 'A3:H3';

    if (expenses.length > 0) {
      expenses.forEach((item, index) => {
        const row = wsExpenses.addRow([
          item.stt,
          toExcelReportDate(item.date) || '',
          item.title,
          item.category,
          item.areaName,
          item.paymentMethod,
          item.amount,
          item.note
        ]);
        row.height = 20;
        const isEven = index % 2 === 1;
        for (let c = 1; c <= 8; c++) styleCell(row.getCell(c), isEven);

        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).numFmt = 'dd/mm/yyyy';
        row.getCell(3).font = { name: 'Segoe UI', size: 10, bold: true };
        row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(7).numFmt = '#,##0 "₫"';
        row.getCell(7).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFDC2626' } };
        row.getCell(8).font = { name: 'Segoe UI', size: 9.5, italic: true, color: { argb: 'FF64748B' } };
      });

      // Total Row Chi phí: Gán cả formula và kết quả tính sẵn
      const expTotalRow = wsExpenses.addRow([
        '',
        '',
        `TỔNG CỘNG CHI PHÍ (${expenses.length} KHOẢN)`,
        '',
        '',
        '',
        { formula: `SUM(G4:G${3 + expenses.length})`, result: summary.totalExpenses },
        ''
      ]);
      expTotalRow.height = 24;
      for (let c = 1; c <= 8; c++) {
        styleCell(expTotalRow.getCell(c));
        expTotalRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      }
      expTotalRow.getCell(3).font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FF991B1B' } };
      expTotalRow.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
      expTotalRow.getCell(7).numFmt = '#,##0 "₫"';
      expTotalRow.getCell(7).font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFDC2626' } };
    } else {
      const row = wsExpenses.addRow(['-', '-', 'Chưa có ghi nhận khoản chi nào trong kỳ báo cáo', '-', '-', '-', 0, '-']);
      wsExpenses.mergeCells(`A${row.number}:H${row.number}`);
      row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell(1).font = { name: 'Segoe UI', italic: true, color: { argb: 'FF64748B' } };
      row.height = 24;
      for (let c = 1; c <= 8; c++) styleCell(row.getCell(c));
    }


    // =========================================================================
    // SHEET 4: 04_Thu_hoach (DANH SÁCH THU HOẠCH)
    // =========================================================================
    const wsHarvests = workbook.addWorksheet('04_Thu_hoach', {
      views: [{ state: 'frozen', ySplit: 3, showGridLines: true }]
    });

    wsHarvests.columns = [
      { key: 'stt', width: 8 },
      { key: 'date', width: 16 },
      { key: 'title', width: 32 },
      { key: 'area', width: 24 },
      { key: 'quantity', width: 16 },
      { key: 'unit', width: 12 },
      { key: 'price', width: 20 },
      { key: 'revenue', width: 24 },
      { key: 'quality', width: 20 },
      { key: 'note', width: 30 }
    ];

    wsHarvests.mergeCells('A1:J1');
    const harTitle = wsHarvests.getCell('A1');
    harTitle.value = 'DANH SÁCH CÁC ĐỢT THU HOẠCH NÔNG SẢN';
    harTitle.font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FF047857' } };
    harTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    harTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
    wsHarvests.getRow(1).height = 28;

    const harHeaders = ['STT', 'Ngày thu hoạch', 'Tên đợt thu', 'Khu canh tác', 'Sản lượng', 'Đơn vị', 'Đơn giá (VNĐ / 1 đơn vị)', 'Doanh thu (VNĐ)', 'Chất lượng', 'Ghi chú'];
    const harHeaderRow = wsHarvests.getRow(3);
    harHeaderRow.values = harHeaders;
    harHeaderRow.height = 25;
    harHeaders.forEach((_, idx) => styleHeader(harHeaderRow.getCell(idx + 1)));
    wsHarvests.autoFilter = 'A3:J3';

    if (harvests.length > 0) {
      harvests.forEach((item, index) => {
        const row = wsHarvests.addRow([
          item.stt,
          item.date ? new Date(item.date) : '',
          item.title,
          item.areaName,
          item.quantity,
          item.unit,
          item.unitPrice,
          item.totalRevenue,
          item.quality,
          item.note
        ]);
        row.height = 20;
        const isEven = index % 2 === 1;
        for (let c = 1; c <= 10; c++) styleCell(row.getCell(c), isEven);

        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).numFmt = 'dd/mm/yyyy';
        row.getCell(3).font = { name: 'Segoe UI', size: 10, bold: true };
        row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).numFmt = '#,##0.###';
        row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(7).numFmt = '#,##0 "₫"';
        row.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(8).numFmt = '#,##0 "₫"';
        row.getCell(8).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF1D4ED8' } };
        row.getCell(9).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(10).font = { name: 'Segoe UI', size: 9.5, italic: true, color: { argb: 'FF64748B' } };
      });

      // Tổng sản lượng: cùng một đơn vị thì giữ công thức SUM;
      // khác đơn vị thì ghi văn bản đã quy đổi (kg/tạ/tấn) và tách riêng bao/trái.
      const harvestUnitCodes = harvests.map((item) => ({ unit: item.unitCode, quantity: item.quantity }));
      const distinctUnits = new Set(harvestUnitCodes.map((item) => item.unit || 'kg'));
      const isSingleUnit = distinctUnits.size === 1;
      const totalQuantityValue = isSingleUnit
        ? {
            formula: `SUM(E4:E${3 + harvests.length})`,
            result: harvests.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
          }
        : formatHarvestQuantitySummary(summarizeHarvestQuantities(harvestUnitCodes));

      // Total Row Thu hoạch: Gán cả formula và kết quả tính sẵn
      const harTotalRow = wsHarvests.addRow([
        '',
        '',
        `TỔNG CỘNG DOANH THU (${harvests.length} ĐỢT)`,
        '',
        totalQuantityValue,
        isSingleUnit ? harvests[0].unit : '',
        '',
        { formula: `SUM(H4:H${3 + harvests.length})`, result: summary.totalRevenue },
        '',
        ''
      ]);
      harTotalRow.height = 24;
      for (let c = 1; c <= 10; c++) {
        styleCell(harTotalRow.getCell(c));
        harTotalRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      }
      harTotalRow.getCell(3).font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FF1E40AF' } };
      harTotalRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
      harTotalRow.getCell(5).numFmt = '#,##0';
      harTotalRow.getCell(5).font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FF1E40AF' } };
      harTotalRow.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
      harTotalRow.getCell(8).numFmt = '#,##0 "₫"';
      harTotalRow.getCell(8).font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF1D4ED8' } };
    } else {
      const row = wsHarvests.addRow(['-', '-', 'Chưa có ghi nhận đợt thu hoạch nào trong kỳ báo cáo', '-', 0, '-', 0, 0, '-', '-']);
      wsHarvests.mergeCells(`A${row.number}:J${row.number}`);
      row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell(1).font = { name: 'Segoe UI', italic: true, color: { argb: 'FF64748B' } };
      row.height = 24;
      for (let c = 1; c <= 10; c++) styleCell(row.getCell(c));
    }

    // =========================================================================
    // XUẤT WORKBOOK RA FILE EXCEL (.XLSX)
    // =========================================================================
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `bao-cao-hieu-qua-canh-tac-nong-tro-ai-${dateStr}.xlsx`;
    if (!isCurrent()) return false;
    saveAs(blob, fileName);

    return true;
  } catch (error) {
    console.error('Export Excel failed:', error);
    throw error;
  }
};
