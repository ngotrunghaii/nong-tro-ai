import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { X, Send, RotateCcw, RefreshCw } from 'lucide-react';
import botAvatar from '../../assets/chatbot/nongtro-ai-assistant.webp';
import apiClient from '../../services/apiClient';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNavigate } from 'react-router-dom';
import ChatbotLauncher from './ChatbotLauncher';

const INITIAL_MESSAGE = {
  id: 1,
  text: "Xin chào! Tôi là trợ lý Nông Trợ AI. Tôi có thể hỗ trợ bạn ghi nhật ký, xem báo cáo, theo dõi chi phí, thu hoạch và hướng dẫn chẩn đoán cây trồng.\n\nBạn cần giúp gì hôm nay?",
  isBot: true
};

const SUGGESTIONS = [
  { label: "🌾 Thêm khu canh tác", path: "/cultivation-areas/create" },
  { label: "📝 Ghi nhật ký", path: "/farming-logs" },
  { label: "🔍 Chẩn đoán bệnh", path: "/diagnosis" },
  { label: "🌦️ Hỏi thời tiết", action: "Hướng dẫn tôi xem thời tiết của khu canh tác trong hệ thống." },
  { label: "📊 Xem báo cáo", path: "/reports" }
];

// ─── Bảng message thân thiện theo loại lỗi ──────────────────────────────────

const AI_ERROR_MESSAGES = {
  CHAT_RATE_LIMIT: 'Bạn đã đạt giới hạn gửi chat. Vui lòng thử lại sau.',
  CHAT_BUSY: 'Chat đang xử lý yêu cầu. Vui lòng thử lại sau.',
  AI_INVALID_RESPONSE: 'Phản hồi AI không hợp lệ. Vui lòng thử lại.',
  NO_API_KEY: '⚠️ Dịch vụ AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
  AI_RATE_LIMIT: '⏳ Trợ lý AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.',
  AI_UNAVAILABLE: '🔄 Trợ lý AI hiện đang quá tải, vui lòng thử lại sau.',
  AI_TIMEOUT: '⏰ Trợ lý AI phản hồi quá lâu. Vui lòng thử lại sau.',
  INTERNAL_ERROR: '❌ Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
};

// Các code lỗi cho phép hiển thị nút "Thử lại"
const RETRYABLE_CODES = new Set(['CHAT_RATE_LIMIT', 'CHAT_BUSY', 'AI_UNAVAILABLE', 'AI_TIMEOUT', 'AI_RATE_LIMIT', 'AI_INVALID_RESPONSE', 'INTERNAL_ERROR']);

/**
 * Lấy thông tin lỗi từ axios error:
 * - ưu tiên code từ backend response
 * - fallback vào message sẵn có
 */
