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
    <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-10 animate-in fade-in duration-500 pb-16">
      
      {/* Phần 1: Header */}
      <div className="bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-8 md:p-10 rounded-3xl shadow-sm border border-emerald-100 relative overflow-hidden mt-2">
        <div className="absolute -top-6 -right-6 p-8 opacity-10 pointer-events-none hidden md:block rotate-12">
          <BookOpen size={180} className="text-emerald-600" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-5">
            <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-emerald-100 text-emerald-800 shadow-sm border border-emerald-200">
              <BookOpen size={16} className="mr-2" />
              HƯỚNG DẪN
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">Hướng dẫn sử dụng Nông Trợ AI</h1>
          <p className="text-slate-600 text-lg md:text-xl max-w-2xl leading-relaxed font-medium">
            Khám phá quy trình quản lý thông minh từ tạo khu canh tác, ghi chép nhật ký, theo dõi thời tiết đến chẩn đoán bằng trí tuệ nhân tạo.
          </p>
        </div>
      </div>

      {/* Phần 2: Quick start */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-5 flex items-center">
          <PlayCircle size={26} className="text-emerald-600 mr-2" />
          Bắt đầu nhanh
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          <Link to="/cultivation-areas/create" className="bg-white p-6 flex flex-col h-full rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-400 hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-5 group-hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100/50">
              <Map size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">1. Tạo khu canh tác</h3>
            <p className="text-slate-600 text-sm mb-6 flex-1 leading-relaxed">Đăng ký khu đất, loại cây và diện tích để bắt đầu quản lý.</p>
            <div className="mt-auto flex items-center text-emerald-600 text-sm font-semibold group-hover:text-emerald-700">
              Bắt đầu ngay <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>
          
          <Link to="/farming-logs" className="bg-white p-6 flex flex-col h-full rounded-2xl shadow-sm border border-slate-200 hover:border-blue-400 hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-5 group-hover:bg-blue-100 transition-colors shadow-sm border border-blue-100/50">
              <Leaf size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">2. Ghi nhật ký chăm sóc</h3>
            <p className="text-slate-600 text-sm mb-6 flex-1 leading-relaxed">Ghi chép các hoạt động tưới nước, bón phân, làm cỏ hàng ngày.</p>
            <div className="mt-auto flex items-center text-blue-600 text-sm font-semibold group-hover:text-blue-700">
              Mở nhật ký <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>

          <Link to="/costs-harvests" className="bg-white p-6 flex flex-col h-full rounded-2xl shadow-sm border border-slate-200 hover:border-amber-400 hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 mb-5 group-hover:bg-amber-100 transition-colors shadow-sm border border-amber-100/50">
              <Wallet size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">3. Nhập chi phí & Thu hoạch</h3>
            <p className="text-slate-600 text-sm mb-6 flex-1 leading-relaxed">Quản lý dòng tiền vào và ra chi tiết theo từng khu vực.</p>
            <div className="mt-auto flex items-center text-amber-600 text-sm font-semibold group-hover:text-amber-700">
              Quản lý tài chính <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>

          <Link to="/reports" className="bg-white p-6 flex flex-col h-full rounded-2xl shadow-sm border border-slate-200 hover:border-purple-400 hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 mb-5 group-hover:bg-purple-100 transition-colors shadow-sm border border-purple-100/50">
              <FileText size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">4. Xem báo cáo</h3>
            <p className="text-slate-600 text-sm mb-6 flex-1 leading-relaxed">Đánh giá tổng quan hiệu quả mùa vụ, doanh thu và lợi nhuận.</p>
            <div className="mt-auto flex items-center text-purple-600 text-sm font-semibold group-hover:text-purple-700">
              Xem báo cáo <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>
        </div>
      </div>

      {/* Phần 3: Hướng dẫn theo module */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-5 flex items-center">
          <BookOpen size={24} className="text-emerald-600 mr-2" />
          Hướng dẫn chi tiết theo Module
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <LayoutDashboard size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Tổng quan</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Xem nhanh các số liệu quan trọng, cảnh báo thời tiết/sâu bệnh và các hoạt động gần đây nhất trên toàn hệ thống.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <Map size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Khu canh tác</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Quản lý danh sách các khu vực trồng trọt. Bạn cần điền tên khu, loại cây, diện tích, vị trí và đặc biệt là <strong>tọa độ (vĩ độ, kinh độ)</strong> để nhận dự báo thời tiết chính xác.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <Wallet size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Chi phí & Thu hoạch</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Ghi nhận các khoản chi phí sản xuất (giống, phân bón, thuốc, nhân công) và sản lượng thu hoạch. Dữ liệu này dùng để tính toán báo cáo lợi nhuận cuối vụ.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <BookOpen size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Nhật ký canh tác</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Ghi chép lại các hoạt động chăm sóc cây trồng hàng ngày như: tưới nước, bón phân, làm cỏ, phun thuốc, kiểm tra sâu bệnh.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <CloudSun size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Thời tiết</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Xem tình hình thời tiết hiện tại và dự báo 5 ngày theo từng khu canh tác. Hệ thống sẽ tự động đưa ra các <strong>gợi ý và cảnh báo canh tác</strong> phù hợp với thời tiết.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 flex items-start gap-5 rounded-2xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 border border-slate-100">
              <FileText size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Báo cáo</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                Tổng hợp chi phí, doanh thu, lợi nhuận của toàn bộ hoặc từng khu canh tác. Bạn có thể xuất báo cáo ra file PDF để lưu trữ hoặc in ấn.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Phần 4: Hướng dẫn chụp ảnh chẩn đoán AI */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 h-full">
          <h2 className="text-xl font-bold text-slate-900 mb-5 flex items-center">
            <Camera size={24} className="text-slate-700 mr-2" />
            Mẹo chụp ảnh chẩn đoán AI
          </h2>
          <div className="space-y-4">
            {[
              "Chụp toàn cảnh cây bị bệnh để AI thấy tổng thể.",
              "Chụp cận cảnh (zoom gần) vùng lá/thân/quả có dấu hiệu bệnh.",
              "Chụp mặt dưới lá nếu có thể (nhiều nấm bệnh nằm ở đây).",
              "Đảm bảo ảnh đủ sáng, không rung tay, không quá mờ.",
              "Nên nhập thêm mô tả triệu chứng bằng chữ để AI phân tích tốt hơn."
            ].map((tip, idx) => (
              <div key={idx} className="flex items-start">
                <div className="bg-emerald-100 rounded-full p-1 mr-3 mt-0.5 shrink-0">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                </div>
                <span className="text-slate-700 leading-relaxed">{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Phần 5: Lưu ý quan trọng */}
        <div className="bg-amber-50 p-8 rounded-3xl shadow-sm border border-amber-200 h-full">
          <h2 className="text-xl font-bold text-amber-900 mb-5 flex items-center">
            <AlertTriangle size={24} className="text-amber-600 mr-2" />
            Lưu ý quan trọng
          </h2>
          <div className="space-y-4 text-amber-900/90 leading-relaxed font-medium">
            <p>
              Hệ thống tích hợp trí tuệ nhân tạo (AI Vision) để hỗ trợ nhận diện và đưa ra gợi ý xử lý sâu bệnh nhanh chóng. Tuy nhiên, xin lưu ý:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-1">
              <li><strong>Kết quả chẩn đoán AI chỉ mang tính tham khảo ban đầu.</strong></li>
              <li>Hệ thống <strong>không thay thế</strong> cho sự tư vấn của chuyên gia nông nghiệp hoặc kỹ sư nông nghiệp địa phương.</li>
              <li>Người dùng nên theo dõi tình trạng cây trong vài ngày. Nếu bệnh lan nhanh, cần liên hệ kỹ thuật viên hỗ trợ kịp thời.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Phần 6: Câu hỏi thường gặp */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
          <HelpCircle size={26} className="text-emerald-600 mr-2" />
          Câu hỏi thường gặp
        </h2>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`border rounded-2xl overflow-hidden transition-all duration-300 ${openFaq === index ? 'border-emerald-200 bg-emerald-50/50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <button
                className="w-full px-6 py-5 text-left flex justify-between items-center focus:outline-none"
                onClick={() => toggleFaq(index)}
              >
                <span className="font-semibold text-slate-900 text-lg">{faq.question}</span>
                <div className={`p-1.5 rounded-full transition-colors ${openFaq === index ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {openFaq === index ? (
                    <ChevronUp size={20} />
                  ) : (
                    <ChevronDown size={20} />
                  )}
                </div>
              </button>
              {openFaq === index && (
                <div className="px-6 pb-6 text-slate-600 leading-relaxed text-base border-t border-emerald-100/50 pt-4">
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
