import { GoogleGenAI } from '@google/genai';

const DISCLAIMER =
  'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.';

// Lỗi từ Gemini báo model bị quá tải — chuyển sang model khác ngay
const OVERLOAD_CODES = [429, 500, 503, 504];

// Timeout tổng cho toàn bộ AI Vision (ms)
const AI_TOTAL_TIMEOUT_MS = 12000;

// ─── Rule-Based Fallback ───────────────────────────────────────────────────────

const ruleBasedFallback = (cropType, symptomDescription) => {
  const desc = (symptomDescription || '').toLowerCase().trim();

  const highKeywords = ['sâu', 'cuốn lá', 'đục thân'];
  const mediumKeywords = ['vàng', 'đốm', 'nâu', 'nấm'];

  if (!desc) {
    return {
      status: 'Cần kiểm tra thêm',
      severity: 'low',
      mainDiagnosis: 'Chưa đủ dữ liệu để kết luận chính xác',
      possibleCause:
        'AI Vision tạm thời chưa khả dụng, hệ thống chỉ có thể đưa ra nhận định dự phòng.',
      confidence: 40,
      diseaseCandidates: [],
      observations: [
        'Không có mô tả triệu chứng đi kèm.',
        'Hệ thống AI Vision đang tạm thời quá tải.',
      ],
      recommendations: [
        'Thử lại sau vài phút để AI Vision phân tích ảnh chính xác hơn.',
        'Bổ sung mô tả triệu chứng cụ thể để nhận kết quả dự phòng tốt hơn.',
        'Theo dõi cây thêm vài ngày và ghi lại các thay đổi.',
      ],
      preventionTips: ['Kiểm tra cây định kỳ mỗi tuần'],
      whenToAskExpert: 'Nếu cây có dấu hiệu suy yếu rõ rệt hoặc bệnh lan nhanh.',
      disclaimer: DISCLAIMER,
    };
  }

  if (highKeywords.some((kw) => desc.includes(kw))) {
    return {
      status: 'Có dấu hiệu sâu hại',
      severity: 'high',
      mainDiagnosis: 'Sâu hại cây trồng',
      possibleCause: 'Sâu hại tấn công cây trồng',
      confidence: 58,
      diseaseCandidates: [
        {
          name: 'Sâu cuốn lá / đục thân',
          confidence: 58,
          reason: 'Mô tả triệu chứng có dấu hiệu sâu hại điển hình',
        },
      ],
      observations: ['Triệu chứng phù hợp với dấu hiệu sâu hại'],
      recommendations: [
        'Kiểm tra cây ngay để phát hiện sâu',
        'Cân nhắc dùng thuốc trừ sâu sinh học',
        'Cắt tỉa phần cây bị hại',
        'Tham khảo kỹ thuật viên nông nghiệp',
      ],
      preventionTips: ['Vệ sinh vườn thường xuyên', 'Theo dõi dấu hiệu sâu bệnh định kỳ'],
      whenToAskExpert: 'Ngay khi phát hiện sâu, hoặc bệnh lan nhanh.',
      disclaimer: DISCLAIMER,
    };
  }

  if (mediumKeywords.some((kw) => desc.includes(kw))) {
    return {
      status: 'Có dấu hiệu cần chú ý',
      severity: 'medium',
      mainDiagnosis: 'Nấm lá / bệnh đốm lá',
      possibleCause: 'Độ ẩm cao hoặc nấm bệnh trên lá',
      confidence: 60,
      diseaseCandidates: [
        { name: 'Nấm lá', confidence: 60, reason: 'Triệu chứng vàng/đốm/nâu phù hợp với bệnh nấm' },
        { name: 'Thiếu dinh dưỡng', confidence: 35, reason: 'Lá vàng có thể do thiếu chất' },
      ],
      observations: ['Lá có dấu hiệu đổi màu', 'Có thể có vùng đốm bất thường'],
      recommendations: [
        'Tạm giảm tưới nước',
        'Cắt bỏ lá bệnh nếu lan rộng',
        'Theo dõi thêm 2-3 ngày',
        'Cân nhắc phun thuốc nấm nếu cần',
      ],
      preventionTips: ['Giữ vườn thông thoáng', 'Không tưới lên lá vào chiều tối'],
      whenToAskExpert: 'Nếu bệnh lan rộng hoặc không cải thiện sau 3-5 ngày.',
      disclaimer: DISCLAIMER,
    };
  }

  return {
    status: 'Cần thêm thông tin',
    severity: 'low',
    mainDiagnosis: 'Chưa đủ dữ liệu để kết luận',
    possibleCause: 'Chưa xác định được nguyên nhân rõ ràng',
    confidence: 40,
    diseaseCandidates: [],
    observations: ['Không đủ thông tin để phân tích chính xác'],
    recommendations: [
      'Cung cấp thêm ảnh rõ nét của lá / thân / quả bị bệnh',
      'Mô tả chi tiết hơn triệu chứng quan sát được',
      'Theo dõi cây thêm vài ngày',
    ],
    preventionTips: ['Kiểm tra cây định kỳ mỗi tuần'],
    whenToAskExpert: 'Nếu thấy cây có dấu hiệu suy yếu rõ rệt.',
    disclaimer: DISCLAIMER,
  };
};

