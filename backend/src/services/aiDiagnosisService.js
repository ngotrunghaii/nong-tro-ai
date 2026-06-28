import { GoogleGenAI } from '@google/genai';

const DISCLAIMER =
  'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.';

// ─── Retry-able HTTP error codes from Gemini ──────────────────────────────────
const RETRYABLE_CODES = [429, 500, 503];

// ─── Sleep helper ─────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Rule-Based Fallback ───────────────────────────────────────────────────────

const ruleBasedFallback = (cropType, symptomDescription) => {
  const desc = (symptomDescription || '').toLowerCase().trim();

  const highKeywords = ['sâu', 'cuốn lá', 'đục thân'];
  const mediumKeywords = ['vàng', 'đốm', 'nâu', 'nấm'];

  // Không có mô tả triệu chứng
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

  // Có mô tả — xử lý theo keyword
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
      preventionTips: [
        'Vệ sinh vườn thường xuyên',
        'Theo dõi dấu hiệu sâu bệnh định kỳ',
      ],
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
        {
          name: 'Nấm lá',
          confidence: 60,
          reason: 'Triệu chứng vàng/đốm/nâu phù hợp với bệnh nấm',
        },
        {
          name: 'Thiếu dinh dưỡng',
          confidence: 35,
          reason: 'Lá vàng có thể do thiếu chất',
        },
      ],
      observations: ['Lá có dấu hiệu đổi màu', 'Có thể có vùng đốm bất thường'],
      recommendations: [
        'Tạm giảm tưới nước',
        'Cắt bỏ lá bệnh nếu lan rộng',
        'Theo dõi thêm 2-3 ngày',
        'Cân nhắc phun thuốc nấm nếu cần',
      ],
      preventionTips: [
        'Giữ vườn thông thoáng',
        'Không tưới lên lá vào chiều tối',
      ],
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
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }
    const braceStart = text.indexOf('{');
    const braceEnd = text.lastIndexOf('}');
    if (braceStart !== -1 && braceEnd !== -1 && braceEnd > braceStart) {
      return JSON.parse(text.slice(braceStart, braceEnd + 1));
    }
    throw new Error('No valid JSON found in Gemini response');
  }
};

// ─── Build Gemini Prompt ───────────────────────────────────────────────────────

const buildPrompt = (cropType, symptomDescription, weatherContext) => {
  const weatherInfo = weatherContext
    ? `\nThông tin thời tiết hiện tại: ${JSON.stringify(weatherContext)}`
    : '';

  return `Bạn là trợ lý AI hỗ trợ chẩn đoán sâu bệnh cho nông dân Việt Nam.

Nhiệm vụ: Phân tích ảnh cây trồng (${cropType}) để nhận diện dấu hiệu sâu bệnh hoặc bất thường.${
    symptomDescription
      ? `\nNông dân mô tả triệu chứng: "${symptomDescription}"`
      : ''
  }${weatherInfo}

Nguyên tắc phân tích:
- Không khẳng định tuyệt đối, chỉ đưa ra đánh giá có cơ sở.
- Nếu không đủ dữ liệu, phải nói rõ cần thêm ảnh hoặc thông tin.
- Đưa ra tối đa 3 khả năng bệnh/nguyên nhân có thể xảy ra, theo thứ tự xác suất giảm dần.
- Đề xuất giải pháp xử lý ban đầu an toàn, ưu tiên biện pháp không hóa chất nếu có thể.
- Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.

Trả về DUY NHẤT một JSON object theo đúng schema sau, KHÔNG có markdown, KHÔNG có text bên ngoài JSON:

{
  "status": "mô tả ngắn tình trạng cây",
  "severity": "low | medium | high",
  "mainDiagnosis": "chẩn đoán chính",
  "possibleCause": "nguyên nhân có thể",
  "confidence": 0-100,
  "diseaseCandidates": [
    { "name": "tên bệnh/nguyên nhân", "confidence": 0-100, "reason": "lý do" }
  ],
  "observations": ["quan sát 1", "quan sát 2"],
  "recommendations": ["khuyến nghị 1", "khuyến nghị 2"],
  "preventionTips": ["mẹo phòng bệnh 1", "mẹo phòng bệnh 2"],
  "whenToAskExpert": "mô tả khi nào cần gọi chuyên gia",
  "disclaimer": "Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp."
}`;
};

// ─── Call one Gemini model (no retry) ─────────────────────────────────────────

