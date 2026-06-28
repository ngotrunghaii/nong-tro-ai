import { GoogleGenAI } from '@google/genai';

const DISCLAIMER =
  'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.';

// Lỗi từ Gemini báo model bị quá tải — chuyển sang model khác ngay
const OVERLOAD_CODES = [429, 500, 503, 504];

// Timeout tổng cho toàn bộ AI Vision (ms)
const AI_TOTAL_TIMEOUT_MS = 15000;

// ─── AI Unavailable Fallback ───────────────────────────────────────────────────

const aiUnavailableFallback = () => {
  return {
    status: 'AI Vision tạm thời không khả dụng',
    severity: 'low',
    mainDiagnosis: 'Chưa thể chẩn đoán từ ảnh',
    possibleCause:
      'Hệ thống AI Vision đang quá tải hoặc không phản hồi, không nên đưa ra kết luận dựa trên dự phòng.',
    confidence: 0,
    diseaseCandidates: [],
    observations: ['Chưa có kết quả phân tích hình ảnh từ AI Vision.'],
    recommendations: [
      'Thử phân tích lại sau vài phút.',
      'Chụp ảnh rõ hơn ở vùng lá/thân/quả bị bệnh.',
      'Bổ sung mô tả triệu chứng như màu lá, đốm bệnh, sâu hại, thời gian xuất hiện.',
      'Liên hệ kỹ thuật viên nếu cây bệnh lan nhanh.',
    ],
    preventionTips: [],
    whenToAskExpert:
      'Nếu cây héo nhanh, bệnh lan rộng hoặc ảnh hưởng năng suất, nên hỏi kỹ thuật viên nông nghiệp.',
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

// ─── Build Gemini Prompt (strict precision) ───────────────────────────────────

const buildPrompt = (cropType, symptomDescription, weatherContext, areaContext, imageCount = 1) => {
  const weatherInfo = weatherContext ? `\nThời tiết: ${JSON.stringify(weatherContext)}` : '';
  const areaInfo = areaContext ? `\nKhu canh tác: ${areaContext}` : '';
  const symptomWarning = !symptomDescription 
    ? `\nLƯU Ý: Người dùng không cung cấp mô tả triệu chứng, hãy cực kỳ cẩn trọng khi phân tích ảnh.` 
    : '';
  const imageNote = imageCount > 1 
    ? `\nLƯU Ý: Người dùng đã cung cấp ${imageCount} ảnh của cùng một cây/khu vực (ảnh toàn cây, cận cảnh vùng bệnh, mặt dưới lá...). Hãy tổng hợp và so sánh các ảnh để phân tích chính xác hơn.` 
    : '';

  return `Bạn là trợ lý AI hỗ trợ nông nghiệp cho nông dân Việt Nam. Hãy phân tích ảnh cây trồng một cách thận trọng.

Dữ liệu đầu vào:
- Cây trồng: ${cropType}${areaInfo}${
    symptomDescription ? `\n- Triệu chứng: "${symptomDescription}"` : ''
  }${weatherInfo}${symptomWarning}${imageNote}

Quy tắc bắt buộc:
1. KHÔNG đoán bừa. Nếu ảnh mờ, không thấy rõ bệnh, hoặc không đủ dữ liệu, hãy trả về mainDiagnosis = "Không đủ dữ liệu để kết luận" và confidence <= 40.
2. KHÔNG khẳng định tuyệt đối. Chỉ đưa ra nhận định có cơ sở.
3. Nếu có đủ dữ liệu, BẮT BUỘC đưa ra 3 khả năng bệnh nghi ngờ (diseaseCandidates) và nêu lý do vì sao nghi bệnh đó.
4. Ưu tiên an toàn, đưa ra giải pháp xử lý ban đầu. KHÔNG khuyến cáo thuốc hóa học cụ thể nếu không chắc chắn.
5. Nếu cần thêm dữ liệu, yêu cầu rõ trong recommendations.

Trả về DUY NHẤT JSON thuần (không markdown, không text ngoài JSON):
{
  "status": "Mô tả ngắn gọn trạng thái",
  "severity": "low|medium|high",
  "mainDiagnosis": "Chẩn đoán chính hoặc 'Không đủ dữ liệu để kết luận'",
  "possibleCause": "Nguyên nhân có thể",
  "confidence": 0-100,
  "diseaseCandidates": [{"name":"Tên bệnh","confidence":0,"reason":"Lý do ngắn"}],
  "observations": ["Các quan sát thực tế (tối đa 4)"],
  "recommendations": ["Khuyến nghị xử lý (tối đa 4)"],
  "preventionTips": ["Mẹo phòng ngừa (tối đa 3)"],
  "whenToAskExpert": "Khi nào cần gọi chuyên gia",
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

// ─── Call one Gemini model (single attempt) ───────────────────────────────────

const callGeminiOnce = async (ai, modelName, prompt, images) => {
  console.log(`[aiDiagnosis] Calling: ${modelName} with ${images.length} images`);

  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      {
        parts: [
          { text: prompt },
          ...images.map(img => ({ inlineData: { mimeType: img.mimeType, data: img.data } }))
        ],
      },
    ],
    // Tắt thinking để giảm latency cho flash models, giới hạn tokens
    config: {
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: 1000,
    },
  });

  const rawText = response.text ?? '';
  const parsed = extractJsonFromText(rawText);

  if (!parsed.disclaimer) parsed.disclaimer = DISCLAIMER;
  if (!['low', 'medium', 'high'].includes(parsed.severity)) parsed.severity = 'medium';

  // Giới hạn độ dài mảng
  if (Array.isArray(parsed.recommendations)) parsed.recommendations = parsed.recommendations.slice(0, 4);
  if (Array.isArray(parsed.diseaseCandidates)) parsed.diseaseCandidates = parsed.diseaseCandidates.slice(0, 3);
  if (Array.isArray(parsed.observations)) parsed.observations = parsed.observations.slice(0, 4);
  if (Array.isArray(parsed.preventionTips)) parsed.preventionTips = parsed.preventionTips.slice(0, 3);

  return { parsed, rawText };
};

// ─── Try models with total timeout ────────────────────────────────────────────

const tryModelsWithTimeout = (ai, models, prompt, images) => {
  return new Promise((resolve, reject) => {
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
        const result = await callGeminiOnce(ai, modelName, prompt, images);
        clearTimeout(timeoutHandle);
        resolve({ ...result, modelName });
      } catch (err) {
        const overloaded = isOverloadError(err);
        const errCode = err.status ?? err.statusCode ?? 'unknown';
        console.warn(
          `[aiDiagnosis] ${modelName} failed [${errCode}]${overloaded ? ' (overloaded)' : ''}.${index + 1 < models.length ? ' Switching to next model...' : ' No more models.'}`
        );
        await tryNext(index + 1);
      }
    };

    tryNext(0);
  });
};

// ─── Main Service Function ─────────────────────────────────────────────────────

export const analyzePlantDiseaseWithGemini = async ({
  imageUrl, // backward compatibility
  imageUrls = [],
  cropType,
  symptomDescription,
  weatherContext,
  cultivationAreaName, // Thêm area context
}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  
  const urlsToProcess = imageUrls.length > 0 ? imageUrls : (imageUrl ? [imageUrl] : []);

  if (!apiKey || urlsToProcess.length === 0) {
    const reason = !apiKey ? 'GEMINI_API_KEY not set' : 'No images provided';
    console.warn(`[aiDiagnosis] Skipping Gemini: ${reason}`);
    return {
      result: aiUnavailableFallback(),
      source: 'ai-unavailable',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash';
  const modelsToTry = [...new Set([primaryModel, fallbackModel])];

  let imagesData = [];
  let totalContentLength = 0;

  try {
    imagesData = await Promise.all(urlsToProcess.map(async (url) => {
      const imageResponse = await fetch(url);
      if (!imageResponse.ok) throw new Error(`Image fetch HTTP ${imageResponse.status}`);
      
      const contentLength = Number(imageResponse.headers.get('content-length') || 0);
      totalContentLength += contentLength;
      
      const imageBuffer = await imageResponse.arrayBuffer();
      const base64Image = Buffer.from(imageBuffer).toString('base64');

      const urlLower = url.toLowerCase();
      let mimeType = 'image/jpeg';
      if (urlLower.includes('.png')) mimeType = 'image/png';
      else if (urlLower.includes('.webp')) mimeType = 'image/webp';
      
      return { mimeType, data: base64Image, contentLength };
    }));
  } catch (fetchErr) {
    console.error(`[aiDiagnosis] Image fetch failed: ${fetchErr.message}`);
    return {
      result: aiUnavailableFallback(),
      source: 'ai-unavailable',
      aiModel: null,
      rawAiResponse: null,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(cropType, symptomDescription, weatherContext, cultivationAreaName, imagesData.length);

  try {
    const { parsed, rawText, modelName } = await tryModelsWithTimeout(
      ai, modelsToTry, prompt, imagesData
    );

    // Validate the AI response strictness
    // Nếu ảnh quá nhẹ (tổng dung lượng các ảnh), confidence cũng có thể bị giảm
    if (totalContentLength > 0 && totalContentLength < 10240) { // < 10KB tổng
      parsed.confidence = Math.min(parsed.confidence, 40);
      parsed.mainDiagnosis = parsed.mainDiagnosis || "Không đủ dữ liệu để kết luận";
    }

    const hasCandidates = parsed.diseaseCandidates && parsed.diseaseCandidates.length > 0;
    const hasObservations = parsed.observations && parsed.observations.length > 0;

    if (parsed.confidence > 0 && parsed.mainDiagnosis && (hasCandidates || hasObservations)) {
      console.log(`[aiDiagnosis] Success with model: ${modelName}`);
      return {
        result: parsed,
        source: 'ai-vision',
        aiModel: modelName,
        rawAiResponse: { rawText },
      };
    } else {
      console.warn(`[aiDiagnosis] Model returned vague data. Marking as unavailable.`);
      return {
        result: aiUnavailableFallback(),
        source: 'ai-unavailable',
        aiModel: modelName,
        rawAiResponse: { rawText },
      };
    }
  } catch (err) {
    const reason = err.message === 'AI_TIMEOUT' ? 'timeout (12s)' : 'all models failed';
    console.error(`[aiDiagnosis] AI Vision unavailable (${reason}). Returning ai-unavailable fallback.`);
    return {
      result: aiUnavailableFallback(),
      source: 'ai-unavailable',
      aiModel: null,
      rawAiResponse: null,
    };
  }
};

export { aiUnavailableFallback as ruleBasedFallback }; // Export alias in case it's used elsewhere, but ideally just remove it

// ─── Health Check Function ───────────────────────────────────────────────────

export const checkAiHealth = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { available: false, model: null, reason: 'GEMINI_API_KEY is missing' };
  }

  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const ai = new GoogleGenAI({ apiKey });

  try {
    const responsePromise = ai.models.generateContent({
      model: primaryModel,
      contents: "Chỉ trả về JSON thuần như sau: {\"ok\": true}",
      config: { maxOutputTokens: 50 }
    });

    // 5s timeout
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('TIMEOUT')), 5000)
    );

    await Promise.race([responsePromise, timeoutPromise]);
    
    return { available: true, model: primaryModel, message: 'AI Vision đang khả dụng.' };
  } catch (err) {
    return { 
      available: false, 
      model: primaryModel, 
      reason: 'AI Vision đang quá tải hoặc tạm thời không khả dụng.' 
    };
  }
};
