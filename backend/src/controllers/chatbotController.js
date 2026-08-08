import { askChatbot } from '../services/chatbotService.js';

// ─── Bảng map code lỗi → message thân thiện (tiếng Việt) ─────────────────────

const AI_ERROR_MESSAGES = {
  NO_API_KEY: {
    status: 503,
    message: 'Trợ lý AI hiện chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
  },
  AI_RATE_LIMIT: {
    status: 429,
    message: 'Trợ lý AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.',
  },
  AI_UNAVAILABLE: {
    status: 503,
    message: 'Trợ lý AI hiện đang quá tải, vui lòng thử lại sau.',
  },
  AI_TIMEOUT: {
    status: 503,
    message: 'Trợ lý AI phản hồi quá lâu. Vui lòng thử lại sau.',
  },
};

const FALLBACK_ERROR = {
  status: 500,
  code: 'INTERNAL_ERROR',
  message: 'Lỗi hệ thống khi gọi trợ lý AI. Vui lòng thử lại sau.',
};

// ─── POST /api/chatbot/ask ─────────────────────────────────────────────────────

export const handleAskChatbot = async (req, res) => {
  try {
    const { message, history } = req.body;

    // Validate message
    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        message: 'Nội dung tin nhắn không hợp lệ.',
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        message: 'Tin nhắn quá dài. Vui lòng gửi dưới 2000 ký tự.',
      });
    }

    // Gọi service
    const reply = await askChatbot(message.trim(), history);

    return res.status(200).json({
      success: true,
      data: { reply },
    });

  } catch (error) {
    // Phân loại lỗi theo code từ service
    const errorCode = error.code || '';
    const mapped = AI_ERROR_MESSAGES[errorCode];

    if (mapped) {
      // Log ngắn gọn, không lộ thông tin kỹ thuật
      console.warn(`[ChatbotController] AI error [${errorCode}]:`, error.message);
      return res.status(mapped.status).json({
        success: false,
        code: errorCode,
        message: mapped.message,
      });
    }

    // Lỗi không xác định — log đầy đủ để debug nhưng không lộ ra client
    console.error('[ChatbotController] Unexpected error:', error.message);
    return res.status(FALLBACK_ERROR.status).json({
      success: false,
      code: FALLBACK_ERROR.code,
      message: FALLBACK_ERROR.message,
    });
  }
};
