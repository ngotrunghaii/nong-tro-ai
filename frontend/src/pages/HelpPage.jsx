import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  BookOpen, 
  Map, 
  FileText,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  HelpCircle,
  PlayCircle,
  LayoutDashboard,
  Search,
  MessageSquare,
  Send,
  Loader2,
  Clock
} from 'lucide-react';
import { feedbackService } from '../services/feedbackService';
import { foldText } from '../utils/searchText';
import toast from 'react-hot-toast';
import InstallAppButton from '../components/pwa/InstallAppButton';

export default function HelpPage() {
  const { hash, key: visit } = useLocation();
  const linkedId = /^#feedback-([a-f0-9]{24})$/.exec(hash)?.[1]; // from a notification
  useEffect(() => {
    if (hash === '#feedback') {
      document.getElementById('feedback')?.scrollIntoView({ block: 'start' });
      document.getElementById('feedback-title')?.focus({ preventScroll: true });
    }
  }, [hash]);
  const [openFaq, setOpenFaq] = useState(null);
  const [openSection, setOpenSection] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Feedback state is scoped to the mounted view and authenticated session.
  const scope = useLedgerRequestScope('help-feedback');
  const [feedbackCategory, setFeedbackCategory] = useState('');
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [deliveryUnknown, setDeliveryUnknown] = useState(false);
  const [feedbackSession, setFeedbackSession] = useState(scope.key);
  if (feedbackSession !== scope.key) {
    setFeedbackSession(scope.key);
    setFeedbackCategory(''); setFeedbackSubject(''); setFeedbackMessage('');
    setSubmittingFeedback(false); setFeedbacks([]); setLoadingFeedbacks(true);
    setHistoryError(''); setDeliveryUnknown(false);
  }

  const fetchMyFeedbacks = useCallback(() => {
    const request = scope.begin('history');
    return feedbackService.getMyFeedback().then(res => {
      if (!scope.current(request)) return;
      if (!res.success || !Array.isArray(res.data)) throw new Error('Invalid feedback response');
      setFeedbacks(res.data); setHistoryError('');
    }).catch(() => {
      if (scope.current(request)) setHistoryError('Không tải được lịch sử phản hồi. Vui lòng thử lại.');
    }).finally(() => {
      if (scope.current(request)) setLoadingFeedbacks(false);
    });
  }, [scope]);

  // A notification can lead here while the page is already open, so each visit loads the latest replies.
  useEffect(() => { void fetchMyFeedbacks(); }, [fetchMyFeedbacks, visit]);

  const shownVisit = useRef(null);
  useEffect(() => {
    if (!linkedId || loadingFeedbacks || shownVisit.current === visit) return;
    const row = document.getElementById(`feedback-${linkedId}`);
    if (!row) return;
    shownVisit.current = visit;
    row.scrollIntoView({ block: 'center' });
    row.focus({ preventScroll: true });
  }, [linkedId, visit, loadingFeedbacks, feedbacks]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    const request = scope.claim('submit');
    if (!request) return;
    if (!feedbackCategory || !feedbackSubject.trim() || feedbackSubject.trim().length > 100 ||
        feedbackMessage.trim().length < 10 || feedbackMessage.trim().length > 1000) {
      toast.error('Chọn loại vấn đề, nhập tiêu đề 1–100 ký tự và nội dung 10–1000 ký tự.');
      scope.release(request); return;
    }
    setSubmittingFeedback(true); setDeliveryUnknown(false);
    try {
      const res = await feedbackService.createFeedback({
        category: feedbackCategory, subject: feedbackSubject.trim(), message: feedbackMessage.trim(),
      });
      if (!scope.current(request)) return;
      if (!res.success) throw new Error('Invalid feedback response');
      toast.success('Gửi phản hồi thành công!');
      setFeedbackCategory(''); setFeedbackSubject(''); setFeedbackMessage('');
      setLoadingFeedbacks(true);
      await fetchMyFeedbacks();
    } catch (error) {
      if (!scope.current(request)) return;
      if (!error.response || error.response.status >= 500) setDeliveryUnknown(true);
      toast.error(error.response?.data?.message || 'Chưa xác nhận được kết quả gửi phản hồi.');
    } finally {
      if (scope.current(request)) { scope.release(request); setSubmittingFeedback(false); }
    }
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const toggleSection = (index) => {
    setOpenSection(openSection === index ? null : index);
  };

  const faqs = [
    {
      question: "Tôi chưa có khu canh tác thì bắt đầu từ đâu?",
      answer: "Sau khi đăng ký và đăng nhập, bạn truy cập vào mục 'Khu canh tác' trên thanh điều hướng, sau đó chọn 'Tạo khu mới' để bắt đầu quản lý mảnh đất của mình."
    },
    {
      question: "Vì sao không tải được ảnh?",
      answer: "Hình ảnh có thể vượt quá dung lượng cho phép (thường là 5MB) hoặc không đúng định dạng (hỗ trợ JPG, PNG, WEBP). Hãy thử nén ảnh hoặc chụp lại."
    },
    {
      question: "Vì sao không xem được thời tiết?",
      answer: "Bạn cần cung cấp tọa độ (vĩ độ, kinh độ) chính xác trong thông tin Khu canh tác. Hệ thống dựa vào tọa độ này để lấy dữ liệu thời tiết hiện tại và dự báo."
    },
    {
      question: "Kết quả AI có chính xác tuyệt đối không?",
      answer: "Không. Kết quả chẩn đoán AI chỉ mang tính tham khảo dựa trên đặc điểm hình ảnh bạn cung cấp. Luôn cần kết hợp với kinh nghiệm thực tế và ý kiến chuyên gia."
    },
    {
      question: "Lợi nhuận dự kiến được tính như thế nào?",
      answer: "Lợi nhuận được tính bằng Tổng Doanh thu (từ thu hoạch) trừ đi Tổng Chi phí đã ghi nhận cho từng khu canh tác cụ thể."
    },
    {
      question: "Tôi quên mật khẩu thì phải làm sao?",
      answer: "Tại màn hình Đăng nhập, chọn 'Quên mật khẩu?'. Hệ thống sẽ gửi một liên kết khôi phục về email đăng ký của bạn. Hãy kiểm tra hộp thư đến (hoặc thư rác) để đặt lại mật khẩu."
    },
    {
      question: "Người khác có xem được dữ liệu của tôi không?",
      answer: "Người dùng khác không được đọc dữ liệu riêng của bạn. Quản trị viên có quyền xem dữ liệu và phản hồi để quản trị, hỗ trợ; không chỉ số liệu tổng quan."
    },
    {
      question: "Tài khoản bị khóa phải xử lý thế nào?",
      answer: "Tài khoản bị khóa không thể dùng form phản hồi yêu cầu đăng nhập. Hãy liên hệ quản trị viên qua kênh hỗ trợ bạn đã được cung cấp để được xem xét."
    }
  ];

  const guideSections = [
    {
      title: "Bắt đầu sử dụng",
      icon: <PlayCircle size={20} />,
      items: [
        { label: "Đăng ký", text: "Điền thông tin email, họ tên, mật khẩu tại trang Đăng ký.", link: "/register" },
        { label: "Đăng nhập", text: "Sử dụng email và mật khẩu vừa đăng ký để vào hệ thống.", link: "/login" },
        { label: "Cập nhật hồ sơ", text: "Đổi ảnh đại diện, số điện thoại, và họ tên tại phần Hồ sơ.", link: "/profile" }
      ]
    },
    {
      title: "Quản lý khu canh tác",
      icon: <Map size={20} />,
      items: [
        { label: "Tạo khu mới", text: "Nhập thông tin cây trồng, diện tích, vị trí và tọa độ để nhận dự báo.", link: "/cultivation-areas/create" },
        { label: "Cập nhật khu", text: "Chỉnh sửa diện tích hoặc thay đổi giai đoạn sinh trưởng khi cần.", link: "/cultivation-areas" },
        { label: "Lưu trữ khu", text: "Lưu trữ khu khi ngừng theo dõi khu đó. Việc quản lý và kết thúc mùa vụ thực hiện riêng trong chi tiết khu.", link: "/cultivation-areas" }
      ]
    },
    {
      title: "Ghi nhận dữ liệu",
      icon: <FileText size={20} />,
      items: [
        { label: "Ghi chi phí", text: "Ghi chép các khoản tiền mua giống, phân bón, thuốc trừ sâu.", link: "/costs-harvests" },
        { label: "Ghi thu hoạch", text: "Nhập sản lượng và doanh thu thu được từ khu canh tác.", link: "/costs-harvests" },
        { label: "Ghi nhật ký", text: "Lưu lại hoạt động hàng ngày như bón phân, tưới nước.", link: "/farming-logs" },
        { label: "Tải ảnh minh chứng", text: "Gắn hình ảnh minh chứng vào nhật ký canh tác; form Chi phí hiện không hỗ trợ ảnh.", link: "/farming-logs" }
      ]
    },
    {
      title: "Công cụ hỗ trợ",
      icon: <LayoutDashboard size={20} />,
      items: [
        { label: "Xem thời tiết", text: "Cập nhật dự báo thời tiết 5 ngày và các cảnh báo thời tiết rủi ro.", link: "/weather" },
        { label: "Chẩn đoán AI", text: "Tải ảnh lá bệnh để nhận dạng các loại sâu bệnh cơ bản.", link: "/diagnosis" },
        { label: "Xem báo cáo", text: "Tổng hợp toàn bộ doanh thu, chi phí để biết mức lãi/lỗ của mùa vụ.", link: "/reports" }
      ]
    },
    {
      title: "Tài khoản và bảo mật",
      icon: <BookOpen size={20} />,
      items: [
        { label: "Đổi mật khẩu", text: "Thay đổi mật khẩu tại trang Đổi mật khẩu.", link: "/change-password" },
        { label: "Quên mật khẩu", text: "Lấy lại mật khẩu qua email nếu bạn vô tình quên mất.", link: "/login" },
        { label: "Đăng xuất", text: "Đăng xuất tài khoản an toàn khi dùng chung thiết bị.", link: "/profile" }
      ]
    }
  ];

  // Lọc hướng dẫn
  const typedQuery = foldText(searchQuery);
  const matchesQuery = text => foldText(text).includes(typedQuery);
  const filteredSections = guideSections.map(section => ({
    ...section,
    items: matchesQuery(section.title) ? section.items
      : section.items.filter(item => matchesQuery(item.label) || matchesQuery(item.text)),
  })).filter(section => section.items.length > 0 || matchesQuery(section.title));

  const getStatusBadge = (status) => {
    switch (status) {
      case 'NEW': return <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-md font-medium">Mới</span>;
      case 'IN_PROGRESS': return <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-md font-medium">Đang xử lý</span>;
      case 'RESOLVED': return <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-md font-medium">Đã giải quyết</span>;
      case 'CLOSED': return <span className="bg-slate-100 text-slate-800 text-xs px-2 py-1 rounded-md font-medium">Đóng</span>;
      default: return null;
    }
  };

  const getCategoryLabel = (cat) => {
    const cats = {
      TECHNICAL: 'Lỗi kỹ thuật',
      ACCOUNT: 'Tài khoản',
      WEATHER: 'Thời tiết',
      AI_DIAGNOSIS: 'Chẩn đoán AI',
      DATA: 'Dữ liệu',
      SUGGESTION: 'Góp ý',
      OTHER: 'Khác'
    };
    return cats[cat] || cat;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-300 pb-8">
      
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl shadow-xs border border-emerald-100 relative overflow-hidden">
        <div className="absolute -top-6 -right-6 p-8 opacity-10 pointer-events-none hidden md:block rotate-12">
          <BookOpen size={180} className="text-emerald-600" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center space-x-2 mb-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 shadow-2xs border border-emerald-200">
              <HelpCircle size={14} className="mr-1.5" />
              TRUNG TÂM HỖ TRỢ
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">Hướng dẫn & Phản hồi</h1>
          <p className="text-slate-600 text-sm sm:text-base max-w-2xl leading-relaxed">
            Tra cứu hướng dẫn sử dụng nhanh chóng hoặc gửi phản hồi trực tiếp để được Quản trị viên hỗ trợ.
          </p>
          <InstallAppButton className="mt-4 sm:max-w-xs" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Cột trái: Hướng dẫn */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center">
                <BookOpen size={20} className="text-emerald-600 mr-2" />
                Sổ tay hướng dẫn
              </h2>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Tìm kiếm hướng dẫn..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-500 transition-colors min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-4">
              {filteredSections.length > 0 ? (
                filteredSections.map((section, idx) => (
                  <div key={idx} className={`border rounded-2xl overflow-hidden transition-all duration-300 ${openSection === idx ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 hover:border-slate-300'}`}>
                    <button
                      className="w-full px-6 py-4 text-left flex justify-between items-center focus:outline-none"
                      onClick={() => toggleSection(idx)}
                    >
                      <span className="font-semibold text-slate-900 text-lg flex items-center gap-3">
                        <span className="p-2 bg-slate-100 rounded-lg text-slate-600">{section.icon}</span>
                        {section.title}
                      </span>
                      <div className={`p-1.5 rounded-full transition-colors ${openSection === idx ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                        {openSection === idx ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </button>
                    {openSection === idx && (
                      <div className="px-6 pb-6 pt-2 border-t border-slate-100 bg-white">
                        <div className="space-y-4 mt-4">
                          {section.items.map((item, itemIdx) => (
                            <div key={itemIdx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-100 bg-slate-50">
                              <div>
                                <h4 className="font-semibold text-slate-900">{item.label}</h4>
                                <p className="text-sm text-slate-600 mt-1">{item.text}</p>
                              </div>
                              <Link to={item.link} className="shrink-0 inline-flex items-center justify-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200 transition-colors">
                                Tới trang
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-slate-500">
                  Không tìm thấy hướng dẫn nào phù hợp.
                </div>
              )}
            </div>
          </div>

          {/* Câu hỏi thường gặp */}
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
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
                      {openFaq === index ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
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

        {/* Cột phải: Form Phản hồi & Lịch sử */}
        <div className="space-y-8">
          <div id="feedback" className="scroll-mt-3 bg-white p-4 sm:p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
            <h2 id="feedback-title" tabIndex={-1} className="text-xl font-bold text-slate-900 mb-5 flex items-center">
              <MessageSquare size={24} className="text-emerald-600 mr-2" />
              Gửi phản hồi / Hỗ trợ
            </h2>
            
            <div className="mb-6 flex p-3 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 items-start">
              <AlertTriangle size={18} className="mr-2 shrink-0 mt-0.5 text-amber-600" />
              <p className="text-sm font-medium">Không nhập mật khẩu, mã xác thực hoặc thông tin bí mật vào nội dung phản hồi.</p>
            </div>

            {deliveryUnknown && <p role="alert" className="mb-3 text-amber-800">Chưa xác nhận phản hồi đã được lưu. Kiểm tra lịch sử trước khi gửi lại để tránh gửi trùng.</p>}
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label htmlFor="feedback-category" className="block text-sm font-medium text-slate-700 mb-1">Loại vấn đề <span className="text-red-500">*</span></label>
                <select 
                  id="feedback-category"
                  required
                  disabled={submittingFeedback}
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                >
                  <option value="">-- Chọn loại vấn đề --</option>
                  <option value="TECHNICAL">Lỗi kỹ thuật</option>
                  <option value="ACCOUNT">Tài khoản</option>
                  <option value="WEATHER">Thời tiết</option>
                  <option value="AI_DIAGNOSIS">Chẩn đoán AI</option>
                  <option value="DATA">Dữ liệu</option>
                  <option value="SUGGESTION">Góp ý tính năng</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>

              <div>
                <label htmlFor="feedback-subject" className="block text-sm font-medium text-slate-700 mb-1">Tiêu đề <span className="text-red-500">*</span></label>
                <input 
                  id="feedback-subject"
                  type="text" 
                  required
                  disabled={submittingFeedback}
                  value={feedbackSubject}
                  onChange={(e) => setFeedbackSubject(e.target.value)}
                  maxLength={100}
                  placeholder="Tóm tắt vấn đề của bạn"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                />
              </div>

              <div>
                <label htmlFor="feedback-message" className="block text-sm font-medium text-slate-700 mb-1">Nội dung chi tiết <span className="text-red-500">*</span></label>
                <textarea 
                  id="feedback-message"
                  required
                  disabled={submittingFeedback}
                  minLength={10}
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder="Mô tả rõ vấn đề bạn đang gặp phải..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-none"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={submittingFeedback}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 px-4 rounded-xl transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed min-h-[44px]"
              >
                {submittingFeedback ? (
                  <Loader2 size={18} className="animate-spin mr-2" />
                ) : (
                  <Send size={18} className="mr-2" />
                )}
                Gửi phản hồi
              </button>
            </form>
          </div>

          {/* Lịch sử phản hồi */}
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 mb-5 flex items-center">
              <Clock size={24} className="text-slate-600 mr-2" />
              Lịch sử phản hồi
            </h2>
            
            <button type="button" className="mb-3 text-emerald-700 underline" onClick={() => { setLoadingFeedbacks(true); void fetchMyFeedbacks(); }}>Tải lại lịch sử</button>
            {historyError && <p role="alert" className="text-red-700">{historyError}</p>}
            {loadingFeedbacks ? (
              <div className="flex justify-center py-8 text-emerald-600"><Loader2 className="animate-spin" /></div>
            ) : historyError ? null : feedbacks.length > 0 ? (
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {feedbacks.map(fb => (
                  <div key={fb._id} id={`feedback-${fb._id}`} tabIndex={-1} className={`p-4 rounded-2xl border bg-slate-50 flex flex-col gap-2 focus:outline-none ${fb._id === linkedId ? 'border-emerald-500 ring-2 ring-emerald-400/40' : 'border-slate-200'}`}>
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-slate-800 text-sm line-clamp-1" title={fb.subject}>{fb.subject}</h4>
                      {getStatusBadge(fb.status)}
                    </div>
                    <div className="text-xs text-slate-500 flex justify-between">
                      <span>{getCategoryLabel(fb.category)}</span>
                      <span>{new Date(fb.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                    {fb.adminNote && (
                      <div className="mt-2 pt-2 border-t border-slate-200 text-sm">
                        <span className="font-semibold text-emerald-700">Admin phản hồi:</span>
                        <p className="text-slate-700 mt-1 whitespace-pre-wrap">{fb.adminNote}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-sm">
                Bạn chưa gửi phản hồi nào.
              </div>
            )}
          </div>

        </div>
      </div>

      <p className="text-center text-sm">
        <Link to="/privacy-policy" className="inline-flex items-center min-h-[44px] text-slate-500 underline hover:text-emerald-600 transition-colors">
          Chính sách quyền riêng tư
        </Link>
      </p>
    </div>
  );
}
