import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import { getWeatherData, geocodeLocation } from '../services/weatherService.js';

export const getWeatherByArea = async (req, res) => {
  try {
    const { areaId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(areaId)) {
      return res.status(400).json({ success: false, message: "ID khu canh tác không hợp lệ." });
    }
    
    const area = await CultivationArea.findOne({ _id: areaId, user: req.user._id });
    if (!area) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khu canh tác." });
    }

    let lat = null;
    let lon = null;
    let warning = null;

    if (area.latitude != null && area.longitude != null) {
      lat = area.latitude;
      lon = area.longitude;
    } else if (area.coordinates && area.coordinates.lat != null && area.coordinates.lng != null) {
      lat = area.coordinates.lat;
      lon = area.coordinates.lng;
    } else if (area.location) {
      const geo = await geocodeLocation(area.location);
      if (geo) {
        lat = geo.lat;
        lon = geo.lon;
      } else {
        warning = "Không tìm thấy tọa độ cho địa điểm này. Vui lòng cập nhật tọa độ chính xác.";
        lat = 11.31; // fallback
        lon = 106.08;
      }
    } else {
      lat = 11.31; // fallback
      lon = 106.08;
      warning = "Khu canh tác chưa có tọa độ, hệ thống đang dùng tọa độ mặc định.";
    }

    const weatherData = await getWeatherData(lat, lon);
    const { current, forecast } = weatherData;

    // --- Parse Current Weather ---
    const temp = Math.round(current.main?.temp ?? 0);
    const feelsLike = Math.round(current.main?.feels_like ?? 0);
    const humidity = current.main?.humidity ?? 0;
    const windSpeed = Math.round((current.wind?.speed || 0) * 3.6); // km/h
    
    const rainProbability = forecast?.list && forecast.list.length > 0 ? Math.round((forecast.list[0].pop || 0) * 100) : 0;
    
    const condition = current.weather?.[0]?.description || "Không rõ";
    const weatherCode = current.weather?.[0]?.id || 0;
    const observedAt = new Date(current.dt * 1000).toISOString();
    const icon = current.weather?.[0]?.icon || null;

    // --- Parse Hourly (actually 3-hour chunks from API) ---
    const hourly = [];
    if (forecast && Array.isArray(forecast.list)) {
      const limitedList = forecast.list.slice(0, 8); // Next 24 hours
      limitedList.forEach(item => {
        hourly.push({
          time: new Date(item.dt * 1000).toISOString(),
          temperature: Math.round(item.main?.temp ?? temp),
          rainProbability: Math.round((item.pop || 0) * 100),
          condition: item.weather?.[0]?.description || "Không rõ",
          icon: item.weather?.[0]?.icon || null
        });
      });
    }

    // --- Parse Daily ---
    const dailyForecastMap = new Map();
    const todayStr = new Date().toISOString().split('T')[0];

    if (forecast && Array.isArray(forecast.list)) {
      forecast.list.forEach(item => {
        const dateStr = item.dt_txt?.split(' ')[0]; // YYYY-MM-DD
        if (!dateStr) return;
        
        if (!dailyForecastMap.has(dateStr)) {
          dailyForecastMap.set(dateStr, {
            date: dateStr,
            label: dateStr === todayStr ? "Hôm nay" : dateStr.split('-').slice(1).reverse().join('/'),
            condition: item.weather?.[0]?.description || "Không rõ",
            tempMin: item.main?.temp_min ?? temp,
            tempMax: item.main?.temp_max ?? temp,
            rainProbability: item.pop || 0,
            icon: item.weather?.[0]?.icon || null,
            humidity: item.main?.humidity || 0
          });
        } else {
          const dayData = dailyForecastMap.get(dateStr);
          dayData.tempMin = Math.min(dayData.tempMin, item.main?.temp_min ?? dayData.tempMin);
          dayData.tempMax = Math.max(dayData.tempMax, item.main?.temp_max ?? dayData.tempMax);
          dayData.rainProbability = Math.max(dayData.rainProbability, item.pop || 0);
          dayData.humidity = Math.max(dayData.humidity, item.main?.humidity || 0);
        }
      });
    }

    const daily = Array.from(dailyForecastMap.values()).slice(0, 7).map(day => {
      let suggestion = "Thời tiết ổn định";
      const rc = Math.round((day.rainProbability || 0) * 100);
      if (rc >= 60) suggestion = "Tránh phun thuốc";
      else if (rc < 40 && day.tempMax < 34) suggestion = "Có thể bón phân";
      else if (day.tempMax >= 34) suggestion = "Tưới sáng sớm";
      else if (day.humidity >= 75) suggestion = "Theo dõi sâu bệnh";
      else suggestion = "Thích hợp chăm sóc cây";

      return {
        date: day.date,
        label: day.label,
        condition: day.condition,
        tempMin: Math.round(day.tempMin),
        tempMax: Math.round(day.tempMax),
        rainProbability: rc,
        icon: day.icon,
        suggestion
      };
    });

    // --- Advisories ---
    const advisories = [];
    if (rainProbability >= 60) {
      advisories.push({
        level: "high",
        type: "rain",
        title: "Tránh phun thuốc trong hôm nay",
        description: "Khả năng mưa cao, thuốc dễ bị rửa trôi và giảm hiệu quả."
      });
    }
    if (humidity >= 75) {
      advisories.push({
        level: "medium",
        type: "humidity",
        title: "Theo dõi sâu bệnh",
        description: "Độ ẩm cao dễ phát sinh nấm bệnh và sâu hại."
      });
    }
    if (temp >= 34) {
      advisories.push({
        level: "medium",
        type: "temperature",
        title: "Tưới vào sáng sớm hoặc chiều mát",
        description: "Nhiệt độ cao, tránh tưới vào giữa trưa."
      });
    }
    if (windSpeed >= 20) {
      advisories.push({
        level: "high",
        type: "wind",
        title: "Không nên phun thuốc khi gió mạnh",
        description: "Gió mạnh dễ làm thuốc bay lệch khỏi khu vực cần xử lý."
      });
    }
    if (rainProbability < 40 && temp < 34) {
      advisories.push({
        level: "low",
        type: "favorable",
        title: "Thời tiết thuận lợi",
        description: "Thời tiết hiện tại thích hợp cho việc bón phân, làm cỏ hoặc chăm sóc cây."
      });
    }

    const now = new Date();
    const formattedDate = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}, ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth()+1).padStart(2, '0')}/${now.getFullYear()}`;

    // Return exact format requested
    res.json({
      success: true,
      data: {
        area: {
          _id: area._id,
          name: area.name,
          location: area.location,
          warning
        },
        current: {
          temperature: temp,
          feelsLike: feelsLike,
          humidity: humidity,
          windSpeed: windSpeed,
          rainProbability: rainProbability,
          condition: condition,
          weatherCode: weatherCode,
          icon: icon,
          observedAt: observedAt,
          sunrise: current.sys?.sunrise,
          sunset: current.sys?.sunset
        },
        hourly: hourly,
        daily: daily,
        advisories: advisories,
        updatedAt: formattedDate
      }
    });

  } catch (error) {
    console.error("[WeatherController] getWeatherByArea Error:", error.message);
    if (error.message === 'MISSING_API_KEY') {
      return res.status(500).json({ success: false, message: "Thiếu cấu hình OPENWEATHER_API_KEY." });
    }
    res.status(500).json({ success: false, message: "Không thể lấy dữ liệu thời tiết, vui lòng thử lại sau." });
  }
};

export const getWeatherOverview = async (req, res) => {
  try {
    const { cultivationAreaId } = req.query;
    let lat = req.query.lat ? parseFloat(req.query.lat) : undefined;
    let lon = req.query.lon ? parseFloat(req.query.lon) : undefined;
    let locationName = req.query.locationName || "Bến chò";
    let warning = undefined;
    let finalCultivationAreaId = undefined;

    if (cultivationAreaId) {
      if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
        return res.status(400).json({ success: false, message: "ID khu canh tác không hợp lệ." });
      }
      
      const area = await CultivationArea.findOne({ _id: cultivationAreaId, user: req.user._id });
      if (!area) {
        return res.status(404).json({ success: false, message: "Không tìm thấy khu canh tác." });
      }

      locationName = area.name;
      finalCultivationAreaId = area._id.toString();

      if (area.latitude != null && area.longitude != null) {
        lat = area.latitude;
        lon = area.longitude;
      } else if (area.coordinates && area.coordinates.lat != null && area.coordinates.lng != null) {
        lat = area.coordinates.lat;
        lon = area.coordinates.lng;
      } else {
        lat = 11.31;
        lon = 106.08;
        warning = "Khu canh tác chưa có tọa độ, hệ thống đang dùng tọa độ mặc định.";
      }
    } else {
      if (lat === undefined || lon === undefined) {
        lat = 11.31;
        lon = 106.08;
      }
    }

    const weatherData = await getWeatherData(lat, lon);
    const { current, forecast } = weatherData;

    // --- Parse Current Weather ---
    const temp = Math.round(current.main?.temp ?? 0);
    const feelsLike = Math.round(current.main?.feels_like ?? 0);
    const humidity = current.main?.humidity ?? 0;
    const pressure = current.main?.pressure ?? 0;
    const windSpeed = Math.round((current.wind?.speed || 0) * 3.6); // m/s to km/h
    
    // OpenWeatherMap 'current' doesn't explicitly return rain chance. Use 'pop' from the first forecast item, or default to 0.
    const rainChance = forecast?.list && forecast.list.length > 0 ? Math.round((forecast.list[0].pop || 0) * 100) : 0;
    
    const description = current.weather?.[0]?.description || "Không rõ";
    const icon = current.weather?.[0]?.icon || null;
    const sunrise = current.sys?.sunrise;
    const sunset = current.sys?.sunset;

    // --- Parse Forecast (group by day) ---
    const dailyForecastMap = new Map();
    const todayStr = new Date().toISOString().split('T')[0];

    if (forecast && Array.isArray(forecast.list)) {
      forecast.list.forEach(item => {
        const dateStr = item.dt_txt?.split(' ')[0]; // YYYY-MM-DD
        if (!dateStr) return;
        
        if (!dailyForecastMap.has(dateStr)) {
          dailyForecastMap.set(dateStr, {
            date: dateStr,
            label: dateStr === todayStr ? "Hôm nay" : dateStr.split('-').slice(1).reverse().join('/'), // DD/MM
            description: item.weather?.[0]?.description || "Không rõ",
            tempMin: item.main?.temp_min ?? temp,
            tempMax: item.main?.temp_max ?? temp,
            rainChance: item.pop || 0,
            humidity: item.main?.humidity || 0
          });
        } else {
          const dayData = dailyForecastMap.get(dateStr);
          dayData.tempMin = Math.min(dayData.tempMin, item.main?.temp_min ?? dayData.tempMin);
          dayData.tempMax = Math.max(dayData.tempMax, item.main?.temp_max ?? dayData.tempMax);
          dayData.rainChance = Math.max(dayData.rainChance, item.pop || 0);
          dayData.humidity = Math.max(dayData.humidity, item.main?.humidity || 0);
        }
      });
    }

    // Convert map to array and limit to 5 days
    const forecastDays = Array.from(dailyForecastMap.values()).slice(0, 5).map(day => {
      // Add suggestion for each day based on rules
      let suggestion = "Thời tiết ổn định";
      const rc = Math.round((day.rainChance || 0) * 100);
      if (rc >= 60) {
        suggestion = "Tránh phun thuốc";
      } else if (rc < 40 && day.tempMax < 34) {
        suggestion = "Có thể bón phân";
      } else if (day.tempMax >= 34) {
        suggestion = "Tưới sáng sớm";
      } else if (day.humidity >= 75) {
        suggestion = "Theo dõi sâu bệnh";
      } else {
        suggestion = "Thích hợp chăm sóc cây";
      }

      return {
        ...day,
        tempMin: Math.round(day.tempMin),
        tempMax: Math.round(day.tempMax),
        rainChance: rc,
        suggestion
      };
    });

    // --- Calculate rainRiskToday ---
    const forecastTodayRainChance = forecastDays.length > 0 ? forecastDays[0].rainChance : 0;
    const rainRiskToday = Math.max(rainChance, forecastTodayRainChance);

    // --- Generate Recommendations & Alerts based on rules ---
    const recommendations = [];
    const alerts = [];

    if (rainRiskToday >= 60) {
      recommendations.push({
        level: "high",
        title: "Tránh phun thuốc trong hôm nay",
        description: "Khả năng mưa cao, thuốc dễ bị rửa trôi và giảm hiệu quả."
      });
      alerts.push({
        level: "high",
        title: "Nguy cơ mưa cao",
        description: "Hạn chế bón phân và phun thuốc trước khi mưa."
      });
    }

    if (humidity >= 75) {
      recommendations.push({
        level: "medium",
        title: "Theo dõi sâu bệnh",
        description: "Độ ẩm cao dễ phát sinh nấm bệnh và sâu hại."
      });
    }

    if (temp >= 34) {
      recommendations.push({
        level: "medium",
        title: "Tưới vào sáng sớm hoặc chiều mát",
        description: "Nhiệt độ cao, tránh tưới vào giữa trưa."
      });
    }

    if (windSpeed >= 20) {
      recommendations.push({
        level: "high",
        title: "Không nên phun thuốc khi gió mạnh",
        description: "Gió mạnh dễ làm thuốc bay lệch khỏi khu vực cần xử lý."
      });
    }

    if (rainRiskToday < 40 && temp < 34) {
      recommendations.push({
        level: "low",
        title: "Có thể bón phân hoặc làm cỏ",
        description: "Thời tiết thuận lợi cho các hoạt động chăm sóc cây trồng."
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        level: "info",
        title: "Không có cảnh báo thời tiết đặc biệt.",
        description: "Thời tiết hiện tại tương đối ổn định."
      });
    }

    const now = new Date();
    const formattedDate = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}, ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth()+1).padStart(2, '0')}/${now.getFullYear()}`;

    // --- Format Response ---
    res.json({
      success: true,
      message: "Lấy dữ liệu thời tiết thành công.",
      data: {
        location: {
          name: locationName,
          lat: parseFloat(lat),
          lon: parseFloat(lon),
          ...(finalCultivationAreaId && { cultivationAreaId: finalCultivationAreaId }),
          ...(warning && { warning })
        },
        current: {
          temperature: temp,
          feelsLike: feelsLike,
          humidity: humidity,
          pressure: pressure,
          windSpeed: windSpeed,
          rainChance: rainChance,
          description: description,
          icon: icon,
          sunrise: sunrise,
          sunset: sunset
        },
        forecastDays: forecastDays,
        recommendations: recommendations,
        alerts: alerts,
        updatedAt: formattedDate
      }
    });

  } catch (error) {
    console.error("[WeatherController] Error:", error.message);
    if (error.message === 'MISSING_API_KEY') {
      return res.status(500).json({
        success: false,
        message: "Thiếu cấu hình OPENWEATHER_API_KEY."
      });
    }
    
    res.status(500).json({
      success: false,
      message: "Không thể lấy dữ liệu thời tiết, vui lòng thử lại sau."
    });
  }
};
