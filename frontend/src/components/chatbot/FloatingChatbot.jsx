import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, RotateCcw, RefreshCw } from 'lucide-react';
import botAvatar from '../../assets/chatbot/nongtro-ai-assistant.webp';
import apiClient from '../../services/apiClient';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNavigate } from 'react-router-dom';

const INITIAL_MESSAGE = {
  id: 1,
  text: "Xin chào! Tôi là trợ lý Nông Trợ AI. Tôi có thể hỗ trợ bạn ghi nhật ký, xem báo cáo, theo dõi chi phí, thu hoạch và hướng dẫn chẩn đoán cây trồng.\n\nBạn cần giúp gì hôm nay?",
  isBot: true
};

const SUGGESTIONS = [
  { label: "🌾 Thêm khu canh tác", path: "/cultivation-areas/create" },
  { label: "📝 Ghi nhật ký", path: "/farming-logs" },
  { label: "🔍 Chẩn đoán bệnh", path: "/diagnosis" },
  { label: "🌦️ Hỏi thời tiết", action: "Thời tiết hôm nay thế nào và cần lưu ý gì khi canh tác?" },
  { label: "📊 Xem báo cáo", path: "/reports" }
];

// ─── Bảng message thân thiện theo loại lỗi ──────────────────────────────────

const AI_ERROR_MESSAGES = {
  NO_API_KEY: '⚠️ Dịch vụ AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
  AI_RATE_LIMIT: '⏳ Trợ lý AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.',
  AI_UNAVAILABLE: '🔄 Trợ lý AI hiện đang quá tải, vui lòng thử lại sau.',
  AI_TIMEOUT: '⏰ Trợ lý AI phản hồi quá lâu. Vui lòng thử lại sau.',
  INTERNAL_ERROR: '❌ Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
};

// Các code lỗi cho phép hiển thị nút "Thử lại"
const RETRYABLE_CODES = new Set(['AI_UNAVAILABLE', 'AI_TIMEOUT', 'AI_RATE_LIMIT']);

/**
 * Lấy thông tin lỗi từ axios error:
 * - ưu tiên code từ backend response
 * - fallback vào message sẵn có
 */
