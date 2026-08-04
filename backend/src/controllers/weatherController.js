import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import { getWeatherData, geocodeLocation, searchLocations, POPULAR_LOCATIONS_LIST } from '../services/weatherService.js';
import { generateAdvisories, getDailyFarmingSuggestion } from '../services/weatherAdvisoryService.js';

/**
 * Endpoint chính: Lấy dự báo thời tiết & khuyến cáo canh tác toàn diện
 * GET /api/weather/forecast?lat=&lng=&province=&district=&location=&q=&cultivationAreaId=
 */
export const getWeatherForecast = async (req, res) => {
  try {
    const { cultivationAreaId, province, district, location: queryLocation, q } = req.query;
    let lat = req.query.lat ? parseFloat(req.query.lat) : undefined;
    let lon = (req.query.lng || req.query.lon) ? parseFloat(req.query.lng || req.query.lon) : undefined;
    
    let locationName = 'Khu vực canh tác';
    let areaProvince = province || null;
    let areaDistrict = district || null;
    let warning = null;
    let targetAreaId = null;
    let hasPreciseCoordinates = false;
    let selectedAreaName = null;
    let selectedAreaCrop = null;

    // 1. Trường hợp người dùng chọn KHU CANH TÁC
    if (cultivationAreaId) {
      if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
        return res.status(400).json({ success: false, message: 'Mã khu canh tác không hợp lệ.' });
      }

      const area = await CultivationArea.findOne({ _id: cultivationAreaId, user: req.user._id });
      if (!area) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin khu canh tác này.' });
      }

      selectedAreaName = area.name;
      selectedAreaCrop = area.cropType;
      locationName = area.name;
      if (area.location) {
        locationName = `${area.name} (${area.location})`;
      }
      targetAreaId = area._id.toString();

      if (area.latitude != null && area.longitude != null) {
        lat = area.latitude;
        lon = area.longitude;
        hasPreciseCoordinates = true;
      } else if (area.coordinates && area.coordinates.lat != null && area.coordinates.lng != null) {
        lat = area.coordinates.lat;
        lon = area.coordinates.lng;
        hasPreciseCoordinates = true;
      } else if (area.location) {
        const geo = await geocodeLocation(area.location);
        if (geo) {
          lat = geo.lat;
          lon = geo.lon;
        } else {
          lat = 11.31;
          lon = 106.08;
          warning = 'Khu canh tác này chưa có vị trí chính xác. Vui lòng cập nhật vị trí để dự báo thời tiết chính xác hơn.';
        }
      } else {
        lat = 11.31;
        lon = 106.08;
        warning = 'Khu canh tác này chưa có vị trí chính xác. Vui lòng cập nhật vị trí để dự báo thời tiết chính xác hơn.';
      }
    }
    // 2. Trường hợp người dùng dùng VỊ TRÍ HIỆN TẠI (GPS từ trình duyệt) hoặc ĐÃ CHỌN TỌA ĐỘ
    else if (lat !== undefined && lon !== undefined) {
      if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({ success: false, message: 'Không xác định được vị trí GPS hợp lệ.' });
      }
      locationName = queryLocation || 'Vị trí hiện tại của thiết bị (GPS)';
      hasPreciseCoordinates = true;
    }
    // 3. Trường hợp người dùng TÌM KIẾM hoặc CHỌN ĐỊA PHƯƠNG
    else if (q || queryLocation || province || district) {
      const searchTarget = q || queryLocation || [district, province].filter(Boolean).join(', ');
      const geo = await geocodeLocation(searchTarget);

      if (!geo) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy thời tiết cho khu vực này, vui lòng chọn địa điểm khác.'
        });
      }

      lat = geo.lat;
      lon = geo.lon;
      locationName = geo.name || searchTarget;
    }
    // 4. Mặc định: Lấy khu canh tác đầu tiên của người dùng hoặc Tây Ninh
    else {
      const firstArea = await CultivationArea.findOne({ user: req.user._id, status: 'active' }).sort({ createdAt: -1 });
      if (firstArea) {
        targetAreaId = firstArea._id.toString();
        locationName = firstArea.location ? `${firstArea.name} (${firstArea.location})` : firstArea.name;
        if (firstArea.latitude != null && firstArea.longitude != null) {
          lat = firstArea.latitude;
          lon = firstArea.longitude;
        } else if (firstArea.coordinates?.lat != null && firstArea.coordinates?.lng != null) {
          lat = firstArea.coordinates.lat;
          lon = firstArea.coordinates.lng;
        } else if (firstArea.location) {
          const geo = await geocodeLocation(firstArea.location);
          if (geo) {
            lat = geo.lat;
            lon = geo.lon;
          } else {
            lat = 11.31;
            lon = 106.08;
          }
        } else {
          lat = 11.31;
          lon = 106.08;
        }
      } else {
        lat = 11.31;
        lon = 106.08;
        locationName = 'Tây Ninh';
      }
    }

    // Lấy dữ liệu thời tiết (API thực hoặc Mock Fallback)
    const weatherData = await getWeatherData(lat, lon, locationName);
    const { current, forecast, dataSource, isFallback } = weatherData;

    // --- Parse Current ---
    const temp = Math.round(current.main?.temp ?? 0);
    const feelsLike = Math.round(current.main?.feels_like ?? temp);
    const humidity = current.main?.humidity ?? 0;
    const pressure = current.main?.pressure ?? 1010;
    const windSpeed = Math.round((current.wind?.speed || 0) * 3.6); // km/h
    const rainProbability = forecast?.list && forecast.list.length > 0 ? Math.round((forecast.list[0].pop || 0) * 100) : 0;
    const rainAmount = current.rain?.['1h'] || current.rain?.['3h'] || 0;
    const description = current.weather?.[0]?.description || 'Không rõ';
    const icon = current.weather?.[0]?.icon || null;
    const observedAt = new Date((current.dt || Math.floor(Date.now() / 1000)) * 1000).toISOString();
    const sunrise = current.sys?.sunrise;
    const sunset = current.sys?.sunset;

    // --- Parse Hourly (Next 24h) ---
    const hourly = [];
    if (forecast && Array.isArray(forecast.list)) {
      const limitedList = forecast.list.slice(0, 8);
      limitedList.forEach(item => {
        hourly.push({
          time: new Date(item.dt * 1000).toISOString(),
          temperature: Math.round(item.main?.temp ?? temp),
          rainProbability: Math.round((item.pop || 0) * 100),
          humidity: item.main?.humidity || humidity,
          description: item.weather?.[0]?.description || 'Không rõ',
          icon: item.weather?.[0]?.icon || null
        });
      });
    }

    // --- Parse Daily Forecast (5-7 days) ---
    const dailyForecastMap = new Map();
    const todayStr = new Date().toISOString().split('T')[0];
    const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

    if (forecast && Array.isArray(forecast.list)) {
      forecast.list.forEach(item => {
        const dateStr = item.dt_txt?.split(' ')[0];
        if (!dateStr) return;

        const itemDate = new Date(item.dt * 1000);
        const dayOfWeek = dayNames[itemDate.getDay()];
        const shortDate = `${String(itemDate.getDate()).padStart(2, '0')}/${String(itemDate.getMonth() + 1).padStart(2, '0')}`;

        if (!dailyForecastMap.has(dateStr)) {
          dailyForecastMap.set(dateStr, {
            date: dateStr,
            label: dateStr === todayStr ? 'Hôm nay' : `${dayOfWeek}, ${shortDate}`,
            description: item.weather?.[0]?.description || 'Không rõ',
            tempMin: item.main?.temp_min ?? temp,
            tempMax: item.main?.temp_max ?? temp,
            rainProbability: item.pop ? Math.round(item.pop * 100) : 0,
            humidity: item.main?.humidity || 0,
            windSpeed: Math.round((item.wind?.speed || 0) * 3.6),
            icon: item.weather?.[0]?.icon || null
          });
        } else {
          const dayData = dailyForecastMap.get(dateStr);
          dayData.tempMin = Math.min(dayData.tempMin, item.main?.temp_min ?? dayData.tempMin);
          dayData.tempMax = Math.max(dayData.tempMax, item.main?.temp_max ?? dayData.tempMax);
          dayData.rainProbability = Math.max(dayData.rainProbability, item.pop ? Math.round(item.pop * 100) : 0);
          dayData.humidity = Math.max(dayData.humidity, item.main?.humidity || 0);
        }
      });
    }

    const daily = Array.from(dailyForecastMap.values()).slice(0, 7).map(day => {
      return {
        ...day,
        tempMin: Math.round(day.tempMin),
        tempMax: Math.round(day.tempMax),
        farmingTip: getDailyFarmingSuggestion(day)
      };
    });

    // --- Generate Advisories & Alerts ---
    const currentForAdvisory = {
      temperature: temp,
      feelsLike: feelsLike,
      humidity: humidity,
      windSpeed: windSpeed,
      rainProbability: rainProbability,
      rainAmount: rainAmount
    };

    const { riskLevel, advisories, alerts } = generateAdvisories(currentForAdvisory, daily);

    const now = new Date();
    const formattedDate = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}, ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    // Chuẩn hóa response JSON không chứa thuật ngữ khó hiểu
    return res.json({
      success: true,
      message: 'Lấy dữ liệu thời tiết và khuyến cáo canh tác thành công.',
      data: {
        location: {
          name: locationName,
          province: areaProvince,
          district: areaDistrict,
          cultivationAreaId: targetAreaId,
          areaName: selectedAreaName,
          cropType: selectedAreaCrop,
          hasPreciseCoordinates,
          dataSource: dataSource || (isFallback ? 'mock' : 'live'),
          isFallback: !!isFallback,
          warning: warning
        },
        riskLevel,
        current: {
          temperature: temp,
          feelsLike: feelsLike,
          humidity: humidity,
          pressure: pressure,
          windSpeed: windSpeed,
          rainProbability: rainProbability,
          rainAmount: rainAmount,
          description: description,
          icon: icon,
          observedAt: observedAt,
          sunrise: sunrise,
          sunset: sunset
        },
        daily,
        hourly,
        advisories,
        alerts,
        updatedAt: formattedDate
      }
    });
  } catch (error) {
    console.error('[WeatherController] Error getting weather by area:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tải dữ liệu thời tiết',
      error: error.message
    });
  }
};

/**
 * Tìm kiếm danh sách địa danh gợi ý
 * GET /api/weather/geocode?q=...
 */
export const searchGeocodeLocations = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp từ khóa tìm kiếm.' });
    }

    const results = await searchLocations(q);
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('[WeatherController] Error searching locations:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tìm kiếm địa điểm',
      error: error.message
    });
  }
};

/**
 * Danh sách gợi ý các địa phương phổ biến
 * GET /api/weather/popular-locations
 */
export const getPopularLocations = async (req, res) => {
  return res.json({
    success: true,
    data: POPULAR_LOCATIONS_LIST
  });
};

/**
 * Tương thích ngược: Lấy thời tiết cho 1 khu canh tác cụ thể
 * GET /api/weather/area/:areaId
 */
export const getWeatherByArea = async (req, res) => {
  req.query.cultivationAreaId = req.params.areaId;
  return getWeatherForecast(req, res);
};

/**
 * Tương thích ngược: Lấy tổng quan thời tiết
 * GET /api/weather/overview
 */
export const getWeatherOverview = async (req, res) => {
  return getWeatherForecast(req, res);
};
