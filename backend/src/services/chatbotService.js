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

// ─── Mã lỗi chuẩn hóa ────────────────────────────────────────────────────────

const AI_ERROR_CODES = {
  NO_API_KEY: 'NO_API_KEY',
  AI_RATE_LIMIT: 'AI_RATE_LIMIT',
  AI_UNAVAILABLE: 'AI_UNAVAILABLE',
  AI_TIMEOUT: 'AI_TIMEOUT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

/**
 * Tạo lỗi chuẩn hóa với code và status để controller nhận dạng.
 */
const createAiError = (code, message, status = 503) => {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
};

// ─── Phân loại lỗi từ Gemini API ─────────────────────────────────────────────

const classifyGeminiError = (error) => {
  const status = error.status ?? error.statusCode ?? error.httpStatus;
  const msg = (error.message || '').toLowerCase();

  if (status === 429 || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
    return createAiError(AI_ERROR_CODES.AI_RATE_LIMIT, 'AI_RATE_LIMIT', 429);
  }
  if (status === 503 || msg.includes('overloaded') || msg.includes('service unavailable') || msg.includes('unavailable')) {
    return createAiError(AI_ERROR_CODES.AI_UNAVAILABLE, 'AI_UNAVAILABLE', 503);
  }
  if (msg.includes('timeout') || msg.includes('etimedout') || msg.includes('econnreset')) {
    return createAiError(AI_ERROR_CODES.AI_TIMEOUT, 'AI_TIMEOUT', 503);
  }
  return createAiError(AI_ERROR_CODES.AI_UNAVAILABLE, 'AI_UNAVAILABLE', 503);
};

/**
 * Kiểm tra lỗi có thể retry hay không (503, timeout).
 */
const isRetryable = (error) => {
  const code = error.code;
  return code === AI_ERROR_CODES.AI_UNAVAILABLE || code === AI_ERROR_CODES.AI_TIMEOUT;
};

// ─── Gọi Gemini một lần ──────────────────────────────────────────────────────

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

// ─── Thử tất cả models với retry ─────────────────────────────────────────────

const tryModelsWithRetry = async (ai, models, contents, maxRetry = 2) => {
  let lastError = null;

  for (const modelName of models) {
    let attempt = 0;
    while (attempt <= maxRetry) {
      try {
        console.log(`[ChatbotService] Trying model: ${modelName} (attempt ${attempt + 1})`);
        const reply = await callGeminiChatOnce(ai, modelName, contents);
        console.log(`[ModelManager] Selected: ${modelName}`);
        return reply;
      } catch (rawError) {
        const classifiedError = classifyGeminiError(rawError);
        const errCode = rawError.status ?? rawError.statusCode ?? 500;

        console.warn(
          `[ChatbotService] Model (${modelName}) failed [${errCode}] code=${classifiedError.code} attempt=${attempt + 1}`
        );

        aiModelManager.markModelFailed(modelName, errCode);
        lastError = classifiedError;

        // Chỉ retry cho lỗi có thể phục hồi
        if (isRetryable(classifiedError) && attempt < maxRetry) {
          const delay = (attempt + 1) * 2000; // 2s, 4s
          console.log(`[ChatbotService] Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          attempt++;
        } else {
          break; // Chuyển sang model khác
        }
      }
    }
  }

  throw lastError || createAiError(AI_ERROR_CODES.AI_UNAVAILABLE, 'AI_UNAVAILABLE', 503);
};

// ─── Hàm chính ───────────────────────────────────────────────────────────────

export const askChatbot = async (message, history = []) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw createAiError(
      AI_ERROR_CODES.NO_API_KEY,
      'NO_API_KEY',
      503
    );
  }

  // Lọc và format history — chỉ lấy tối đa 10 tin nhắn gần nhất
  const recentHistory = Array.isArray(history) ? history.slice(-10) : [];

  const contents = [];

  for (const msg of recentHistory) {
    if (msg && msg.content && (msg.role === 'user' || msg.role === 'assistant')) {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }
  }

  // Thêm tin nhắn hiện tại của user
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  const ai = new GoogleGenAI({ apiKey });

  const models = await aiModelManager.getModels(apiKey);
  if (models.length === 0) {
    throw createAiError(AI_ERROR_CODES.AI_UNAVAILABLE, 'AI_UNAVAILABLE', 503);
  }

  return await tryModelsWithRetry(ai, models, contents, 2);
};