const resolveErrorInfo = error => {
  const code = error?.response?.data?.code;
  if (typeof code === 'string' && Object.hasOwn(AI_ERROR_MESSAGES, code)) return { code, message: AI_ERROR_MESSAGES[code], canRetry: RETRYABLE_CODES.has(code) };
  if (error?.response?.status === 401) return { code: 'AUTH_ERROR', message: 'Bạn cần đăng nhập để sử dụng trợ lý AI.', canRetry: false };
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return { code: 'AI_TIMEOUT', message: AI_ERROR_MESSAGES.AI_TIMEOUT, canRetry: true };
  return { code: 'NETWORK_ERROR', message: 'Chưa nhận được câu trả lời. Vui lòng kiểm tra kết nối và thử lại.', canRetry: true };
};

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);

  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const scope = useLedgerRequestScope('floating-chatbot');
  const [viewSession, setViewSession] = useState(scope.key);
  const [inputError, setInputError] = useState('');
  const messageId = useRef(1);
  const activeRequest = useRef(null);
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  const launcherRef = useRef(null);
  useLayoutEffect(() => () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
  }, [scope.key]);
  if (viewSession !== scope.key) {
    setViewSession(scope.key); setIsOpen(false); setMessages([INITIAL_MESSAGE]); setInputValue(''); setIsTyping(false); setInputError('');
  }
  // Keep focus in the assistant and restore it to the floating launcher.
  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.querySelector('input')?.focus({ preventScroll: true });
    return () => { if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true }); };
  }, [isOpen]);

  const scrollToBottom = () => {
    const scroller = messagesEndRef.current?.parentElement;
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);


  const handleSend = useCallback(async (text = inputValue, retryOf = null) => {
    if (typeof text !== 'string' || !text.trim()) return;
    if (text.length > 2000) { setInputError('Tối đa 2000 ký tự.'); return; }
    const ticket = scope.claim('send'); if (!ticket) return;
    const abort = new AbortController(); activeRequest.current = abort;
    const trimmed = text.trim(), userId = ++messageId.current;
    const history = messages.filter(m => m.id !== 1 && m.id !== retryOf && !m.isError && !m.failed).map(m => ({ role: m.isBot ? 'assistant' : 'user', content: m.text })).slice(-10);
    setMessages(prev => [...prev.filter(m => m.id !== retryOf && m.retryUserId !== retryOf), { id: userId, text: trimmed, isBot: false }]);
    setInputValue(''); setInputError(''); setIsTyping(true);
    try {
      const response = await apiClient.post('/chatbot/ask', { message: trimmed, history }, { timeout: 35000, signal: abort.signal });
      if (!scope.current(ticket)) return;
      const reply = response.data?.data?.reply;
      if (!response.data?.success || typeof reply !== 'string' || !reply.trim()) throw new Error('Invalid chatbot response');
      const replyId = ++messageId.current;
      setMessages(prev => [...prev, { id: replyId, text: reply, isBot: true }]);
    } catch (error) {
      if (!scope.current(ticket)) return;
      const info = resolveErrorInfo(error), errorId = ++messageId.current;
      setMessages(prev => [...prev.map(m => m.id === userId ? { ...m, failed: true } : m), { id: errorId, text: info.message, isBot: true, isError: true, canRetry: info.canRetry, retryText: trimmed, retryUserId: userId }]);
    } finally {
      if (activeRequest.current === abort) activeRequest.current = null;
      if (scope.current(ticket)) { setIsTyping(false); scope.release(ticket); }
    }
  }, [inputValue, messages, scope]);
  const invalidateSend = useCallback(() => { activeRequest.current?.abort(); activeRequest.current = null; const ticket = scope.begin('send'); scope.release(ticket); setIsTyping(false); }, [scope]);
  const handleClose = useCallback(() => { invalidateSend(); setIsOpen(false); }, [invalidateSend]);
  const handleSuggestionClick = sug => {
    if (sug.path) { handleClose(); navigate(sug.path); } else if (sug.action) void handleSend(sug.action);
  };
  const handleReset = () => { invalidateSend(); setMessages([INITIAL_MESSAGE]); setInputValue(''); setInputError(''); };
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleDialogKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); handleClose(); }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const controls = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')].filter(el => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', handleDialogKeyDown);
    return () => window.removeEventListener('keydown', handleDialogKeyDown);
  }, [isOpen, handleClose]);

  return (
    <>
      <ChatbotLauncher ref={launcherRef} isChatOpen={isOpen} onOpen={() => { openerRef.current = document.activeElement; setIsOpen(true); }} />
      {isOpen && <>
      <style>{`
        .chat-scroll::-webkit-scrollbar { width: 5px; height: 5px; }
        .chat-scroll::-webkit-scrollbar-track { background: transparent; }
        .chat-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .assistant-dialog { container: assistant-chat / size; }
        @container assistant-chat (max-height: 420px) {
          .assistant-suggestions { display: none; }
        }
        @container assistant-chat (max-height: 300px) {
          .assistant-position { display: none; }
        }
      `}</style>
      <div className="assistant-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 md:p-6"
        onPointerDownCapture={() => launcherRef.current?.startPointerGesture()}
        onClickCapture={event => launcherRef.current?.consumePointerClick(event)}>
      <div ref={dialogRef} id="assistant-dialog" role="dialog" aria-modal="true" aria-labelledby="assistant-title" className="assistant-dialog flex flex-col bg-white shadow-2xl md:border md:border-emerald-100 md:rounded-3xl overflow-hidden w-full md:w-[420px] h-full md:h-[75dvh] md:max-h-[580px] min-h-0">
        {/* Header */}
        <div className="bg-emerald-600 px-4 sm:px-5 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:py-3.5 flex items-center justify-between text-white shadow-xs shrink-0">
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden sm:block bg-white rounded-full p-0.5 shadow-xs border border-emerald-500/30">
              <img src={botAvatar} alt="Bot" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 id="assistant-title" className="font-bold text-sm sm:text-base leading-snug">Trợ lý Nông Trợ AI</h3>
                <span className="hidden sm:flex bg-emerald-500/50 text-[10px] px-2 py-0.5 rounded-full font-medium border border-emerald-400/50 leading-none items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-300"></span>
                  Sẵn sàng
                </span>
              </div>
              <p className="text-xs text-emerald-100 leading-snug mt-1">Hướng dẫn và kiến thức tham khảo; không đọc dữ liệu tài khoản.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={handleReset}
              title="Làm mới trò chuyện"
              aria-label="Làm mới trò chuyện"
              className="text-emerald-100 hover:text-white hover:bg-emerald-500 p-2 rounded-xl transition-colors flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <RotateCcw size={18} />
            </button>
            <button
              onClick={handleClose}
              title="Đóng"
              aria-label="Đóng trợ lý AI"
              className="text-emerald-100 hover:text-white hover:bg-emerald-500 p-2 rounded-xl transition-colors flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <details className="assistant-position shrink-0 border-b border-slate-100 bg-white px-4 text-xs text-slate-600">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Vị trí nút trợ lý</summary>
          <div role="group" aria-label="Đổi vị trí nút trợ lý" className="grid grid-cols-2 gap-2 pb-3">
            {[
              ['left', 'Mép trái'], ['right', 'Mép phải'],
              ['up', 'Lên trên'], ['down', 'Xuống dưới'],
              ['reset', 'Đặt lại vị trí'],
            ].map(([direction, label]) => <button key={direction} type="button" onClick={() => launcherRef.current?.move(direction)} className="min-h-11 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-emerald-50">{label}</button>)}
          </div>
        </details>

        {/* Chat Area */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 bg-slate-50 flex flex-col gap-4 chat-scroll">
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
                className={`min-w-0 max-w-[85%] sm:max-w-[80%] [overflow-wrap:anywhere] px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed shadow-xs ${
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
                          a: ({ href, children, title }) => {
                            const safe = typeof href === 'string' && ![...href].some(char => char === '\\' || char.charCodeAt(0) <= 32);
                            const internal = safe && href.startsWith('/') && !href.startsWith('//');
                            const external = safe && /^(https?:\/\/|mailto:)/i.test(href);
                            if (internal) return <a href={href} title={title} onClick={e => { e.preventDefault(); handleClose(); navigate(href); }} className="text-emerald-600 underline">{children}</a>;
                            if (external) return <a href={href} title={title} target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline">{children}</a>;
                            return <span>{children}</span>;
                          },
                          img: ({ alt }) => <span>{alt || 'Hình ảnh'}</span>,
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
                        onClick={() => handleSend(msg.retryText, msg.retryUserId)}
                        disabled={isTyping}
                        className="mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px]"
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
        <div className="assistant-suggestions bg-emerald-50/60 border-t border-emerald-100/80 px-3 py-2 overflow-x-auto overscroll-contain shrink-0">
          <div className="flex w-max gap-1.5">
            {SUGGESTIONS.map((sug, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(sug)}
                disabled={isTyping}
                className="text-xs font-semibold bg-white border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full hover:bg-emerald-50 hover:border-emerald-300 transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 min-h-[44px]"
              >
                {sug.label}
              </button>
            ))}
          </div>
        </div>

        {inputError && <p role="alert" className="text-red-600 px-4">{inputError}</p>}
        {/* Input Area */}
        <div className="p-2.5 sm:p-3.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-3.5 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0">
          <input
            type="text"
            maxLength={2000}
            value={inputValue}
            onChange={(e) => { setInputValue(e.target.value); setInputError(''); }}
            onKeyDown={handleKeyDown}
            disabled={isTyping}
            placeholder="Nhập câu hỏi..."
            aria-label="Câu hỏi cho trợ lý AI"
            className="min-w-0 flex-1 bg-slate-50 border border-slate-200 text-base sm:text-sm rounded-full px-4 py-2.5 sm:py-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors disabled:bg-slate-100 disabled:cursor-not-allowed min-h-[44px]"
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
      </div>

      </>}
    </>
  );
}
