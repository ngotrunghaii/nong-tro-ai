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