const callGeminiModel = async (ai, modelName, prompt, base64Image, mimeType) => {
  console.log(`[aiDiagnosisService] Calling model: ${modelName}`);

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
  });

  const rawText = response.text ?? '';
  const parsed = extractJsonFromText(rawText);

  if (!parsed.disclaimer) parsed.disclaimer = DISCLAIMER;
  if (!['low', 'medium', 'high'].includes(parsed.severity)) parsed.severity = 'medium';

  return { parsed, rawText };
};

// ─── Call with retry ──────────────────────────────────────────────────────────

const callWithRetry = async (
  ai,
  modelName,
  prompt,
  base64Image,
  mimeType,
  maxRetries = 2,
  delayMs = 1800
) => {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      const result = await callGeminiModel(ai, modelName, prompt, base64Image, mimeType);
      return result;
    } catch (err) {
      lastError = err;
      const code = err.status ?? err.code ?? err.httpStatus;
      const isRetryable = RETRYABLE_CODES.some(
        (c) => String(code) === String(c) || (err.message && err.message.includes(String(c)))
      );

      if (isRetryable && attempt <= maxRetries) {
        console.warn(
          `[aiDiagnosisService] Model ${modelName} error (attempt ${attempt}/${maxRetries + 1}), retrying in ${delayMs}ms... [${String(code || err.message).slice(0, 60)}]`
        );
        await sleep(delayMs);
      } else {
        // Non-retryable or last attempt — break immediately
        break;
      }
    }
  }

  throw lastError;
};

// ─── Main Service Function ─────────────────────────────────────────────────────

/**
 * Phân tích bệnh cây trồng qua ảnh Cloudinary bằng Gemini Vision.
 * - Retry tối đa 2 lần với model chính.
 * - Nếu vẫn lỗi, thử model dự phòng 1 lần.
 * - Nếu cả hai đều lỗi, fallback sang rule-based.
 */
export const analyzePlantDiseaseWithGemini = async ({
  imageUrl,
  cropType,
  symptomDescription,
  weatherContext,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || !imageUrl) {
    const reason = !apiKey ? 'GEMINI_API_KEY not set' : 'No image URL provided';
    console.warn(`[aiDiagnosisService] Skipping Gemini: ${reason}`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.0-flash';

  // Tải ảnh một lần, dùng chung cho cả primary & fallback
  let base64Image, mimeType;
  try {
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      throw new Error(`Cannot fetch image: HTTP ${imageResponse.status}`);
    }
    const imageBuffer = await imageResponse.arrayBuffer();
    base64Image = Buffer.from(imageBuffer).toString('base64');

    const urlLower = imageUrl.toLowerCase();
    mimeType = 'image/jpeg';
    if (urlLower.includes('.png')) mimeType = 'image/png';
    else if (urlLower.includes('.webp')) mimeType = 'image/webp';
  } catch (fetchErr) {
    console.error(`[aiDiagnosisService] Image fetch failed: ${fetchErr.message}`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(cropType, symptomDescription, weatherContext);

  // ── Thử model chính (với retry) ────────────────────────────────────────────
  try {
    const { parsed, rawText } = await callWithRetry(
      ai, primaryModel, prompt, base64Image, mimeType, 2, 1800
    );
    console.log(`[aiDiagnosisService] Success with primary model: ${primaryModel}`);
    return {
      result: parsed,
      source: 'ai-vision',
      aiModel: primaryModel,
      rawAiResponse: { rawText },
    };
  } catch (primaryErr) {
    console.warn(
      `[aiDiagnosisService] Primary model (${primaryModel}) exhausted all retries. Trying fallback model (${fallbackModel})...`
    );
  }

  // ── Thử model dự phòng (1 lần, không retry) ───────────────────────────────
  if (fallbackModel !== primaryModel) {
    try {
      const { parsed, rawText } = await callWithRetry(
        ai, fallbackModel, prompt, base64Image, mimeType, 1, 1500
      );
      console.log(`[aiDiagnosisService] Success with fallback model: ${fallbackModel}`);
      return {
        result: parsed,
        source: 'ai-vision',
        aiModel: fallbackModel,
        rawAiResponse: { rawText },
      };
    } catch (fallbackErr) {
      console.warn(
        `[aiDiagnosisService] Fallback model (${fallbackModel}) also failed. Using rule-based fallback.`
      );
    }
  }

  // ── Cả hai model đều thất bại → rule-based ────────────────────────────────
  console.error('[aiDiagnosisService] All Gemini models failed. Returning rule-based result.');
  return {
    result: ruleBasedFallback(cropType, symptomDescription),
    source: 'rule-based-fallback',
    aiModel: null,
    rawAiResponse: null,
  };
};

export { ruleBasedFallback };
