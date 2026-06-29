import React from 'react';
import { createRoot } from 'react-dom/client';
import ReportPrintTemplate from '../components/ReportPrintTemplate';

export const printReport = (reportData) => {
  return new Promise((resolve, reject) => {
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        throw new Error('Vui lòng cho phép popup để in báo cáo.');
      }

      // Lấy tất cả CSS từ trang hiện tại để áp dụng Tailwind vào bản in
      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map(node => node.outerHTML)
        .join('\n');

      printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="vi">
          <head>
            <meta charset="utf-8">
            <title>Báo cáo canh tác - Nông Trợ AI</title>
            ${styles}
            <style>
              @page {
                size: A4;
                margin: 14mm 16mm;
              }
              @media print {
                body {
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                  background-color: white !important;
                }
                .page-break-avoid {
                  break-inside: avoid;
                  page-break-inside: avoid;
                }
                /* Optional: Ẩn bớt URL và tiêu đề mặc định của trình duyệt in */
              }
              body {
                font-family: 'Inter', 'Roboto', Arial, sans-serif;
                background-color: white;
                color: #334155;
                margin: 0;
                padding: 0;
              }
            </style>
          </head>
          <body>
            <div id="print-root"></div>
          </body>
        </html>
      `);
      printWindow.document.close();

      const rootElement = printWindow.document.getElementById('print-root');
      const root = createRoot(rootElement);

      root.render(<ReportPrintTemplate reportData={reportData} />);

      // Chờ React render xong thì gọi print
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        resolve();
      }, 800);
    } catch (error) {
      reject(error);
    }
  });
};
