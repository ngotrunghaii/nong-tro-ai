import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Leaf } from 'lucide-react';
import { getBotResponse } from './chatbotResponses';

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

  const handleSend = (text = inputValue) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Add user message
    const userMsg = { id: Date.now(), text: trimmed, isBot: false };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    // Mock loading and bot response
    setTimeout(() => {
      const responseText = getBotResponse(trimmed);
      const botMsg = { id: Date.now() + 1, text: responseText, isBot: true };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 500);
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
        className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex items-center bg-white border border-green-100 shadow-md hover:shadow-lg transform hover:-translate-y-1 transition-all duration-200 w-14 h-14 md:w-64 md:h-16 rounded-full md:rounded-[20px] p-0 md:p-3"
      >
        <div className="w-full flex items-center justify-center md:justify-start">
          <div className="bg-green-50 text-green-600 p-2 rounded-full md:mr-3">
            <Bot size={24} />
          </div>
          <div className="hidden md:flex flex-col items-start">
            <span className="font-semibold text-gray-800 text-sm">Trợ lý Nông Trợ AI</span>
            <span className="text-xs text-gray-500">Hỏi nhanh về canh tác</span>
          </div>
        </div>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-3 md:bottom-6 md:right-6 z-50 flex flex-col bg-white shadow-2xl border border-gray-200 rounded-xl overflow-hidden w-[calc(100vw-24px)] md:w-[420px] h-[75vh] md:h-[580px] max-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-green-100 text-green-700 p-2 rounded-full">
            <Leaf size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-800 text-sm">Trợ lý Nông Trợ AI</h3>
              <span className="bg-green-100 text-green-700 text-[10px] px-1.5 py-0.5 rounded-full font-medium">
                Sẵn sàng
              </span>
            </div>
            <p className="text-xs text-gray-500">Hỗ trợ quản lý canh tác</p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50 flex flex-col gap-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[85%] p-3 text-sm shadow-sm ${
                msg.isBot
                  ? 'bg-white border border-gray-100 rounded-2xl rounded-tl-sm text-gray-800'
                  : 'bg-green-600 text-white rounded-2xl rounded-tr-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm p-3 text-sm text-gray-500 shadow-sm flex items-center gap-1">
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
                className="text-xs bg-white border border-green-200 text-green-700 px-3 py-1.5 rounded-full hover:bg-green-50 transition-colors shadow-sm"
              >
                {sug}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Nhập câu hỏi của bạn..."
          className="flex-1 bg-slate-50 border border-gray-200 text-sm rounded-full px-4 py-2.5 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-colors"
        />
        <button
          onClick={() => handleSend()}
          disabled={!inputValue.trim()}
          className={`p-2.5 rounded-full flex items-center justify-center transition-colors ${
            inputValue.trim()
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          <Send size={18} className={inputValue.trim() ? "ml-0.5" : ""} />
        </button>
      </div>
    </div>
  );
}
