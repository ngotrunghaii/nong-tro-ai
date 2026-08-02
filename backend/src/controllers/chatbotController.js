import { askChatbot } from '../services/chatbotService.js';

export const handleAskChatbot = async (req, res) => {
  try {
    const { message, history } = req.body;

    // Validate message
    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Nội dung tin nhắn không hợp lệ.'
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Tin nhắn quá dài. Vui lòng gửi dưới 2000 ký tự.'
      });
    }

    // Call service
    const reply = await askChatbot(message.trim(), history);

    return res.status(200).json({
      success: true,
      data: {
        reply
      }
    });

  } catch (error) {
    console.error(`[ChatbotController] Error:`, error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Lỗi hệ thống khi gọi trợ lý AI.'
    });
  }
};
