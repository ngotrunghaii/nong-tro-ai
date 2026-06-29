import React from 'react';

const ReportPrintTemplate = ({ reportData }) => {
  if (!reportData) return null;

  const today = new Date();
  const dateStr = today.toLocaleDateString('vi-VN');
  const timeStr = today.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const reportId = `REP-${today.getFullYear()}${(today.getMonth() + 1).toString().padStart(2, '0')}${today.getDate().toString().padStart(2, '0')}-${Math.floor(Math.random() * 1000)}`;

  let userName = "Nguyen Van A";
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user.name) userName = user.name;
    }
  } catch (e) {
    // Ignore error
  }

  const {
    summary,
    overview = [],
    areaPerformance = [],
    costStructure = [],
    insights = [],
    filters = {}
  } = reportData;

  const hasCost = costStructure.length > 0;
  
  // Custom logic to parse harvest format from "1230 (đợt: 2)" to "1.230 kg / 2 đợt"
  const formatHarvest = (harvestStr) => {
    if (!harvestStr || harvestStr === '-' || harvestStr === '0') return '0 kg';
    return harvestStr.replace(/\(đợt:\s*(\d+)\)/, '/ $1 đợt');
  };

  const parseNumber = (valStr) => {
    if (!valStr || valStr === '-' || valStr === '0') return '0đ';
    return valStr;
  };

  return (
    <div className="max-w-[210mm] mx-auto bg-white p-6" style={{ fontFamily: 'Times New Roman, Times, serif', color: '#1f2937', fontSize: '13px', lineHeight: '1.4' }}>
      {/* HEADER */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-sm font-bold uppercase mb-1">NÔNG TRỢ AI</h1>
          <p className="text-xs max-w-[300px]">
            Hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng
          </p>
        </div>
        <div className="text-right text-xs space-y-1">
          <p><span className="font-bold">Mã báo cáo:</span> {reportId}</p>
          <p><span className="font-bold">Ngày xuất:</span> {dateStr} {timeStr}</p>
          <p><span className="font-bold">Người xuất:</span> {userName}</p>
          <p><span className="font-bold">Vai trò:</span> Chủ hộ / Quản lý</p>
        </div>
      </div>
      
      <div className="border-b border-gray-400 mb-6"></div>

      {/* TITLE */}
      <div className="text-center mb-6">
        <h2 className="text-lg font-bold uppercase mb-2">BÁO CÁO TỔNG HỢP TÌNH HÌNH CANH TÁC</h2>
        <div className="text-xs flex justify-center gap-6">
          <p><span className="font-bold">Kỳ báo cáo:</span> {filters.period || 'Tùy chọn'}</p>
          <p><span className="font-bold">Phạm vi dữ liệu:</span> Chi phí, thu hoạch, nhật ký canh tác và chẩn đoán cây trồng</p>
        </div>
      </div>

      {/* I. THÔNG TIN TỔNG HỢP */}
      <div className="mb-5 page-break-avoid">
        <h3 className="font-bold text-sm mb-2 uppercase">I. THÔNG TIN TỔNG HỢP</h3>
        <table className="w-full text-xs border-collapse border border-gray-800">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-1/3">Chỉ tiêu</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-1/3">Giá trị</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-1/3">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {overview.length > 0 ? (
              overview.map((stat, idx) => (
                <tr key={idx}>
                  <td className="border border-gray-800 px-2 py-1.5">{stat.title}</td>
                  <td className="border border-gray-800 px-2 py-1.5 text-right font-bold pr-4">{parseNumber(stat.value)}</td>
                  <td className="border border-gray-800 px-2 py-1.5 italic text-gray-700">{stat.footer || ''}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="border border-gray-800 px-2 py-4 text-center italic">
                  Chưa có số liệu tổng quan trong kỳ báo cáo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {!hasCost && (
          <p className="text-xs italic mt-2 text-gray-800 font-bold">
            * Cảnh báo: Lợi nhuận tạm tính có thể chưa chính xác do chưa có dữ liệu chi phí.
          </p>
        )}
      </div>

      {/* II. TÓM TẮT KỲ BÁO CÁO */}
      <div className="mb-5 page-break-avoid">
        <h3 className="font-bold text-sm mb-2 uppercase">II. TÓM TẮT KỲ BÁO CÁO</h3>
        <div className="border-t border-b border-gray-400 py-2 text-xs leading-relaxed text-justify">
          {summary ? (
            <p>{summary}</p>
          ) : (
            <p>Trong kỳ báo cáo, hệ thống ghi nhận các hoạt động canh tác cơ bản dựa trên dữ liệu đã được cung cấp. Vui lòng cập nhật đầy đủ thông tin chi phí và thu hoạch để các chỉ số phân tích đạt độ chính xác cao nhất.</p>
          )}
          {!hasCost && (
            <p className="mt-1">Dữ liệu chi phí chưa được ghi nhận đầy đủ nên lợi nhuận chỉ mang tính tạm tính.</p>
          )}
        </div>
      </div>

      {/* III. HIỆU QUẢ THEO KHU CANH TÁC */}
      <div className="mb-5">
        <h3 className="font-bold text-sm mb-2 uppercase">III. HIỆU QUẢ THEO KHU CANH TÁC</h3>
        <table className="w-full text-xs border-collapse border border-gray-800">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Khu canh tác</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Loại cây</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Chi phí</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Thu hoạch</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Lợi nhuận</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Tình trạng</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-1/5">Ghi chú đánh giá</th>
            </tr>
          </thead>
          <tbody>
            {areaPerformance.length > 0 ? (
              areaPerformance.map((item, idx) => {
                let statusText = item.status;
                if (statusText === 'Tốt') statusText = 'Hiệu quả tốt';
                else if (statusText === 'Cảnh báo') statusText = 'Cần theo dõi';
                else if (statusText === 'Bình thường') statusText = 'Ổn định';
                
                return (
                  <tr key={idx} className="page-break-avoid">
                    <td className="border border-gray-800 px-2 py-1.5 align-top">
                      <div className="font-bold">{item.name}</div>
                      <div className="text-[10px] mt-0.5">DT: {item.area}</div>
                    </td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top">{item.crop}</td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top text-right pr-2">{parseNumber(item.cost)}</td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top text-right pr-2">{formatHarvest(item.harvest)}</td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top text-right pr-2 font-bold">{parseNumber(item.profit)}</td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top text-center">{statusText}</td>
                    <td className="border border-gray-800 px-2 py-1.5 align-top italic">{item.note || ''}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className="border border-gray-800 px-2 py-4 text-center italic">
                  Chưa có dữ liệu khu canh tác trong kỳ báo cáo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* IV. CƠ CẤU CHI PHÍ */}
      <div className="mb-5 page-break-avoid">
        <h3 className="font-bold text-sm mb-2 uppercase">IV. CƠ CẤU CHI PHÍ</h3>
        {costStructure.length > 0 ? (
          <table className="w-full text-xs border-collapse border border-gray-800">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Nhóm chi phí</th>
                <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Giá trị ước tính</th>
                <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Tỷ trọng</th>
                <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-1/3">Nhận xét</th>
              </tr>
            </thead>
            <tbody>
              {costStructure.map((item, idx) => (
                <tr key={idx}>
                  <td className="border border-gray-800 px-2 py-1.5 font-bold">{item.name}</td>
                  <td className="border border-gray-800 px-2 py-1.5 text-right pr-4">Theo tỷ trọng</td>
                  <td className="border border-gray-800 px-2 py-1.5 text-center">{item.value}%</td>
                  <td className="border border-gray-800 px-2 py-1.5 italic">Khoản chi chiếm {item.value}% tổng chi phí</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="border border-gray-800 p-3 text-xs italic text-justify text-gray-700">
            Chưa có dữ liệu chi phí trong kỳ báo cáo. Người dùng cần cập nhật các khoản chi để hệ thống đánh giá hiệu quả chính xác hơn.
          </div>
        )}
      </div>

      {/* V. NHẬN ĐỊNH VÀ ĐỀ XUẤT */}
      <div className="mb-5 page-break-avoid">
        <h3 className="font-bold text-sm mb-2 uppercase">V. NHẬN ĐỊNH VÀ ĐỀ XUẤT</h3>
        <table className="w-full text-xs border-collapse border border-gray-800 mb-3">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-10">STT</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold">Nội dung nhận định</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center font-bold w-24">Mức ưu tiên</th>
            </tr>
          </thead>
          <tbody>
            {insights.length > 0 ? (
              insights.map((insight, idx) => {
                let priorityText = insight.priority;
                if (priorityText === 'Tốt') priorityText = 'Thông tin';
                else if (priorityText === 'Cần chú ý') priorityText = 'Lưu ý';
                else if (priorityText === 'Cảnh báo') priorityText = 'Khẩn cấp';
                
                return (
                  <tr key={idx}>
                    <td className="border border-gray-800 px-2 py-1.5 text-center">{idx + 1}</td>
                    <td className="border border-gray-800 px-2 py-1.5 leading-relaxed">{insight.text}</td>
                    <td className="border border-gray-800 px-2 py-1.5 text-center font-bold">{priorityText}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="3" className="border border-gray-800 px-2 py-4 text-center italic">
                  Chưa có nhận định tự động nào trong kỳ này.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        
        {insights.length <= 2 && (
          <div className="mt-2">
            <p className="font-bold text-xs underline mb-1">Đề xuất cập nhật dữ liệu:</p>
            <ul className="list-disc pl-5 text-xs space-y-1">
              <li>Bổ sung chi phí giống cây, phân bón, nhân công.</li>
              <li>Cập nhật giá bán sau mỗi đợt thu hoạch.</li>
              <li>Ghi nhật ký canh tác định kỳ để đối chiếu hiệu quả.</li>
              <li>Kiểm tra lại các khu có lợi nhuận thấp hoặc chưa có thu hoạch.</li>
            </ul>
          </div>
        )}
      </div>

      {/* VI. GHI CHÚ */}
      <div className="mb-2 page-break-avoid">
        <h3 className="font-bold text-sm mb-2 uppercase">VI. GHI CHÚ</h3>
        <ul className="list-disc pl-5 text-xs space-y-1 mb-6">
          <li>Dữ liệu được tổng hợp từ thông tin người dùng đã nhập vào hệ thống.</li>
          <li>Doanh thu và lợi nhuận là số liệu tạm tính phục vụ quản lý canh tác.</li>
          <li>Kết quả chẩn đoán AI chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.</li>
        </ul>
        
        <div className="flex justify-between text-xs mt-6 px-12">
          <div className="text-center">
            <p className="font-bold mb-1">Người kiểm tra</p>
            <p className="italic mb-16">(Ký và ghi rõ họ tên)</p>
          </div>
          <div className="text-center">
            <p className="font-bold mb-1">Người lập báo cáo</p>
            <p className="italic mb-16">(Ký và ghi rõ họ tên)</p>
            <p className="font-bold">{userName}</p>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="mt-8 pt-2 border-t border-gray-400 text-[10px] text-gray-500 text-center page-break-avoid">
        Nông Trợ AI - Báo cáo được tạo tự động từ dữ liệu người dùng nhập vào hệ thống
      </div>
    </div>
  );
};

export default ReportPrintTemplate;
