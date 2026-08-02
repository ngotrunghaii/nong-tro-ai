import { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import botAvatar from '../../assets/chatbot/nongtro-ai-assistant.png';
import apiClient from '../../services/apiClient';

const INITIAL_MESSAGE = {
  id: 1,
  text: "Xin chào! Tôi là trợ lý Nông Trợ AI. Tôi có thể hỗ trợ bạn ghi nhật ký, xem báo cáo, theo dõi chi phí, thu hoạch và hướng dẫn chẩn đoán cây trồng.",
  isBot: true
};

const SUGGESTIONS = [
  "Thêm khu canh tác",
  "Ghi nhật ký",
  "Xem báo cáo",
  "Chụp ảnh chẩn đoán",
  "Theo dõi chi phí"
];

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  const handleSend = async (text = inputValue) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Add user message
    // eslint-disable-next-line react-hooks/purity
    const userMsg = { id: Date.now(), text: trimmed, isBot: false };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    try {
      // Build history for API (skip the initial welcome message to save tokens)
      const history = messages
        .filter(m => m.id !== 1)
        .map(m => ({
          role: m.isBot ? 'assistant' : 'user',
          content: m.text
        }));

      const response = await apiClient.post('/chatbot/ask', {
        message: trimmed,
        history: history.slice(-10) // send only last 10
      });

      if (response.data && response.data.success) {
        // eslint-disable-next-line react-hooks/purity
        const botMsg = { id: Date.now() + 1, text: response.data.data.reply, isBot: true };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(response.data?.message || 'Lỗi không xác định từ server.');
      }
    } catch (error) {
      console.error('Chatbot API error:', error);
      let errorText = 'Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau.';
      if (error.response?.status === 401) {
        errorText = 'Bạn cần đăng nhập để sử dụng trợ lý AI. Vui lòng đăng nhập lại.';
      } else if (error.response?.data?.message) {
        errorText = error.response.data.message;
      }
      // eslint-disable-next-line react-hooks/purity
      const errorMsg = { id: Date.now() + 1, text: errorText, isBot: true };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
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
        className="fixed bottom-6 right-4 md:right-6 z-50 flex items-center justify-center gap-2.5 bg-emerald-600/95 backdrop-blur-sm text-white rounded-full shadow-lg hover:shadow-xl hover:bg-emerald-600 transition-all duration-300 transform hover:-translate-y-1 p-1.5 md:py-1.5 md:pl-1.5 md:pr-5 group"
      >
        <img 
          src={botAvatar} 
          alt="Trợ lý AI" 
          className="w-[38px] h-[38px] md:w-[42px] md:h-[42px] rounded-full object-cover border-2 border-white bg-white shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform" 
        />
        <span className="font-semibold text-sm hidden md:block tracking-wide">Trợ lý AI</span>
      </button>
    );
  }

  return (
    <>
    <style>{`
      .chat-scroll::-webkit-scrollbar { width: 5px; }
      .chat-scroll::-webkit-scrollbar-track { background: transparent; }
      .chat-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
    `}</style>
    <div className="fixed bottom-4 right-4 md:bottom-8 md:right-8 z-50 flex flex-col bg-white shadow-[0_12px_40px_rgba(0,0,0,0.12)] border border-gray-100 rounded-[20px] overflow-hidden w-[calc(100vw-32px)] md:w-[380px] h-[70vh] max-h-[70vh]">
      {/* Header */}
      <div className="bg-emerald-600 px-5 py-4 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-full p-0.5 shadow-sm border border-emerald-500/30">
            <img src={botAvatar} alt="Bot" className="w-10 h-10 rounded-full object-cover" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="font-semibold text-base leading-none">Trợ lý Nông Trợ AI</h3>
              <span className="bg-emerald-500/50 text-[10px] px-2 py-0.5 rounded-full font-medium border border-emerald-400/50 leading-none">
                Sẵn sàng
              </span>
            </div>
            <p className="text-xs text-emerald-100/90 leading-none">Luôn trực tuyến hỗ trợ bạn</p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-emerald-100 hover:text-white hover:bg-white/20 p-2 rounded-full transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-5 bg-[#f9fafb] flex flex-col gap-4 chat-scroll">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2.5 ${msg.isBot ? 'justify-start items-end' : 'justify-end items-end'}`}
          >
            {msg.isBot && (
              <div className="flex-shrink-0 bg-white rounded-full p-0.5 shadow-sm border border-gray-100">
                <img src={botAvatar} alt="Bot" className="w-7 h-7 rounded-full object-cover" />
              </div>
            )}
            <div
              className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                msg.isBot
                  ? 'bg-white border border-gray-100 rounded-[18px] rounded-bl-sm text-gray-800'
                  : 'bg-emerald-600 text-white rounded-[18px] rounded-br-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start items-end gap-2.5">
            <div className="flex-shrink-0 bg-white rounded-full p-0.5 shadow-sm border border-gray-100">
              <img src={botAvatar} alt="Bot" className="w-7 h-7 rounded-full object-cover" />
            </div>
            <div className="bg-white border border-gray-100 rounded-[18px] rounded-bl-sm px-4 py-3 text-sm text-gray-500 shadow-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length === 1 && !isTyping && (
        <div className="bg-slate-50 px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((sug, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(sug)}
                disabled={isTyping}
                className="text-xs bg-white border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sug}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100 flex items-center gap-3">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isTyping}
          placeholder="Nhập câu hỏi của bạn..."
          className="flex-1 bg-gray-50 border border-gray-200 text-sm rounded-full px-4 py-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
        <button
          onClick={() => handleSend()}
          disabled={!inputValue.trim() || isTyping}
          className={`w-11 h-11 rounded-full flex shrink-0 items-center justify-center transition-all ${
            inputValue.trim() && !isTyping
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          <Send size={18} className={inputValue.trim() && !isTyping ? "ml-0.5" : ""} />
        </button>
      </div>
    </div>
    </>
  );
}
