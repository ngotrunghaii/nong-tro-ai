// Contract from the diagnosis prompt. Validate before coercion, defaults or confidence adjustment.
export const validDiagnosisResult = result => {
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;
  const confidence = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
  const strings = (value, max) => Array.isArray(value) && value.length <= max && value.every(text);
  return object(result) && ['status', 'mainDiagnosis', 'possibleCause', 'whenToAskExpert', 'disclaimer'].every(key => text(result[key])) &&
    ['low', 'medium', 'high'].includes(result.severity) && confidence(result.confidence) &&
    Array.isArray(result.diseaseCandidates) && result.diseaseCandidates.length <= 3 &&
    result.diseaseCandidates.every(value => object(value) && text(value.name) && text(value.reason) && confidence(value.confidence)) &&
    strings(result.observations, 4) && strings(result.recommendations, 4) && strings(result.preventionTips, 3);
};

// Preserve the identity of corrupt historical records, but never render them as a successful diagnosis.
export const displayDiagnosis = value => {
  const item = value && typeof value === 'object' ? value : {};
  const text = value => typeof value === 'string' ? value : '';
  const image = value => value && typeof value.url === 'string' && /^https:\/\//.test(value.url) ? { url: value.url } : null;
  const valid = item.source === 'ai-vision' && validDiagnosisResult(item.result);
  return { _id: text(item._id), cropType: text(item.cropType), createdAt: text(item.createdAt),
    cultivationArea: item.cultivationArea && typeof item.cultivationArea.name === 'string' ? { name: item.cultivationArea.name } : null,
    source: valid ? 'ai-vision' : 'ai-unavailable', result: valid ? item.result : null,
    image: image(item.image), images: Array.isArray(item.images) ? item.images.map(image).filter(Boolean) : [],
  };
};