// ─── Extract JSON from Gemini Response ────────────────────────────────────────

const extractJsonFromText = (text) => {
  try {
    return JSON.parse(text);
  } catch (_) {
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) return JSON.parse(fenceMatch[1].trim());

    const braceStart = text.indexOf('{');
    const braceEnd = text.lastIndexOf('}');
    if (braceStart !== -1 && braceEnd > braceStart) {
      return JSON.parse(text.slice(braceStart, braceEnd + 1));
    }
    throw new Error('No valid JSON found in Gemini response');
  }
};

// ─── Build Gemini Prompt (compact, limits output length) ──────────────────────

const buildPrompt = (cropType, symptomDescription, weatherContext) => {
  const weatherInfo = weatherContext
    ? `\nThời tiết: ${JSON.stringify(weatherContext)}`
    : '';

  return `Bạn là trợ lý AI chẩn đoán sâu bệnh cây trồng cho nông dân Việt Nam.

Phân tích ảnh cây (${cropType})${
    symptomDescription ? `, triệu chứng: "${symptomDescription}"` : ''
  }.${weatherInfo}

Quy tắc:
- Không khẳng định tuyệt đối.
- Tối đa 3 khả năng bệnh, theo xác suất giảm dần.
- Giải pháp ban đầu an toàn, ngắn gọn.
- Kết quả chỉ mang tính tham khảo.

Trả về DUY NHẤT JSON (không markdown, không text ngoài JSON):
{
  "status": "chuỗi ngắn",
  "severity": "low|medium|high",
  "mainDiagnosis": "chuỗi ngắn",
  "possibleCause": "chuỗi ngắn",
  "confidence": 0-100,
  "diseaseCandidates": [{"name":"","confidence":0,"reason":"ngắn"}],
  "observations": ["tối đa 4 dòng"],
  "recommendations": ["tối đa 4 dòng"],
  "preventionTips": ["tối đa 3 dòng"],
  "whenToAskExpert": "chuỗi ngắn",
  "disclaimer": "Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp."
}`;
};

// ─── Detect overload errors ────────────────────────────────────────────────────

const isOverloadError = (err) => {
  const code = err.status ?? err.code ?? err.httpStatus ?? err.statusCode;
  if (OVERLOAD_CODES.some((c) => Number(code) === c)) return true;
  const msg = (err.message || '').toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('500') ||
    msg.includes('504') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('quota') ||
    msg.includes('unavailable')
  );
};

// ─── Call one Gemini model (single attempt, no retry) ─────────────────────────

