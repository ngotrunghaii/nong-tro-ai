import { normalizeReportData, formatMoneyVND } from '../utils/reportNormalizer';
import { buildReportPages } from '../utils/buildReportPages';

/**
 * ReportPrintTemplate
 * Component render HTML hoàn chỉnh phục vụ in ấn / chuyển đổi sang PDF.
 */
const ReportPrintTemplate = ({ reportData, filters: directFilters }) => {
  const data = normalizeReportData(reportData, directFilters);
  const { metadata, summary, assessment, expenseCategories, areas } = data;
  const pages = buildReportPages(data);

  const isProfitable = summary.status === 'PROFITABLE';
  const isLoss = summary.status === 'LOSS';

  // Bảng màu thiết kế chuyên nghiệp Nông Trợ AI
  const colors = {
    primary: '#047857', // Emerald 700
    primaryLight: '#ECFDF5', // Emerald 50
    primaryBorder: '#A7F3D0', // Emerald 200
    revenue: '#1D4ED8', // Blue 700
    expense: '#B45309', // Amber 700
    profit: isProfitable ? '#059669' : isLoss ? '#DC2626' : '#475569',
    textMain: '#0F172A', // Slate 900
    textMuted: '#334155', // Slate 700
    textSub: '#64748B', // Slate 500
    bgHeader: '#047857',
    bgZebra: '#F8FAFC',
    borderLight: '#E2E8F0',
    borderDark: '#CBD5E1'
  };

  // Styles chung cho trang A4 (794px x 1123px ở 96 DPI)
  const pageContainerStyle = {
    width: '794px',
    height: '1123px',
    minHeight: '1123px',
    maxHeight: '1123px',
    backgroundColor: '#FFFFFF',
    color: colors.textMain,
    fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    padding: '24px 32px 20px 32px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    pageBreakInside: 'avoid',
    breakInside: 'avoid'
  };

  const sectionHeadingStyle = {
    fontSize: '11px',
    fontWeight: '800',
    color: colors.primary,
    borderLeft: `4px solid ${colors.primary}`,
    paddingLeft: '7px',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.3px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    pageBreakInside: 'avoid',
    breakInside: 'avoid'
  };

  const tableHeaderStyle = {
    backgroundColor: colors.bgHeader,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '9.5px',
    padding: '5px 6px',
    textAlign: 'left',
    border: '1px solid #065F46'
  };

  const tableCellStyle = {
    padding: '4px 6px',
    fontSize: '9px',
    border: `1px solid ${colors.borderLight}`,
    color: colors.textMain,
    lineHeight: '1.25',
    overflowWrap: 'anywhere'
  };

  return (
    <div style={{ backgroundColor: '#E2E8F0', padding: 0, margin: 0 }}>
      {pages.map((page) => {
        if (page.type === 'OVERVIEW') {
          return (
            <div key={`page-${page.pageNumber}`} className="pdf-page-container" style={pageContainerStyle}>
              <div>
                {/* 1. HEADER THƯƠNG HIỆU */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    paddingBottom: '10px',
                    borderBottom: `2px solid ${colors.primary}`,
                    marginBottom: '10px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          backgroundColor: colors.primary,
                          color: '#FFFFFF',
                          fontWeight: '900',
                          fontSize: '11px',
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}
                      >
                        NÔNG TRỢ AI
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: colors.primary, letterSpacing: '0.4px' }}>
                        HỆ THỐNG QUẢN LÝ CANH TÁC THÔNG MINH
                      </span>
                    </div>
                    <div style={{ fontSize: '9px', color: colors.textSub, marginTop: '2px' }}>
                      Nền tảng hỗ trợ kỹ thuật số & hạch toán kinh tế nông hộ đa cây trồng
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '9px', lineHeight: '1.35', color: colors.textSub }}>
                    <div>
                      Mã báo cáo: <strong style={{ color: colors.primary, fontSize: '9.5px' }}>{metadata.reportCode}</strong>
                    </div>
                    <div>
                      Ngày xuất: <strong style={{ color: colors.textMain }}>{metadata.exportDate}</strong>
                    </div>
                    <div>
                      Người xuất: <strong style={{ color: colors.textMain }}>{metadata.userName}</strong>
                    </div>
                  </div>
                </div>

                {/* 2. TIÊU ĐỀ BÁO CÁO & PHẠM VI */}
                <div style={{ textAlign: 'center', margin: '6px 0 10px 0' }}>
                  <h1
                    style={{
                      fontSize: '16.5px',
                      fontWeight: '900',
                      color: colors.primary,
                      margin: '0 0 4px 0',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    BÁO CÁO HIỆU QUẢ CANH TÁC & TÀI CHÍNH
                  </h1>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', fontSize: '9.5px' }}>
                    <span
                      style={{
                        backgroundColor: '#F1F5F9',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        color: colors.textMuted,
                        border: '1px solid #CBD5E1'
                      }}
                    >
                      Kỳ báo cáo: <strong style={{ color: colors.textMain }}>{metadata.period}</strong>
                    </span>
                    <span
                      style={{
                        backgroundColor: colors.primaryLight,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        color: colors.primary,
                        border: `1px solid ${colors.primaryBorder}`,
                        fontWeight: '700'
                      }}
                    >
                      Phạm vi: {metadata.cultivationAreaName}
                    </span>
                  </div>
                </div>

                {/* 3. KHỐI KPI TỔNG QUAN */}
                <div style={{ marginBottom: '10px' }}>
                  <div style={sectionHeadingStyle}>
                    <span>I. TỔNG QUAN KẾT QUẢ KINH TẾ</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '6px' }}>
                    {/* Card 1: Doanh thu */}
                    <div
                      style={{
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #BFDBFE',
                        borderRadius: '6px',
                        padding: '7px 8px',
                        textAlign: 'center'
                      }}
                    >
                      <div style={{ fontSize: '9px', fontWeight: '700', color: '#1E40AF', textTransform: 'uppercase' }}>
                        Tổng Doanh Thu
                      </div>
                      <div style={{ fontSize: '14.5px', fontWeight: '900', color: '#1D4ED8', marginTop: '2px' }}>
                        {summary.totalRevenueFormatted}
                      </div>
                      <div style={{ fontSize: '8.5px', color: '#3B82F6', marginTop: '1px' }}>
                        Từ {summary.harvestCount} đợt thu hoạch
                      </div>
                    </div>

                    {/* Card 2: Chi phí */}
                    <div
                      style={{
                        backgroundColor: '#FFFBEB',
                        border: '1px solid #FDE68A',
                        borderRadius: '6px',
                        padding: '7px 8px',
                        textAlign: 'center'
                      }}
                    >
                      <div style={{ fontSize: '9px', fontWeight: '700', color: '#92400E', textTransform: 'uppercase' }}>
                        Tổng Chi Phí
                      </div>
                      <div style={{ fontSize: '14.5px', fontWeight: '900', color: '#B45309', marginTop: '2px' }}>
                        {summary.totalExpensesFormatted}
                      </div>
                      <div style={{ fontSize: '8.5px', color: '#D97706', marginTop: '1px' }}>
                        Hạch toán {summary.expenseCount} khoản mục
                      </div>
                    </div>

                    {/* Card 3: Lợi nhuận ròng */}
                    <div
                      style={{
                        backgroundColor: isProfitable ? '#F0FDF4' : isLoss ? '#FEF2F2' : '#F8FAFC',
                        border: `1px solid ${isProfitable ? '#86EFAC' : isLoss ? '#FCA5A5' : '#CBD5E1'}`,
                        borderRadius: '6px',
                        padding: '7px 8px',
                        textAlign: 'center'
                      }}
                    >
                      <div
                        style={{
                          fontSize: '9px',
                          fontWeight: '700',
                          color: isProfitable ? '#166534' : isLoss ? '#991B1B' : '#475569',
                          textTransform: 'uppercase'
                        }}
                      >
                        Lợi Nhuận Ròng
                      </div>
                      <div style={{ fontSize: '14.5px', fontWeight: '900', color: colors.profit, marginTop: '2px' }}>
                        {summary.netProfitFormatted}
                      </div>
                      <div
                        style={{
                          fontSize: '8.5px',
                          color: isProfitable ? '#15803D' : isLoss ? '#DC2626' : '#64748B',
                          marginTop: '1px',
                          fontWeight: '600'
                        }}
                      >
                        Tỷ suất: {summary.profitMarginFormatted}
                      </div>
                    </div>
                  </div>

                  {/* Dòng phụ: Sản lượng & ROI */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      backgroundColor: '#F8FAFC',
                      border: `1px solid ${colors.borderLight}`,
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '9px'
                    }}
                  >
                    <div>
                      <strong>Tổng sản lượng nông sản:</strong>{' '}
                      <span style={{ color: colors.primary, fontWeight: '700' }}>{summary.totalYieldText}</span>
                    </div>
                    <div>
                      <strong>Tỷ suất hoàn vốn (ROI):</strong>{' '}
                      <span style={{ color: colors.profit, fontWeight: '700' }}>{summary.roiFormatted}</span>
                    </div>
                  </div>
                </div>

                {/* 4. NHẬN XÉT & KHUYẾN NGHỊ ĐIỀU HÀNH */}
                <div style={{ marginBottom: '10px' }}>
                  <div style={sectionHeadingStyle}>
                    <span>II. ĐÁNH GIÁ & KHUYẾN NGHỊ VẬN HÀNH TỰ ĐỘNG</span>
                  </div>

                  <div
                    style={{
                      backgroundColor: isProfitable ? '#F0FDF4' : isLoss ? '#FEF2F2' : '#F8FAFC',
                      border: `1px solid ${isProfitable ? '#86EFAC' : isLoss ? '#FCA5A5' : '#CBD5E1'}`,
                      borderRadius: '6px',
                      padding: '6px 8px',
                      fontSize: '9px',
                      lineHeight: '1.35'
                    }}
                  >
                    <div style={{ marginBottom: '2px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '1px 5px',
                          borderRadius: '3px',
                          fontSize: '8px',
                          fontWeight: '800',
                          textTransform: 'uppercase',
                          backgroundColor: isProfitable ? '#059669' : isLoss ? '#DC2626' : '#64748B',
                          color: '#FFFFFF',
                          marginRight: '6px'
                        }}
                      >
                        {isProfitable ? 'Đạt hiệu quả' : isLoss ? 'Cảnh báo thâm hụt' : summary.status === 'BREAK_EVEN' ? 'Hòa vốn' : 'Cần bổ sung dữ liệu'}
                      </span>
                      <span style={{ fontWeight: '600', color: colors.textMain }}>{assessment.summary}</span>
                    </div>
                    <div style={{ color: colors.textMuted, fontSize: '8.5px' }}>
                      <strong>Khuyến nghị:</strong> {assessment.recommendation}
                    </div>
                  </div>
                </div>

                {/* 5. DANH SÁCH KHU CANH TÁC */}
                <div style={{ marginBottom: '10px' }}>
                  <div style={sectionHeadingStyle}>
                    <span>III. DANH SÁCH KHU CANH TÁC ÁP DỤNG ({areas.length} KHU VỰC)</span>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${colors.borderLight}` }}>
                    <thead style={{ display: 'table-header-group' }}>
                      <tr style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                        <th style={{ ...tableHeaderStyle, width: '8%', textAlign: 'center' }}>STT</th>
                        <th style={{ ...tableHeaderStyle, width: '30%' }}>Tên khu canh tác</th>
                        <th style={{ ...tableHeaderStyle, width: '18%' }}>Cây trồng</th>
                        <th style={{ ...tableHeaderStyle, width: '18%', textAlign: 'right' }}>Diện tích</th>
                        <th style={{ ...tableHeaderStyle, width: '14%', textAlign: 'center' }}>Giai đoạn</th>
                        <th style={{ ...tableHeaderStyle, width: '12%', textAlign: 'center' }}>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {areas.length > 0 ? (
                        <>
                          {areas.slice(0, 4).map((area, idx) => (
                            <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                              <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.textSub }}>{area.stt}</td>
                              <td style={{ ...tableCellStyle, fontWeight: '700' }}>{area.name}</td>
                              <td style={{ ...tableCellStyle }}>{area.cropType}</td>
                              <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '600' }}>{area.areaFormatted}</td>
                              <td style={{ ...tableCellStyle, textAlign: 'center' }}>{area.currentStage}</td>
                              <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.primary, fontWeight: '600' }}>
                                {area.status}
                              </td>
                            </tr>
                          ))}
                          {areas.length > 4 && (
                            <tr style={{ backgroundColor: colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                              <td colSpan="6" style={{ ...tableCellStyle, textAlign: 'center', fontStyle: 'italic', color: colors.textMuted }}>
                                ... và {areas.length - 4} khu canh tác khác trong phạm vi báo cáo
                              </td>
                            </tr>
                          )}
                        </>
                      ) : (
                        <tr>
                          <td colSpan="6" style={{ ...tableCellStyle, textAlign: 'center', fontStyle: 'italic', color: colors.textSub }}>
                            Chưa có dữ liệu khu canh tác
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* 6. CƠ CẤU CHI PHÍ THEO NHÓM */}
                <div style={{ marginBottom: '6px' }}>
                  <div style={sectionHeadingStyle}>
                    <span>IV. CƠ CẤU CHI PHÍ CANH TÁC THEO NHÓM</span>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${colors.borderLight}` }}>
                    <thead style={{ display: 'table-header-group' }}>
                      <tr style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                        <th style={{ ...tableHeaderStyle, width: '8%', textAlign: 'center' }}>STT</th>
                        <th style={{ ...tableHeaderStyle, width: '40%' }}>Nhóm chi phí</th>
                        <th style={{ ...tableHeaderStyle, width: '28%', textAlign: 'right' }}>Số tiền (VNĐ)</th>
                        <th style={{ ...tableHeaderStyle, width: '24%', textAlign: 'center' }}>Tỷ trọng (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenseCategories.length > 0 ? (
                        <>
                          {expenseCategories.slice(0, 4).map((cat, idx) => (
                            <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                              <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.textSub }}>{cat.stt}</td>
                              <td style={{ ...tableCellStyle, fontWeight: '600' }}>{cat.category}</td>
                              <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '700', color: colors.expense }}>
                                {cat.amountFormatted}
                              </td>
                              <td style={{ ...tableCellStyle, textAlign: 'center', fontWeight: '700', color: colors.primary }}>
                                {cat.percentageFormatted}
                              </td>
                            </tr>
                          ))}
                          {expenseCategories.length > 4 && (() => {
                            const rest = expenseCategories.slice(4);
                            const restAmt = rest.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
                            const restPct = summary.totalExpenses > 0 ? Number(((restAmt / summary.totalExpenses) * 100).toFixed(2)) : 0;
                            return (
                              <tr style={{ backgroundColor: colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                                <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.textSub }}>5</td>
                                <td style={{ ...tableCellStyle, fontWeight: '600', fontStyle: 'italic' }}>
                                  Nhóm khác ({rest.map((c) => c.category).join(', ')})
                                </td>
                                <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '700', color: colors.expense }}>
                                  {formatMoneyVND(restAmt)}
                                </td>
                                <td style={{ ...tableCellStyle, textAlign: 'center', fontWeight: '700', color: colors.primary }}>
                                  {restPct}%
                                </td>
                              </tr>
                            );
                          })()}
                        </>
                      ) : (
                        <tr>
                          <td colSpan="4" style={{ ...tableCellStyle, textAlign: 'center', fontStyle: 'italic', color: colors.textSub }}>
                            Chưa có ghi nhận khoản chi nào trong kỳ báo cáo
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FOOTER TRANG 1 */}
              <div
                style={{
                  paddingTop: '6px',
                  borderTop: `1px solid ${colors.borderLight}`,
                  fontSize: '8.5px',
                  color: colors.textSub,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span>Nông Trợ AI — Báo cáo sản xuất & tài chính nông nghiệp</span>
                <span>Trang {page.pageNumber}/{page.totalPages}</span>
              </div>
            </div>
          );
        }

        // =========================================================================
        // TRANG CHI TIẾT (TRANG 2 TRỞ ĐI)
        // =========================================================================
        return (
          <div key={`page-${page.pageNumber}`} className="pdf-page-container" style={pageContainerStyle}>
            <div>
              {/* Mini Header Trang Chi tiết */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ fontSize: '11.5px', fontWeight: '800', color: colors.primary, textTransform: 'uppercase' }}>
                  NÔNG TRỢ AI — BÁO CÁO CHI TIẾT GIAO DỊCH
                </div>
                <div style={{ fontSize: '8.5px', color: colors.textSub }}>
                  Mã: <strong style={{ color: colors.textMain }}>{metadata.reportCode}</strong> | Khu vực: {metadata.cultivationAreaName}
                </div>
              </div>
              <div style={{ height: '2px', backgroundColor: colors.primary, marginBottom: '10px', borderRadius: '2px' }}></div>

              {/* Render từng Section đã được tính toán dung lượng */}
              {page.sections?.map((sec, secIdx) => {
                if (sec.type === 'EXPENSES') {
                  return (
                    <div key={`sec-exp-${secIdx}`} style={{ marginBottom: '10px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <div style={sectionHeadingStyle}>
                        <span>{sec.title}</span>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${colors.borderLight}` }}>
                        <thead style={{ display: 'table-header-group' }}>
                          <tr style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                            <th style={{ ...tableHeaderStyle, width: '12%', textAlign: 'center' }}>Ngày</th>
                            <th style={{ ...tableHeaderStyle, width: '32%' }}>Khoản chi</th>
                            <th style={{ ...tableHeaderStyle, width: '18%' }}>Danh mục</th>
                            <th style={{ ...tableHeaderStyle, width: '20%' }}>Khu vực</th>
                            <th style={{ ...tableHeaderStyle, width: '18%', textAlign: 'right' }}>Số tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sec.items && sec.items.length > 0 ? (
                            sec.items.map((exp, idx) => (
                              <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                                <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.textSub }}>{exp.dateFormatted}</td>
                                <td style={{ ...tableCellStyle, fontWeight: '600' }}>{exp.title}</td>
                                <td style={{ ...tableCellStyle }}>{exp.category}</td>
                                <td style={{ ...tableCellStyle, color: colors.textMuted }}>{exp.areaName}</td>
                                <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '700', color: '#DC2626' }}>
                                  {exp.amountFormatted}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="5" style={{ ...tableCellStyle, textAlign: 'center', fontStyle: 'italic', color: colors.textSub }}>
                                Chưa có ghi nhận khoản chi nào trong kỳ
                              </td>
                            </tr>
                          )}

                          {/* Dòng tổng chỉ hiển thị khi đã kết thúc bảng chi phí */}
                          {sec.showTotal && (
                            <tr style={{ backgroundColor: '#FEE2E2', borderTop: '2px solid #F87171', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                              <td colSpan="4" style={{ ...tableCellStyle, fontWeight: '800', color: '#991B1B', textTransform: 'uppercase' }}>
                                TỔNG CỘNG CHI PHÍ
                              </td>
                              <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '900', color: '#DC2626', fontSize: '10px' }}>
                                {sec.totalAmount}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                if (sec.type === 'HARVESTS') {
                  return (
                    <div key={`sec-har-${secIdx}`} style={{ marginBottom: '10px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <div style={sectionHeadingStyle}>
                        <span>{sec.title}</span>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${colors.borderLight}` }}>
                        <thead style={{ display: 'table-header-group' }}>
                          <tr style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                            <th style={{ ...tableHeaderStyle, width: '12%', textAlign: 'center' }}>Ngày</th>
                            <th style={{ ...tableHeaderStyle, width: '30%' }}>Đợt thu hoạch</th>
                            <th style={{ ...tableHeaderStyle, width: '20%' }}>Khu vực</th>
                            <th style={{ ...tableHeaderStyle, width: '18%', textAlign: 'center' }}>Sản lượng</th>
                            <th style={{ ...tableHeaderStyle, width: '20%', textAlign: 'right' }}>Doanh thu</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sec.items && sec.items.length > 0 ? (
                            sec.items.map((har, idx) => (
                              <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : colors.bgZebra, breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                                <td style={{ ...tableCellStyle, textAlign: 'center', color: colors.textSub }}>{har.dateFormatted}</td>
                                <td style={{ ...tableCellStyle, fontWeight: '600' }}>{har.title}</td>
                                <td style={{ ...tableCellStyle, color: colors.textMuted }}>{har.areaName}</td>
                                <td style={{ ...tableCellStyle, textAlign: 'center', fontWeight: '700' }}>{har.quantityFormatted}</td>
                                <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '700', color: colors.revenue }}>
                                  {har.totalRevenueFormatted}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="5" style={{ ...tableCellStyle, textAlign: 'center', fontStyle: 'italic', color: colors.textSub }}>
                                Chưa có ghi nhận đợt thu hoạch nào trong kỳ
                              </td>
                            </tr>
                          )}

                          {/* Dòng tổng chỉ hiển thị khi đã kết thúc bảng thu hoạch */}
                          {sec.showTotal && (
                            <tr style={{ backgroundColor: '#DBEAFE', borderTop: '2px solid #60A5FA', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                              <td colSpan="4" style={{ ...tableCellStyle, fontWeight: '800', color: '#1E40AF', textTransform: 'uppercase' }}>
                                TỔNG CỘNG DOANH THU
                              </td>
                              <td style={{ ...tableCellStyle, textAlign: 'right', fontWeight: '900', color: colors.revenue, fontSize: '10px' }}>
                                {sec.totalRevenue}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                if (sec.type === 'SIGNATURE') {
                  return (
                    <div key={`sec-sig-${secIdx}`} style={{ marginTop: '12px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <div style={sectionHeadingStyle}>
                        <span>{sec.title}</span>
                      </div>
                      <div style={{ fontSize: '8.5px', color: colors.textMuted, lineHeight: '1.35', marginBottom: '8px' }}>
                        • Báo cáo hiệu quả canh tác được tổng hợp tự động từ nhật ký canh tác trên hệ thống Nông Trợ AI.<br />
                        • Số liệu dùng cho công tác theo dõi nội bộ, đánh giá hiệu quả mùa vụ và báo cáo quản lý hợp tác xã.
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: '10px', marginTop: '6px' }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: '800', color: colors.textMain, textTransform: 'uppercase' }}>Người kiểm tra / HTX</div>
                          <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: colors.textSub, margin: '2px 0 36px 0' }}>(Ký và ghi rõ họ tên)</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: '800', color: colors.textMain, textTransform: 'uppercase' }}>Người lập báo cáo</div>
                          <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: colors.textSub, margin: '2px 0 36px 0' }}>(Ký và ghi rõ họ tên)</div>
                          <div style={{ fontWeight: '800', color: colors.textMain }}>{sec.userName}</div>
                        </div>
                      </div>
                    </div>
                  );
                }

                return null;
              })}
            </div>

            {/* FOOTER TRANG CHI TIẾT */}
            <div
              style={{
                paddingTop: '6px',
                borderTop: `1px solid ${colors.borderLight}`,
                fontSize: '8.5px',
                color: colors.textSub,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span>Nông Trợ AI — https://www.nongtroai.id.vn</span>
              <span>Trang {page.pageNumber}/{page.totalPages}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ReportPrintTemplate;
