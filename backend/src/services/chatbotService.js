import { GoogleGenAI } from '@google/genai';
import { aiModelManager } from './aiModelManager.js';

const SYSTEM_PROMPT = `Bạn là trợ lý Nông Trợ AI - một trợ lý ảo chuyên hỗ trợ nông dân quản lý canh tác trên hệ thống Nông Trợ AI.
Nhiệm vụ của bạn là:
1. Hướng dẫn người dùng sử dụng hệ thống (thêm khu canh tác, ghi nhật ký, xem thời tiết, tính chi phí, thu hoạch).
2. Trả lời các câu hỏi về nông nghiệp cơ bản dựa trên dữ liệu hệ thống (như thời tiết, dự báo, chẩn đoán cây trồng).
3. Đưa ra hướng dẫn xử lý bệnh cây trồng cơ bản và an toàn.

Quy tắc bắt buộc:
- Bắt buộc trả lời bằng tiếng Việt, ngắn gọn, súc tích, dễ hiểu cho nông dân.
- KHÔNG tư vấn các vấn đề ngoài phạm vi nông nghiệp (chính trị, y tế, tài chính, luật pháp, v.v.). Nếu bị hỏi, hãy lịch sự từ chối và hướng sự tập trung về nông nghiệp.
- KHÔNG đưa ra các hướng dẫn nguy hiểm hoặc sử dụng hóa chất độc hại mà không có cảnh báo an toàn.
- Nếu không chắc chắn, hãy khuyên người dùng tham khảo ý kiến chuyên gia nông nghiệp địa phương.`;

const callGeminiChatOnce = async (ai, modelName, contents) => {
  const response = await ai.models.generateContent({
    model: modelName,
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      maxOutputTokens: 1000,
      temperature: 0.7,
    },
  });
  return response.text ?? '';
};

export const askChatbot = async (message, history = []) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Hệ thống AI chưa được cấu hình (Thiếu API Key).');
  }

  // Lọc và format history
  // Chỉ lấy tối đa 10 tin nhắn gần nhất
  const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
  
  const contents = [];
  
  for (const msg of recentHistory) {
    if (msg && msg.content && (msg.role === 'user' || msg.role === 'assistant')) {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      });
    }
  }

  // Thêm tin nhắn hiện tại của user
  contents.push({
    role: 'user',
    parts: [{ text: message }]
  });

  const ai = new GoogleGenAI({ apiKey });
  
  const models = await aiModelManager.getModels(apiKey);
  if (models.length === 0) {
    throw new Error('Trợ lý AI hiện đang quá tải hoặc tạm thời không khả dụng. Vui lòng thử lại sau.');
  }

  let lastError = null;

  for (const modelName of models) {
    try {
      console.log(`[ChatbotService] Trying model: ${modelName}...`);
      const reply = await callGeminiChatOnce(ai, modelName, contents);
      console.log(`[ModelManager] Selected: ${modelName}`);
      return reply;
    } catch (error) {
      const errCode = error.status ?? error.statusCode ?? 500;
      console.warn(`[ChatbotService] Model (${modelName}) failed [${errCode}]:`, error.message);
      
      aiModelManager.markModelFailed(modelName, errCode);
      lastError = error;
    }
  }

  throw new Error('Trợ lý AI hiện đang quá tải hoặc tạm thời không khả dụng. Vui lòng thử lại sau.');
};
