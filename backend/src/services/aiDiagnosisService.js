import { GoogleGenAI } from '@google/genai';

const DISCLAIMER =
  'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.';

// ─── Rule-Based Fallback ───────────────────────────────────────────────────────

const ruleBasedFallback = (cropType, symptomDescription) => {
  const desc = (symptomDescription || '').toLowerCase();

  const highKeywords = ['sâu', 'cuốn lá', 'đục thân'];
  const mediumKeywords = ['vàng', 'đốm', 'nâu', 'nấm'];

  let result;

  if (highKeywords.some((kw) => desc.includes(kw))) {
    result = {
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
  } else if (mediumKeywords.some((kw) => desc.includes(kw))) {
    result = {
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
  } else {
    result = {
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
  }

  return result;
};

// ─── Extract JSON from Gemini Response ────────────────────────────────────────

const extractJsonFromText = (text) => {
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch (_) {
    // Try to extract JSON block from markdown fences
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }
    // Try to extract the first { ... } block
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

// ─── Main Service Function ─────────────────────────────────────────────────────

/**
 * Phân tích bệnh cây trồng qua ảnh Cloudinary bằng Gemini Vision.
 * Nếu Gemini không khả dụng, fallback sang rule-based.
 *
 * @param {Object} params
 * @param {string} params.imageUrl - URL ảnh trên Cloudinary
 * @param {string} params.cropType - Loại cây trồng
 * @param {string} [params.symptomDescription] - Mô tả triệu chứng
 * @param {Object} [params.weatherContext] - Thông tin thời tiết (optional)
 * @returns {Promise<{ result: Object, source: string, aiModel: string|null, rawAiResponse: Object|null }>}
 */
export const analyzePlantDiseaseWithGemini = async ({
  imageUrl,
  cropType,
  symptomDescription,
  weatherContext,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;

  // ─── Fallback nếu không có API key hoặc không có ảnh ──────────────────────
  if (!apiKey || !imageUrl) {
    const reason = !apiKey ? 'GEMINI_API_KEY not set' : 'No image URL provided';
    console.warn(`[aiDiagnosisService] Falling back to rule-based: ${reason}`);
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const modelName =
    process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Tải ảnh từ Cloudinary về dạng base64
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to fetch image from Cloudinary: ${imageResponse.status}`);
    }
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString('base64');

    // Xác định MIME type từ URL (mặc định jpeg)
    const urlLower = imageUrl.toLowerCase();
    let mimeType = 'image/jpeg';
    if (urlLower.includes('.png')) mimeType = 'image/png';
    else if (urlLower.includes('.webp')) mimeType = 'image/webp';

    const prompt = buildPrompt(cropType, symptomDescription, weatherContext);

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    const rawText = response.text ?? '';
    let parsed;

    try {
      parsed = extractJsonFromText(rawText);
    } catch (parseErr) {
      console.error('[aiDiagnosisService] Failed to parse Gemini response, falling back:', parseErr.message);
      return {
        result: ruleBasedFallback(cropType, symptomDescription),
        source: 'rule-based-fallback',
        aiModel: modelName,
        rawAiResponse: { rawText },
      };
    }

    // Normalize: đảm bảo disclaimer luôn có
    if (!parsed.disclaimer) {
      parsed.disclaimer = DISCLAIMER;
    }
    // Đảm bảo severity hợp lệ
    if (!['low', 'medium', 'high'].includes(parsed.severity)) {
      parsed.severity = 'medium';
    }

    return {
      result: parsed,
      source: 'ai-vision',
      aiModel: modelName,
      rawAiResponse: { rawText },
    };
  } catch (err) {
    // Không log message nếu có thể chứa key
    console.error('[aiDiagnosisService] Gemini call failed, falling back to rule-based.', err.message?.slice(0, 100));
    return {
      result: ruleBasedFallback(cropType, symptomDescription),
      source: 'rule-based-fallback',
      aiModel: modelName,
      rawAiResponse: null,
    };
  }
};

// Export rule-based riêng để controller dùng khi không có ảnh
export { ruleBasedFallback };
