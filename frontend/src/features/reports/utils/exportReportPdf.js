import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Hàm loại bỏ dấu tiếng Việt để PDF xuất ra không bị lỗi font (do jsPDF mặc định không hỗ trợ UTF-8 đầy đủ)
function removeDiacritics(str) {
  if (!str) return '';
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

export const exportReportToPdf = (reportData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.width;
      const margin = 14;
      let currentY = 15;

      // -- A. HEADER --
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('NONG TRO AI'), margin, currentY);
      
      currentY += 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'italic');
      doc.text(removeDiacritics('He thong web ho tro quan ly canh tac cho ho nong dan da cay trong'), margin, currentY);
      
      currentY += 12;
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(34, 197, 94); // emerald-500
      const title = removeDiacritics(reportData.reportTitle || 'BAO CAO TONG QUAN CANH TAC');
      doc.text(title, pageWidth / 2, currentY, { align: 'center' });
      
      currentY += 8;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      
      const headerInfo = [
        `Ma bao cao: ${reportData.reportCode || 'NT-REPORT-00000000-0000'}`,
        `Ngay xuat: ${reportData.generatedAt || ''}`,
        `Nguoi xuat: ${removeDiacritics(reportData.generatedBy || 'N/A')}`,
        `Vai tro: ${removeDiacritics(reportData.role || 'Farmer')}`
      ];
      
      headerInfo.forEach((info) => {
        doc.text(info, pageWidth / 2, currentY, { align: 'center' });
        currentY += 5;
      });

      // -- B. DIEU KIEN BAO CAO --
      currentY += 5;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(removeDiacritics('1. DIEU KIEN BAO CAO'), margin, currentY);
      
      currentY += 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const filters = reportData.filters || {};
      doc.text(removeDiacritics(`- Khoang thoi gian: ${filters.period || ''}`), margin, currentY);
      currentY += 5;
      doc.text(removeDiacritics(`- Khu canh tac: ${filters.area || ''}`), margin, currentY);
      currentY += 5;
      doc.text(removeDiacritics(`- Loai cay: ${filters.crop || ''}`), margin, currentY);
      currentY += 5;
      doc.text(removeDiacritics(`- Nguon du lieu: Chi phi, Thu hoach, Nhat ky canh tac, Chan doan AI`), margin, currentY);

      // -- C. TOM TAT KY BAO CAO --
      currentY += 10;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('2. TOM TAT KY BAO CAO'), margin, currentY);
      
      currentY += 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const summaryText = removeDiacritics(reportData.summary || '');
      const splitSummary = doc.splitTextToSize(summaryText, pageWidth - margin * 2);
      doc.text(splitSummary, margin, currentY);
      currentY += (splitSummary.length * 5) + 5;

      // -- D. BANG CHI SO TONG QUAN --
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('3. BANG CHI SO TONG QUAN'), margin, currentY);
      
      currentY += 4;
      doc.autoTable({
        startY: currentY,
        head: [[removeDiacritics('Chi so'), removeDiacritics('Gia tri'), removeDiacritics('Ghi chu')]],
        body: (reportData.overview || []).map(row => [
          removeDiacritics(row.title),
          removeDiacritics(row.value),
          removeDiacritics(row.footer)
        ]),
        theme: 'grid',
        headStyles: { fillColor: [236, 253, 245], textColor: [15, 23, 42], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: margin, right: margin }
      });
      currentY = doc.lastAutoTable.finalY + 10;

      // -- E. BANG HIEU QUA TUNG KHU CANH TAC --
      if (currentY > 230) { doc.addPage(); currentY = 15; }
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('4. HIEU QUA TUNG KHU CANH TAC'), margin, currentY);
      
      currentY += 4;
      doc.autoTable({
        startY: currentY,
        head: [[
          'STT', 
          removeDiacritics('Khu canh tac'), 
          removeDiacritics('Loai cay'), 
          removeDiacritics('Dien tich'), 
          removeDiacritics('Chi phi'), 
          removeDiacritics('Thu hoach'), 
          removeDiacritics('Loi nhuan'), 
          removeDiacritics('Tinh trang'), 
          removeDiacritics('Ghi chu')
        ]],
        body: (reportData.areaPerformance || []).map((row, idx) => [
          idx + 1,
          removeDiacritics(row.name),
          removeDiacritics(row.crop),
          removeDiacritics(row.area),
          removeDiacritics(row.cost),
          removeDiacritics(row.harvest),
          removeDiacritics(row.profit),
          removeDiacritics(row.status),
          removeDiacritics(row.note || '')
        ]),
        theme: 'grid',
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] },
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          4: { halign: 'right' },
          5: { halign: 'right' },
          6: { halign: 'right' }
        },
        margin: { left: margin, right: margin }
      });
      currentY = doc.lastAutoTable.finalY + 10;

      // -- F. CO CAU CHI PHI --
      if (currentY > 230) { doc.addPage(); currentY = 15; }
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('5. CO CAU CHI PHI'), margin, currentY);
      
      currentY += 4;
      doc.autoTable({
        startY: currentY,
        head: [[removeDiacritics('Nhom chi phi'), removeDiacritics('Ty trong'), removeDiacritics('Ghi chu')]],
        body: (reportData.costStructure || []).map(row => [
          removeDiacritics(row.name),
          `${row.value}%`,
          removeDiacritics(row.note || '')
        ]),
        theme: 'grid',
        headStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42] },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: margin, right: margin }
      });
      currentY = doc.lastAutoTable.finalY + 10;

      // -- G. NHAN DINH QUAN LY --
      if (currentY > 230) { doc.addPage(); currentY = 15; }
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(removeDiacritics('6. NHAN DINH QUAN LY'), margin, currentY);
      
      currentY += 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      (reportData.insights || []).forEach((insight, idx) => {
        const text = removeDiacritics(`${idx + 1}. ${insight.text}`);
        const splitText = doc.splitTextToSize(text, pageWidth - margin * 2);
        doc.text(splitText, margin, currentY);
        currentY += (splitText.length * 5) + 2;
      });

      // -- H. GHI CHU --
      currentY += 8;
      if (currentY > 260) { doc.addPage(); currentY = 15; }
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 100, 100);
      (reportData.notes || []).forEach((note) => {
        const text = removeDiacritics(`* ${note}`);
        const splitNote = doc.splitTextToSize(text, pageWidth - margin * 2);
        doc.text(splitNote, margin, currentY);
        currentY += (splitNote.length * 4) + 1;
      });

      // -- I. FOOTER (Trang so) --
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150, 150, 150);
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.text(removeDiacritics('Nong Tro AI - Bao cao duoc tao tu dong boi he thong'), margin, 285);
        doc.text(`Page ${i} / ${pageCount}`, pageWidth - margin - 15, 285);
      }

      // -- XUAT FILE --
      const fileName = `bao-cao-canh-tac-nong-tro-ai-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      resolve(true);
    } catch (error) {
      console.error('Loi khi xuat PDF:', error);
      reject(error);
    }
  });
};
