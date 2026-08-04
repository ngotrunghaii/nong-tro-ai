import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { createRoot } from 'react-dom/client';
import React from 'react';
import ReportPrintTemplate from '../components/ReportPrintTemplate';

/**
 * exportReportToPdf
 * Xuất file PDF chất lượng cao, phân trang 1:1 theo chuẩn A4 quốc tế.
 * Đảm bảo:
 * - Mỗi trang A4 (.pdf-page-container) được render và chụp độc lập.
 * - Không ngắt đôi dòng chữ, không ngắt giữa hàng bảng (break-inside: avoid).
 * - Không sinh ra trang trắng hoặc trang trống.
 * - Header bảng lặp lại tự động ở mỗi trang chi tiết.
 * - Khối chữ ký luôn gắn liền với phần kết luận của báo cáo.
 */
export const exportReportToPdf = (reportData) => {
  return new Promise((resolve, reject) => {
    try {
      // 1. Tạo container ngoài màn hình thật sự
      const container = document.createElement('div');
      container.id = 'export-pdf-render-container';
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '794px'; // Chuẩn khổ A4 tại 96 DPI
      container.style.backgroundColor = '#ffffff';
      container.style.opacity = '1';
      container.style.pointerEvents = 'none';
      container.style.zIndex = '99999';
      document.body.appendChild(container);

      // 2. Render template React vào DOM
      const root = createRoot(container);
      root.render(React.createElement(ReportPrintTemplate, { reportData }));

      // 3. Đợi React hoàn tất render DOM và load xong Web Font (600ms)
      setTimeout(async () => {
        try {
          if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }

          // Lấy tất cả các trang A4 riêng biệt
          const pageElements = container.querySelectorAll('.pdf-page-container');

          if (!pageElements || pageElements.length === 0) {
            throw new Error('Không tìm thấy container trang in PDF');
          }

          const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
          });

          // Lặp qua từng trang để chụp canvas và đưa vào trang PDF tương ứng
          for (let i = 0; i < pageElements.length; i++) {
            const pageEl = pageElements[i];

            const canvas = await html2canvas(pageEl, {
              scale: 2, // Độ phân giải 2x cho chữ sắc nét chuẩn in ấn
              useCORS: true,
              logging: false,
              backgroundColor: '#ffffff',
              scrollX: 0,
              scrollY: 0,
              windowWidth: 794
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.98);

            if (i > 0) {
              pdf.addPage('a4', 'portrait');
            }

            // Trang A4 chuẩn: 210mm x 297mm
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
          }

          // Tên file theo ngày
          const dateString = new Date().toISOString().split('T')[0];
          const fileName = `bao-cao-canh-tac-nong-tro-ai-${dateString}.pdf`;
          pdf.save(fileName);

          // Dọn dẹp DOM
          root.unmount();
          if (container.parentNode) {
            container.parentNode.removeChild(container);
          }
          resolve(true);
        } catch (err) {
          console.error('Lỗi khi chụp canvas PDF:', err);
          root.unmount();
          if (container.parentNode) {
            container.parentNode.removeChild(container);
          }
          reject(err);
        }
      }, 700);
    } catch (error) {
      console.error('Lỗi khi khởi tạo xuất PDF:', error);
      reject(error);
    }
  });
};
