/**
 * Weather Advisory & Rules Engine
 * Phân tích dữ liệu khí tượng và đưa ra khuyến cáo canh tác thiết thực cho hộ nông dân
 */

/**
 * Phân tích và tạo danh sách khuyến cáo canh tác dựa trên thông số thời tiết
 * @param {Object} current - Dữ liệu thời tiết hiện tại
 * @param {Array} forecastDays - Dữ liệu dự báo các ngày tới
 * @returns {Object} { riskLevel: 'low'|'medium'|'high', advisories: Array, alerts: Array }
 */
export const generateAdvisories = (current = {}, forecastDays = []) => {
  const temp = Math.round(current.temperature ?? current.temp ?? 28);
  const feelsLike = Math.round(current.feelsLike ?? current.feels_like ?? temp);
  const humidity = current.humidity ?? 70;
  const windSpeed = current.windSpeed ?? 10; // km/h
  
  // Xác suất mưa cao nhất hôm nay (lấy max giữa hiện tại và ngày 0)
  const currentRainProb = current.rainProbability ?? current.rainChance ?? 0;
  const todayForecastRainProb = forecastDays?.[0]?.rainProbability ?? forecastDays?.[0]?.rainChance ?? 0;
  const rainProbability = Math.max(currentRainProb, todayForecastRainProb);
  const rainAmount = current.rainAmount ?? forecastDays?.[0]?.rainAmount ?? 0;
  const hasRainRisk = rainProbability >= 60 || rainAmount >= 15;
  const hasHeatRisk = temp >= 35 || feelsLike >= 38;
  const hasWindRisk = windSpeed >= 20;

  const advisories = [];

  // 1. Quy tắc Mưa lớn / Nguy cơ ngập úng
  if (hasRainRisk) {
    const isHeavy = rainProbability >= 80 || rainAmount >= 30;
    advisories.push({
      level: 'high',
      type: 'rain',
      category: 'spray',
      title: isHeavy ? 'Cảnh báo mưa to - Nguy cơ ngập úng & rửa trôi' : 'Tránh phun thuốc BVTV và bón phân hôm nay',
      description: `Xác suất mưa ${rainProbability}%, lượng mưa ${rainAmount} mm. Tuyệt đối không phun thuốc bảo vệ thực vật hoặc bón phân đạm/kali để tránh bị nước mưa rửa trôi gây lãng phí và ô nhiễm. Cần khơi thông mương rãnh thoát nước quanh vườn.`,
      actions: [
        'Tạm hoãn kế hoạch phun thuốc trừ sâu / diệt cỏ',
        'Không bón phân lót hoặc bón thúc trước khi mưa',
        'Kiểm tra và khơi thông rãnh thoát nước chống ngập úng gốc cây'
      ]
    });

  }

  // 2. Quy tắc Nắng nóng gay gắt / Khô hạn
  if (hasHeatRisk) {
    advisories.push({
      level: 'high',
      type: 'temperature',
      category: 'irrigation',
      title: 'Nhiệt độ cao gay gắt - Tưới nước hợp lý chống sốc nhiệt',
      description: `Nhiệt độ lên đến ${temp}°C (cảm giác như ${feelsLike}°C). Nước bốc hơi rất nhanh. Chỉ nên tưới nước đẫm vào sáng sớm (6h - 8h) hoặc chiều mát (sau 17h). Tuyệt đối tránh tưới đẫm vào giữa trưa vì dễ làm luộc lá và sốc nhiệt cho bộ rễ.`,
      actions: [
        'Tưới nước vào sáng sớm hoặc chiều mát',
        'Ủ gốc bằng rơm rạ, lá khô để duy trì độ ẩm cho đất',
        'Che bạt lưới lan giảm nắng cho cây con mới trồng'
      ]
    });

  } else if (temp >= 33) {
    advisories.push({
      level: 'medium',
      type: 'temperature',
      category: 'irrigation',
      title: 'Thời tiết nắng ráo - Tưới ẩm vừa đủ',
      description: `Nhiệt độ ấm ${temp}°C. Đảm bảo tưới đủ ẩm cho cây trồng, ưu tiên tưới buổi sáng để cây hấp thụ tốt cả ngày.`,
      actions: [
        'Tưới nước vào sáng sớm hoặc chiều mát',
        'Kiểm tra độ ẩm tầng đất mặt trước khi tưới'
      ]
    });
  }

  // 3. Quy tắc Độ ẩm không khí cao / Nguy cơ nấm bệnh
  if (humidity >= 80) {
    const isVeryHigh = humidity >= 90;
    advisories.push({
      level: isVeryHigh ? 'high' : 'medium',
      type: 'humidity',
      category: 'disease',
      title: 'Độ ẩm không khí cao - Nguy cơ nấm bệnh bùng phát',
      description: `Độ ẩm không khí đạt ${humidity}%. Đây là môi trường lý tưởng cho nấm bệnh (thán thư, đốm lá, nấm hồng, xì mủ) và rầy mềm phát triển. Cần thăm vườn thường xuyên, kiểm tra kỹ mặt dưới lá non và tán cây rậm rạp.`,
      actions: [
        'Kiểm tra kỹ lá non, chồi non và gốc cây để phát hiện sớm vết bệnh',
        'Tỉa bỏ cành khô, cành vô hiệu tạo độ thông thoáng trong vườn',
        'Chuẩn bị chế phẩm sinh học hoặc thuốc trừ nấm gốc đồng khi cần thiết'
      ]
    });
  }

  // 4. Quy tắc Gió mạnh
  if (hasWindRisk) {
    const isVeryStrong = windSpeed >= 35;
    advisories.push({
      level: isVeryStrong ? 'high' : 'medium',
      type: 'wind',
      category: 'spray',
      title: isVeryStrong ? 'Gió giật mạnh - Chống đỡ cây trồng & không phun xịt' : 'Gió to - Hạn chế phun xịt thuốc BVTV',
      description: `Tốc độ gió đạt ${windSpeed} km/h. Gió mạnh làm giọt thuốc phun bay tạt tán, không bám dính vào mặt lá và dễ gây bay thuốc sang khu dân cư lân cận. Với vườn cây ăn trái đang nuôi trái non (sầu riêng, mít), cần kiểm tra cọc chống.`,
      actions: [
        'Dừng các hoạt động phun xịt thuốc BVTV dạng sương mù',
        'Kiểm tra và gia cố cọc chống cho cây thân yếu hoặc đang mang trái',
        'Buộc giằng các giàn leo (bầu, bí, dưa)'
      ]
    });
  }

  // 5. Quy tắc Thời tiết thuận lợi
  if (!hasRainRisk && !hasHeatRisk && rainProbability < 40 && temp >= 22 && temp < 34 && !hasWindRisk) {
    advisories.push({
      level: 'low',
      type: 'favorable',
      category: 'general',
      title: 'Thời tiết thuận lợi cho các hoạt động canh tác',
      description: 'Điều kiện thời tiết hôm nay rất ôn hòa và ổn định. Thích hợp cho việc bón phân đón đọt/nuôi củ, làm cỏ, bấm ngọn, tỉa tán hoặc thu hoạch nông sản.',
      actions: [
        'Tiến hành bón phân theo chu kỳ sinh trưởng của cây',
        'Làm cỏ dại xung quanh bồn gốc cây',
        'Thu hoạch nông sản trong điều kiện khô ráo, giữ chất lượng tốt'
      ]
    });
  }

  // Tính toán mức rủi ro tổng hợp (Overall Risk Level)
  let riskLevel = 'low';
  if (advisories.some(a => a.level === 'high')) {
    riskLevel = 'high';
  } else if (advisories.some(a => a.level === 'medium')) {
    riskLevel = 'medium';
  }

  // Build alerts from the same risk advisories; keep every warning and its priority.
  const alertTitles = {
    rain: 'Cảnh báo mưa lớn',
    temperature: hasHeatRisk ? 'Cảnh báo nắng nóng' : null,
  };
  const alerts = advisories
    .filter(advisory => advisory.level === 'high' || advisory.level === 'medium')
    .map(advisory => ({
      level: advisory.level,
      title: alertTitles[advisory.type] || advisory.title,
      description: advisory.description,
    }));

  // Nếu không có cảnh báo nào, thêm thông báo thời tiết ổn định
  if (alerts.length === 0) {
    alerts.push({
      level: 'info',
      title: 'Thời tiết ổn định',
      description: 'Không có hiện tượng thời tiết cực đoan trong hôm nay.'
    });
  }

  return {
    riskLevel,
    advisories,
    alerts
  };
};

/**
 * Tạo gợi ý canh tác 1 dòng cho từng ngày dự báo
 * @param {Object} day - Dữ liệu thời tiết của 1 ngày
 * @returns {string} Gợi ý ngắn gọn
 */
export const getDailyFarmingSuggestion = (day = {}) => {
  const rainProb = day.rainProbability ?? day.rainChance ?? 0;
  const tempMax = day.tempMax ?? 30;
  const humidity = day.humidity ?? 70;
  const windSpeed = day.windSpeed ?? 10;

  if (rainProb >= 60) return 'Khả năng mưa cao - Tránh phun thuốc';
  if (tempMax >= 35) return 'Nắng gắt - Tưới sáng sớm/chiều mát';
  if (humidity >= 85) return 'Độ ẩm cao - Theo dõi nấm bệnh';
  if (windSpeed >= 20) return 'Gió mạnh - Hạn chế phun xịt';
  if (rainProb <= 30 && tempMax <= 33) return 'Thời tiết thuận lợi - Có thể bón phân';
  return 'Thời tiết ổn định - Chăm sóc bình thường';
};