const callGeminiOnce = async (ai, modelName, prompt, base64Image, mimeType) => {
  console.log(`[aiDiagnosis] Calling: ${modelName}`);

  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType, data: base64Image } },
        ],
      },
    ],
    // Tắt thinking để giảm latency cho flash models
    config: {
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const rawText = response.text ?? '';
  const parsed = extractJsonFromText(rawText);

  if (!parsed.disclaimer) parsed.disclaimer = DISCLAIMER;
  if (!['low', 'medium', 'high'].includes(parsed.severity)) parsed.severity = 'medium';

  // Giới hạn độ dài mảng để nhẹ response
  if (Array.isArray(parsed.recommendations)) parsed.recommendations = parsed.recommendations.slice(0, 4);
  if (Array.isArray(parsed.diseaseCandidates)) parsed.diseaseCandidates = parsed.diseaseCandidates.slice(0, 3);
  if (Array.isArray(parsed.observations)) parsed.observations = parsed.observations.slice(0, 4);
  if (Array.isArray(parsed.preventionTips)) parsed.preventionTips = parsed.preventionTips.slice(0, 3);

  return { parsed, rawText };
};

// ─── Try models with total timeout ────────────────────────────────────────────

const tryModelsWithTimeout = (ai, models, prompt, base64Image, mimeType) => {
  return new Promise((resolve, reject) => {
    // Hard timeout cho toàn bộ quá trình AI
    const timeoutHandle = setTimeout(() => {
      reject(new Error('AI_TIMEOUT'));
    }, AI_TOTAL_TIMEOUT_MS);

    const tryNext = async (index) => {
      if (index >= models.length) {
        clearTimeout(timeoutHandle);
        reject(new Error('ALL_MODELS_FAILED'));
        return;
      }

      const modelName = models[index];
      try {
        const result = await callGeminiOnce(ai, modelName, prompt, base64Image, mimeType);
        clearTimeout(timeoutHandle);
        resolve({ ...result, modelName });
      } catch (err) {
        const overloaded = isOverloadError(err);
        const errCode = err.status ?? err.statusCode ?? 'unknown';
        console.warn(
          `[aiDiagnosis] ${modelName} failed [${errCode}]${overloaded ? ' (overloaded)' : ''}.${index + 1 < models.length ? ` Switching to next model...` : ' No more models.'}`
        );
        // Chuyển model tiếp theo ngay, không delay
        await tryNext(index + 1);
      }
    };

    tryNext(0);
  });
};

// ─── Main Service Function ─────────────────────────────────────────────────────

/**
 * Phân tích bệnh cây trồng qua ảnh Cloudinary bằng Gemini Vision.
 * - Model chính thử trước (1 lần).
 * - Nếu lỗi → chuyển model dự phòng ngay (không delay, không retry).
 * - Timeout tổng 12s.
 * - Nếu hết model hoặc timeout → rule-based fallback.
 */
export const analyzePlantDiseaseWithGemini = async ({
  imageUrl,
  cropType,
  symptomDescription,
  weatherContext,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || !imageUrl) {
    const reason = !apiKey ? 'GEMINI_API_KEY not set' : 'No image URL';
    console.warn(`[aiDiagnosis] Skipping Gemini: ${reason}`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.0-flash';

  // Danh sách model thử theo thứ tự, loại trùng
  const modelsToTry = [...new Set([primaryModel, fallbackModel])];

  // Tải ảnh một lần
  let base64Image, mimeType;
  try {
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) throw new Error(`Image fetch HTTP ${imageResponse.status}`);

    const imageBuffer = await imageResponse.arrayBuffer();
    base64Image = Buffer.from(imageBuffer).toString('base64');

    const urlLower = imageUrl.toLowerCase();
    mimeType = 'image/jpeg';
    if (urlLower.includes('.png')) mimeType = 'image/png';
    else if (urlLower.includes('.webp')) mimeType = 'image/webp';
  } catch (fetchErr) {
    console.error(`[aiDiagnosis] Image fetch failed: ${fetchErr.message}`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(cropType, symptomDescription, weatherContext);

  try {
    const { parsed, rawText, modelName } = await tryModelsWithTimeout(
      ai, modelsToTry, prompt, base64Image, mimeType
    );

    console.log(`[aiDiagnosis] Success with model: ${modelName}`);
    return {
      result: parsed,
      source: 'ai-vision',
      aiModel: modelName,
      rawAiResponse: { rawText },
    };
  } catch (err) {
    const reason = err.message === 'AI_TIMEOUT' ? 'timeout (12s)' : 'all models failed';
    console.error(`[aiDiagnosis] AI Vision unavailable (${reason}). Using rule-based fallback.`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }
};

export { ruleBasedFallback };
