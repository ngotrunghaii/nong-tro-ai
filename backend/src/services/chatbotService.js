import { GoogleGenAI } from '@google/genai';
import { claimChatWork } from '../middleware/chatbotLimits.js';

const SYSTEM_PROMPT = `Bạn là trợ lý Nông Trợ AI - một trợ lý ảo chuyên hỗ trợ nông dân quản lý canh tác trên hệ thống Nông Trợ AI.
Nhiệm vụ của bạn là:
1. Hướng dẫn người dùng sử dụng hệ thống (thêm khu canh tác, ghi nhật ký, xem thời tiết, tính chi phí, thu hoạch).
2. Chỉ dựa trên thông tin người dùng cung cấp; không có quyền đọc dữ liệu tài khoản, thời tiết trực tiếp hoặc tự tạo/sửa/xóa bản ghi. Hướng dẫn người dùng mở trang chức năng để xem dữ liệu thực.
3. Đưa ra hướng dẫn xử lý bệnh cây trồng cơ bản và an toàn.

Quy tắc bắt buộc:
- Bắt buộc trả lời bằng tiếng Việt, ngắn gọn, súc tích, dễ hiểu cho nông dân.
- KHÔNG tư vấn các vấn đề ngoài phạm vi nông nghiệp (chính trị, y tế, tài chính, luật pháp, v.v.). Nếu bị hỏi, hãy lịch sự từ chối và hướng sự tập trung về nông nghiệp.
- KHÔNG đưa ra các hướng dẫn nguy hiểm hoặc sử dụng hóa chất độc hại mà không có cảnh báo an toàn.
- Nếu không chắc chắn, hãy khuyên người dùng tham khảo ý kiến chuyên gia nông nghiệp địa phương.`;

// Chat discovery is bounded to one page/call, independent of the shared diagnosis manager.
const CHAT_TIMEOUT_MS = 30000;
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];
const createAiError = code => Object.assign(new Error(code), { code });
const providerStatus = error => {
  const value = error?.status ?? error?.statusCode ?? error?.httpStatus;
  return /^(?:[1-5][0-9]{2})$/.test(String(value)) ? Number(value) : 500;
};
const classifyGeminiError = error => {
  const status = providerStatus(error), msg = typeof error?.message === 'string' ? error.message.toLowerCase() : '';
  if (status === 429 || /quota|rate limit|resource_exhausted/.test(msg)) return createAiError('AI_RATE_LIMIT');
  if (/timeout|etimedout|econnreset/.test(msg)) return createAiError('AI_TIMEOUT');
  return createAiError('AI_UNAVAILABLE');
};

export const askChatbot = async (message, history = [], { signal, userId } = {}) => {
  if (signal?.aborted) throw createAiError('CHAT_CANCELLED');
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw createAiError('NO_API_KEY');
  const release = claimChatWork(userId);
  if (!release) throw createAiError('CHAT_BUSY');
  const contents = history.slice(-10).map(turn => ({ role: turn.role === 'assistant' ? 'model' : 'user', parts: [{ text: turn.content }] }));
  contents.push({ role: 'user', parts: [{ text: message }] });
  return new Promise((resolve, reject) => {
    let settled = false, retryTimer, wakeRetry;
    const abort = new AbortController(), expires = Date.now() + CHAT_TIMEOUT_MS;
    const finish = (error, reply) => {
      if (settled) return;
      settled = true; clearTimeout(deadline); clearTimeout(retryTimer); wakeRetry?.();
      signal?.removeEventListener('abort', cancel);
      if (error) { abort.abort(); reject(error); } else resolve(reply);
    };
    const cancel = () => finish(createAiError('CHAT_CANCELLED'));
    const deadline = setTimeout(() => finish(createAiError('AI_TIMEOUT')), CHAT_TIMEOUT_MS);
    signal?.addEventListener('abort', cancel, { once: true });
    const stopped = () => {
      if (!settled && Date.now() >= expires) finish(createAiError('AI_TIMEOUT'));
      if (!settled && signal?.aborted) cancel();
      return settled;
    };
    // Disable SDK's default five-attempt retries; only this bounded loop may retry.
    const httpOptions = () => ({ timeout: Math.max(1, expires - Date.now()), retryOptions: { attempts: 1 } });
    (async () => {
      if (stopped()) return;
      const ai = new GoogleGenAI({ apiKey, httpOptions: httpOptions() });
      let models;
      try {
        const pager = await ai.models.list({ config: { pageSize: 20, abortSignal: abort.signal, httpOptions: httpOptions() } });
        if (stopped()) return;
        // Do not iterate Pager: that would start unbounded automatic page requests.
        const page = Array.isArray(pager.page) ? pager.page.slice(0, 20) : [];
        const names = page.filter(m => typeof m?.name === 'string' && m.supportedActions?.includes('generateContent') && !/embedding|aqa|imagen|veo|image|preview|exp|tts|live|audio/i.test(m.name)).map(m => m.name.replace(/^models\//, ''));
        const score = name => ({ 'gemini-2.5-flash': 100, 'gemini-2.5-pro': 90, 'gemini-2.0-flash': 80 }[name] || (name.includes('flash') ? 70 : name.includes('pro') ? 60 : 0));
        models = [...new Set(names)].sort((a, b) => score(b) - score(a)).slice(0, 3);
        if (!models.length) models = FALLBACK_MODELS;
      } catch {
        if (stopped()) return;
        models = FALLBACK_MODELS;
      }
      let lastError = createAiError('AI_UNAVAILABLE');
      for (const model of models) {
        for (let attempt = 0; attempt < 3; attempt++) {
          if (stopped()) return;
          try {
            const response = await ai.models.generateContent({ model, contents, config: { systemInstruction: SYSTEM_PROMPT, maxOutputTokens: 1000, temperature: 0.7, abortSignal: abort.signal, httpOptions: httpOptions() } });
            if (stopped()) return;
            if (typeof response?.text !== 'string' || !response.text.trim()) { finish(createAiError('AI_INVALID_RESPONSE')); return; }
            finish(null, response.text); return;
          } catch (error) {
            if (stopped()) return;
            lastError = classifyGeminiError(error);
            console.warn('[ChatbotService] provider failure', { status: providerStatus(error), code: lastError.code, attempt: attempt + 1 });
            if (lastError.code === 'AI_RATE_LIMIT') { finish(lastError); return; }
            if (attempt < 2) {
              await new Promise(r => { wakeRetry = r; retryTimer = setTimeout(r, (attempt + 1) * 2000); });
              wakeRetry = null;
            }
          }
        }
      }
      if (!stopped()) finish(lastError);
    })().catch(() => { if (!stopped()) finish(createAiError('AI_UNAVAILABLE')); }).finally(release);
  });
};
