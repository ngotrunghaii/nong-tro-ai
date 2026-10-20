import { askChatbot } from '../services/chatbotService.js';

// ─── Bảng map code lỗi → message thân thiện (tiếng Việt) ─────────────────────

const AI_ERROR_MESSAGES = {
  CHAT_BUSY: { status: 429, message: 'Chat đang xử lý yêu cầu. Vui lòng thử lại sau.' },
  AI_INVALID_RESPONSE: { status: 502, message: 'Phản hồi AI không hợp lệ. Vui lòng thử lại.' },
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
  const abort = new AbortController();
  const disconnect = () => { if (!res.writableFinished) abort.abort(); };
  req.on('aborted', disconnect);
  res.on('close', disconnect);
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ success: false, code: 'INVALID_INPUT', message: 'Nội dung tin nhắn không hợp lệ.' });
    }
    const { message, history } = req.body;
    if (history !== undefined && (!Array.isArray(history) || history.slice(-10).some(turn => !turn || typeof turn !== 'object' || Array.isArray(turn) || !['user', 'assistant'].includes(turn.role) || typeof turn.content !== 'string' || !turn.content.trim()))) {
      return res.status(400).json({ success: false, code: 'INVALID_INPUT', message: 'Lịch sử trò chuyện không hợp lệ.' });
    }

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
        message: 'Tin nhắn quá dài. Tối đa 2000 ký tự.',
      });
    }

    // Gọi service
    const reply = await askChatbot(message.trim(), history, { signal: abort.signal, userId: req.user._id });
    if (abort.signal.aborted || res.destroyed) return;

    return res.status(200).json({
      success: true,
      data: { reply },
    });

  } catch (error) {
    if (abort.signal.aborted || res.destroyed) return;
    // Phân loại lỗi theo code từ service
    const errorCode = typeof error?.code === 'string' ? error.code : '';
    const mapped = Object.hasOwn(AI_ERROR_MESSAGES, errorCode) ? AI_ERROR_MESSAGES[errorCode] : null;

    if (mapped) {
      if (errorCode === 'CHAT_BUSY') res.set('Retry-After', '1');
      // Log ngắn gọn, không lộ thông tin kỹ thuật
      if (errorCode !== 'CHAT_BUSY') console.warn('[ChatbotController] AI failure', { code: errorCode });
      return res.status(mapped.status).json({
        success: false,
        code: errorCode,
        message: mapped.message,
      });
    }

    // Log only the public allowlisted code; never provider messages or configuration.
    console.error('[ChatbotController] AI failure', { code: 'INTERNAL_ERROR' });
    return res.status(FALLBACK_ERROR.status).json({
      success: false,
      code: FALLBACK_ERROR.code,
      message: FALLBACK_ERROR.message,
    });
  } finally {
    req.off('aborted', disconnect);
    res.off('close', disconnect);
  }
};
