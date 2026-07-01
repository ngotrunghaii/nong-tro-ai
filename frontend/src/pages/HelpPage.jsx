import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  BookOpen, 
  Map, 
  Wallet, 
  Leaf, 
  CloudSun, 
  Camera, 
  FileText,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  PlayCircle,
  LayoutDashboard
} from 'lucide-react';

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    if (openFaq === index) {
      setOpenFaq(null);
    } else {
      setOpenFaq(index);
    }
  };

  const faqs = [
    {
      question: "Vì sao nên nhập tọa độ khu canh tác?",
      answer: "Tọa độ giúp hệ thống lấy dữ liệu thời tiết chính xác cho khu vực của bạn, từ đó đưa ra các cảnh báo và gợi ý canh tác phù hợp hơn."
    },
    {
      question: "Vì sao báo cáo chưa có số liệu?",
      answer: "Báo cáo được tổng hợp từ dữ liệu Chi phí và Thu hoạch. Bạn cần ghi nhận các khoản chi và thu hoạch ở trang 'Chi phí & Thu hoạch' để hệ thống có số liệu tính toán."
    },
    {
      question: "Có cần nhập chi phí đầy đủ không?",
      answer: "Nên nhập đầy đủ để hệ thống tính toán chính xác lợi nhuận cuối vụ. Tuy nhiên, bạn có thể nhập các khoản chi phí chính trước và bổ sung sau."
    },
    {
      question: "Chẩn đoán AI có chính xác 100% không?",
      answer: "Không. Kết quả chẩn đoán AI chỉ mang tính tham khảo dựa trên hình ảnh cung cấp. Luôn cần kết hợp với kinh nghiệm thực tế và ý kiến chuyên gia khi cần."
    },
    {
      question: "Dữ liệu thời tiết lấy theo khu nào?",
      answer: "Dữ liệu thời tiết được lấy theo tọa độ (vĩ độ, kinh độ) của khu canh tác bạn đã chọn. Nếu khu canh tác chưa có tọa độ, hệ thống sẽ lấy thời tiết mặc định."
    }
  ];

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in duration-500">
      
      {/* Phần 1: Header */}
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center space-x-3 mb-4">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-sm font-medium bg-emerald-100 text-emerald-800">
            <BookOpen size={16} className="mr-1.5" />
            HƯỚNG DẪN
          </span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3">Hướng dẫn sử dụng Nông Trợ AI</h1>
        <p className="text-slate-600 text-lg">
          Tìm hiểu cách quản lý khu canh tác, ghi nhận chi phí, thu hoạch, nhật ký, thời tiết, chẩn đoán AI và báo cáo.
        </p>
      </div>

      {/* Phần 2: Quick start */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center">
          <PlayCircle size={22} className="text-emerald-600 mr-2" />
          Bắt đầu nhanh (4 bước)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/cultivation-areas/create" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mb-4 group-hover:scale-110 transition-transform">
              <Map size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">1. Tạo khu canh tác</h3>
            <p className="text-sm text-slate-500 mb-3">Đăng ký khu đất, loại cây và diện tích.</p>
            <span className="text-emerald-600 text-sm font-medium">Bắt đầu ngay →</span>
          </Link>
          
          <Link to="/farming-logs" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform">
              <Leaf size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">2. Ghi nhật ký chăm sóc</h3>
            <p className="text-sm text-slate-500 mb-3">Ghi chép tưới nước, bón phân, làm cỏ.</p>
            <span className="text-emerald-600 text-sm font-medium">Mở nhật ký →</span>
          </Link>

          <Link to="/costs-harvests" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mb-4 group-hover:scale-110 transition-transform">
              <Wallet size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">3. Nhập chi phí & Thu hoạch</h3>
            <p className="text-sm text-slate-500 mb-3">Quản lý dòng tiền vào và ra.</p>
            <span className="text-emerald-600 text-sm font-medium">Quản lý chi phí →</span>
          </Link>

          <Link to="/reports" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-purple-50 rounded-full flex items-center justify-center text-purple-600 mb-4 group-hover:scale-110 transition-transform">
              <FileText size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">4. Xem báo cáo</h3>
            <p className="text-sm text-slate-500 mb-3">Xem tổng quan hiệu quả mùa vụ.</p>
            <span className="text-emerald-600 text-sm font-medium">Xem báo cáo →</span>
          </Link>
        </div>
      </div>

      {/* Phần 3: Hướng dẫn theo module */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4">Hướng dẫn chi tiết</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <LayoutDashboard size={18} className="text-slate-400 mr-2" /> Tổng quan
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Xem nhanh các số liệu quan trọng, cảnh báo thời tiết/sâu bệnh và các hoạt động gần đây nhất trên toàn hệ thống.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <Map size={18} className="text-slate-400 mr-2" /> Khu canh tác
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Quản lý danh sách các khu vực trồng trọt. Bạn cần điền tên khu, loại cây, diện tích, vị trí và đặc biệt là <strong>tọa độ (vĩ độ, kinh độ)</strong> để nhận dự báo thời tiết chính xác.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <Wallet size={18} className="text-slate-400 mr-2" /> Chi phí & Thu hoạch
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ghi nhận các khoản chi phí sản xuất (giống, phân bón, thuốc, nhân công) và sản lượng thu hoạch. Dữ liệu này dùng để tính toán báo cáo lợi nhuận cuối vụ.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <BookOpen size={18} className="text-slate-400 mr-2" /> Nhật ký canh tác
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ghi chép lại các hoạt động chăm sóc cây trồng hàng ngày như: tưới nước, bón phân, làm cỏ, phun thuốc, kiểm tra sâu bệnh.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <CloudSun size={18} className="text-slate-400 mr-2" /> Thời tiết
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Xem tình hình thời tiết hiện tại và dự báo 5 ngày theo từng khu canh tác. Hệ thống sẽ tự động đưa ra các <strong>gợi ý và cảnh báo canh tác</strong> phù hợp với thời tiết.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-900 flex items-center mb-2">
              <FileText size={18} className="text-slate-400 mr-2" /> Báo cáo
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tổng hợp chi phí, doanh thu, lợi nhuận của toàn bộ hoặc từng khu canh tác. Bạn có thể xuất báo cáo ra file PDF để lưu trữ hoặc in ấn.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Phần 4: Hướng dẫn chụp ảnh chẩn đoán AI */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
            <Camera size={20} className="text-slate-700 mr-2" />
            Mẹo chụp ảnh chẩn đoán AI
          </h2>
          <div className="space-y-3">
            {[
              "Chụp toàn cảnh cây bị bệnh.",
              "Chụp cận cảnh (zoom gần) vùng lá/thân/quả có dấu hiệu bệnh.",
              "Chụp mặt dưới lá nếu có thể (nhiều nấm bệnh nằm ở đây).",
              "Đảm bảo ảnh đủ sáng, không rung tay, không quá mờ.",
              "Nên nhập thêm mô tả triệu chứng bằng chữ để AI phân tích tốt hơn."
            ].map((tip, idx) => (
              <div key={idx} className="flex items-start">
                <CheckCircle2 size={18} className="text-emerald-500 mr-2 mt-0.5 shrink-0" />
                <span className="text-sm text-slate-700">{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Phần 5: Lưu ý quan trọng */}
        <div className="bg-amber-50 p-6 rounded-2xl shadow-sm border border-amber-200">
          <h2 className="text-lg font-bold text-amber-900 mb-4 flex items-center">
            <AlertTriangle size={20} className="text-amber-600 mr-2" />
            Lưu ý quan trọng
          </h2>
          <ul className="list-disc list-inside space-y-2 text-sm text-amber-800/90 leading-relaxed">
            <li>Kết quả chẩn đoán AI chỉ mang tính tham khảo ban đầu.</li>
            <li>Hệ thống <strong>không thay thế</strong> cho sự tư vấn của chuyên gia nông nghiệp hoặc kỹ sư nông nghiệp địa phương.</li>
            <li>Người dùng nên theo dõi tình trạng cây trong vài ngày. Nếu bệnh lan nhanh, cần liên hệ kỹ thuật viên hỗ trợ kịp thời.</li>
          </ul>
        </div>
      </div>

      {/* Phần 6: Câu hỏi thường gặp */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 pb-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center">
          <HelpCircle size={22} className="text-emerald-600 mr-2" />
          Câu hỏi thường gặp
        </h2>
        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`border rounded-xl overflow-hidden transition-colors ${openFaq === index ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <button
                className="w-full px-5 py-4 text-left flex justify-between items-center focus:outline-none"
                onClick={() => toggleFaq(index)}
              >
                <span className="font-medium text-slate-900">{faq.question}</span>
                {openFaq === index ? (
                  <ChevronUp size={18} className="text-slate-400" />
                ) : (
                  <ChevronDown size={18} className="text-slate-400" />
                )}
              </button>
              {openFaq === index && (
                <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