const resolveErrorInfo = (error) => {
  const responseData = error?.response?.data;
  const code = responseData?.code || '';
  const backendMessage = responseData?.message || '';

  if (code && AI_ERROR_MESSAGES[code]) {
    return { code, message: AI_ERROR_MESSAGES[code], canRetry: RETRYABLE_CODES.has(code) };
  }
  if (error?.response?.status === 401) {
    return { code: 'AUTH_ERROR', message: '⛔ Bạn cần đăng nhập để sử dụng trợ lý AI.', canRetry: false };
  }
  if (backendMessage) {
    return { code: code || 'UNKNOWN', message: backendMessage, canRetry: false };
  }
  return {
    code: 'NETWORK_ERROR',
    message: '📶 Không thể kết nối đến server. Vui lòng kiểm tra mạng và thử lại.',
    canRetry: true,
  };
};

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);

  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Khóa cuộn màn hình phía dưới khi chatbot mở trên mobile
  useEffect(() => {
    if (isOpen && window.innerWidth < 768) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);


  const handleSend = useCallback(async (text = inputValue) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg = { id: Date.now(), text: trimmed, isBot: false };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // Build history — bỏ welcome message và error message để tiết kiệm token
    const history = messages
      .filter(m => m.id !== 1 && !m.isError)
      .map(m => ({ role: m.isBot ? 'assistant' : 'user', content: m.text }));

    try {
      const response = await apiClient.post('/chatbot/ask', {
        message: trimmed,
        history: history.slice(-10),
      });

      if (response.data?.success) {
        const botMsg = { id: Date.now() + 1, text: response.data.data.reply, isBot: true };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(response.data?.message || 'Lỗi không xác định từ server.');
      }
    } catch (error) {
      console.error('[Chatbot] API error code:', error?.response?.data?.code, error?.response?.status);
      const { message: errMessage, canRetry } = resolveErrorInfo(error);
      const errorMsg = {
        id: Date.now() + 1,
        text: errMessage,
        isBot: true,
        isError: true,
        canRetry,
        retryText: trimmed, // lưu lại để retry
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  }, [inputValue, isTyping, messages]);

  const handleSuggestionClick = (sug) => {
    if (sug.path) {
      navigate(sug.path);
      setIsOpen(false);
    } else if (sug.action) {
      handleSend(sug.action);
    }
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3.5 md:bottom-6 md:right-6 z-40 flex items-center justify-center w-12 h-12 md:w-auto md:h-auto bg-emerald-600/95 backdrop-blur-sm text-white rounded-full shadow-lg hover:shadow-xl hover:bg-emerald-600 transition-all duration-300 hover:-translate-y-0.5 md:gap-2.5 md:py-1.5 md:pl-1.5 md:pr-5 group min-w-[48px] min-h-[48px]"
        aria-label="Mở trợ lý AI"
      >
        <img
          src={botAvatar}
          alt="Trợ lý AI"
          className="w-10 h-10 md:w-[42px] md:h-[42px] rounded-full object-cover border-2 border-white bg-white shadow-xs shrink-0 group-hover:scale-105 transition-transform"
        />
        <span className="font-bold text-sm hidden md:block tracking-wide">Trợ lý AI</span>
      </button>
    );
  }

  return (
    <>
      <style>{`
        .chat-scroll::-webkit-scrollbar { width: 5px; height: 5px; }
        .chat-scroll::-webkit-scrollbar-track { background: transparent; }
        .chat-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      <div className="fixed inset-0 md:inset-auto md:bottom-8 md:right-8 z-50 flex flex-col bg-white shadow-2xl md:shadow-[0_12px_40px_rgba(0,0,0,0.18)] md:border md:border-emerald-100 rounded-none md:rounded-[24px] overflow-hidden md:w-[420px] h-[100dvh] md:h-[75vh] md:max-h-[580px]">
        {/* Header */}
        <div className="bg-emerald-600 px-4 sm:px-5 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:py-3.5 flex items-center justify-between text-white shadow-xs shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-full p-0.5 shadow-xs border border-emerald-500/30">
              <img src={botAvatar} alt="Bot" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="font-bold text-sm sm:text-base leading-none">Trợ lý Nông Trợ AI</h3>
                <span className="bg-emerald-500/50 text-[10px] px-2 py-0.5 rounded-full font-medium border border-emerald-400/50 leading-none flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-300"></span>
                  Sẵn sàng
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/90 leading-none mt-1">Luôn trực tuyến hỗ trợ bạn</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleReset}
              title="Làm mới trò chuyện"
              className="text-emerald-100 hover:text-white hover:bg-emerald-500 p-2 rounded-xl transition-colors flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <RotateCcw size={18} />
            </button>
            <button
              onClick={() => setIsOpen(false)}
              title="Đóng"
              className="text-emerald-100 hover:text-white hover:bg-emerald-500 p-2 rounded-xl transition-colors flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <X size={20} />
            </button>
          </div>
        </div>


        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50 flex flex-col gap-4 chat-scroll">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-2.5 sm:gap-3 ${msg.isBot ? 'justify-start items-end' : 'justify-end items-end'}`}
            >
              {msg.isBot && (
                <div className="shrink-0 bg-white rounded-full p-0.5 shadow-xs border border-emerald-100 mb-0.5">
                  <img src={botAvatar} alt="Bot" className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover" />
                </div>
              )}
              <div
                className={`max-w-[85%] sm:max-w-[80%] px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed shadow-xs ${
                  msg.isBot
                    ? msg.isError
                      ? 'bg-amber-50 border border-amber-200 rounded-2xl rounded-bl-xs text-amber-900'
                      : 'bg-white border border-emerald-50 rounded-2xl rounded-bl-xs text-slate-800'
                    : 'bg-emerald-600 text-white rounded-2xl rounded-br-xs font-medium'
                }`}
              >
                {msg.isBot ? (
                  <>
                    <div className="prose prose-sm prose-emerald max-w-none break-words text-[13px] sm:text-sm">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({href, ...props}) => {
                            if (href?.startsWith('/')) {
                              return <a href={href} onClick={(e) => { e.preventDefault(); navigate(href); setIsOpen(false); }} className="text-emerald-600 underline font-medium hover:text-emerald-800 cursor-pointer" {...props} />;
                            }
                            return <a href={href} className="text-emerald-600 underline font-medium hover:text-emerald-800" target="_blank" rel="noopener noreferrer" {...props} />;
                          },
                          p: ({...props}) => <p {...props} className="mb-2 last:mb-0" />,
                          ul: ({...props}) => <ul {...props} className="list-disc pl-4 mb-2 space-y-1" />,
                          ol: ({...props}) => <ol {...props} className="list-decimal pl-4 mb-2 space-y-1" />,
                          li: ({...props}) => <li {...props} className="leading-snug" />,
                          strong: ({...props}) => <strong {...props} className="font-bold text-slate-900" />,
                          h1: ({...props}) => <h1 {...props} className="text-base font-bold mb-2 text-emerald-800" />,
                          h2: ({...props}) => <h2 {...props} className="text-sm font-bold mb-2 text-emerald-700" />,
                          h3: ({...props}) => <h3 {...props} className="text-xs font-bold mb-1 text-emerald-700" />
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                    {/* Nút retry cho lỗi AI có thể phục hồi */}
                    {msg.isError && msg.canRetry && (
                      <button
                        onClick={() => handleSend(msg.retryText)}
                        disabled={isTyping}
                        className="mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[36px]"
                      >
                        <RefreshCw size={12} />
                        Thử lại
                      </button>
                    )}
                  </>
                ) : (
                  msg.text
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start items-end gap-2.5">
              <div className="shrink-0 bg-white rounded-full p-0.5 shadow-xs border border-emerald-100">
                <img src={botAvatar} alt="Bot" className="w-7 h-7 rounded-full object-cover" />
              </div>
              <div className="bg-white border border-emerald-50 rounded-2xl rounded-bl-xs px-4 py-3 text-xs text-slate-500 shadow-xs flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        <div className="bg-emerald-50/60 border-t border-emerald-100/80 px-3 py-2 max-h-[85px] overflow-y-auto chat-scroll shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((sug, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(sug)}
                disabled={isTyping}
                className="text-xs font-semibold bg-white border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full hover:bg-emerald-50 hover:border-emerald-300 transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 min-h-[32px]"
              >
                {sug.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Area */}
        <div className="p-2.5 sm:p-3.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-3.5 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isTyping}
            placeholder="Nhập câu hỏi..."
            className="flex-1 bg-slate-50 border border-slate-200 text-base sm:text-sm rounded-full px-4 py-2.5 sm:py-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors disabled:bg-slate-100 disabled:cursor-not-allowed min-h-[44px]"
          />
          <button
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || isTyping}
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex shrink-0 items-center justify-center transition-all min-w-[44px] min-h-[44px] ${
              inputValue.trim() && !isTyping
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
            aria-label="Gửi tin nhắn"
          >
            <Send size={18} className={inputValue.trim() && !isTyping ? 'ml-0.5' : ''} />
          </button>
        </div>
      </div>

    </>
  );
}
