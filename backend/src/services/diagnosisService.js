export const ruleBasedDiagnosis = (cropType, symptomDescription, weatherContext = null) => {
  const disclaimer = 'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.';
  
  if (!symptomDescription || typeof symptomDescription !== 'string') {
    return {
      status: 'Cần thêm thông tin',
      severity: 'low',
      possibleCause: 'Chưa đủ dữ liệu để kết luận rõ',
      confidence: 60,
      disclaimer,
    };
  }

  const descLower = symptomDescription.toLowerCase();

  const highSeverityKeywords = ['sâu', 'cuốn lá', 'đục thân'];
  const mediumSeverityKeywords = ['vàng', 'đốm', 'nâu', 'nấm'];

  const hasHighKeywords = highSeverityKeywords.some(kw => descLower.includes(kw));
  const hasMediumKeywords = mediumSeverityKeywords.some(kw => descLower.includes(kw));

  if (hasHighKeywords) {
    return {
      status: 'Có dấu hiệu sâu hại',
      severity: 'high',
      possibleCause: 'Sâu hại cây trồng',
      confidence: 76,
      disclaimer,
    };
  }

  if (hasMediumKeywords) {
    return {
      status: 'Có dấu hiệu cần chú ý',
      severity: 'medium',
      possibleCause: 'Nấm lá / sâu bệnh do độ ẩm cao',
      confidence: 82,
      disclaimer,
    };
  }

  return {
    status: 'Cần thêm thông tin',
    severity: 'low',
    possibleCause: 'Chưa đủ dữ liệu để kết luận rõ',
    confidence: 60,
    disclaimer,
  };
};
