import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import { getWeatherData, geocodeLocation, searchLocations, POPULAR_LOCATIONS_LIST } from '../services/weatherService.js';
import { generateAdvisories, getDailyFarmingSuggestion } from '../services/weatherAdvisoryService.js';
import { vietnamDateKey, formatVietnamDateTime } from '../utils/weatherTime.js';

const validCoordinates = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon)
  && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

// The location model permits 255 characters. Keep public query strings within that same bound.
const validateQuery = (query) => {
  const fields = ['cultivationAreaId', 'province', 'district', 'location', 'q', 'lat', 'lng', 'lon'];
  return Object.entries(query).every(([key, value]) => {
    if (fields.some(field => key.startsWith(field + '['))) return false;
    if (!fields.includes(key)) return true;
    return typeof value === 'string' && value.length <= 255 && value.trim() !== '';
  });
};

const respondWeather = async (req, res, areaId = null) => {
  try {
    if (!validateQuery(req.query)) {
      return res.status(400).json({ success: false, message: 'Thông tin vị trí không hợp lệ.' });
    }
    const { province, district, location: queryLocation, q } = req.query;
    const cultivationAreaId = areaId || req.query.cultivationAreaId;
    const hasLat = req.query.lat !== undefined;
    const hasLon = req.query.lng !== undefined || req.query.lon !== undefined;
    const parsedLat = hasLat ? Number(req.query.lat) : undefined;
    const parsedLon = hasLon ? Number(req.query.lng ?? req.query.lon) : undefined;
    if ((hasLat || hasLon) && (!hasLat || !hasLon || !validCoordinates(parsedLat, parsedLon))) {
      return res.status(400).json({ success: false, message: 'Không xác định được vị trí GPS hợp lệ.' });
    }

    let lat, lon, locationName = 'Tây Ninh', warning = null, area = null;
    let hasPreciseCoordinates = false;
    if (cultivationAreaId) {
      if (typeof cultivationAreaId !== 'string' || !mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
        return res.status(400).json({ success: false, message: 'Mã khu canh tác không hợp lệ.' });
      }
      area = await CultivationArea.findOne({
        _id: cultivationAreaId, user: req.user._id, archivedAt: null, status: { $ne: 'archived' },
      });
      if (!area) return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin khu canh tác này.' });
    } else if (hasLat) {
      lat = parsedLat; lon = parsedLon;
      hasPreciseCoordinates = true;
      locationName = queryLocation || 'Vị trí hiện tại của thiết bị (GPS)';
    } else if (q || queryLocation || province || district) {
      const searchTarget = q || queryLocation || [district, province].filter(Boolean).join(', ');
      const geo = await geocodeLocation(searchTarget);
      if (!geo || !validCoordinates(geo.lat, geo.lon)) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy thời tiết cho khu vực này, vui lòng chọn địa điểm khác.' });
      }
      lat = geo.lat; lon = geo.lon; locationName = geo.name || searchTarget;
    } else {
      area = await CultivationArea.findOne({ user: req.user._id, status: 'active', archivedAt: null }).sort({ createdAt: -1 });
    }

    if (area) {
      locationName = area.location ? area.name + ' (' + area.location + ')' : area.name;
      if (validCoordinates(area.latitude, area.longitude)) {
        lat = area.latitude; lon = area.longitude; hasPreciseCoordinates = true;
      } else if (validCoordinates(area.coordinates?.lat, area.coordinates?.lng)) {
        lat = area.coordinates.lat; lon = area.coordinates.lng; hasPreciseCoordinates = true;
      } else {
        const geo = area.location ? await geocodeLocation(area.location) : null;
        if (geo && validCoordinates(geo.lat, geo.lon)) { lat = geo.lat; lon = geo.lon; }
        else {
          lat = 11.31; lon = 106.08;
          locationName = 'Tây Ninh (vị trí mặc định)';
          warning = 'Khu canh tác này chưa có vị trí chính xác. Đang dùng vị trí mặc định Tây Ninh; vui lòng cập nhật vị trí.';
        }
      }
    }
    if (lat === undefined) { lat = 11.31; lon = 106.08; }

    const weatherData = await getWeatherData(lat, lon, locationName);
    const { current, forecast, dataSource, isFallback } = weatherData;
    const temp = Math.round(current.main.temp);
    const humidity = current.main.humidity;
    const feelsLike = Math.round(current.main.feels_like ?? temp);
    const windSpeed = Math.round(current.wind.speed * 3.6);
    const rainProbability = Math.round((forecast.list[0]?.pop ?? 0) * 100);
    const rainAmount = current.rain?.['1h'] ?? current.rain?.['3h'] ?? 0;
    const hourly = forecast.list.slice(0, 8).map(item => ({
      time: new Date(item.dt * 1000).toISOString(), temperature: Math.round(item.main.temp),
      rainProbability: Math.round((item.pop ?? 0) * 100), humidity: item.main.humidity,
      description: item.weather?.[0]?.description || 'Không rõ', icon: item.weather?.[0]?.icon || null,
    }));
    const today = vietnamDateKey(), dailyMap = new Map();
    const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    for (const item of forecast.list) {
      const date = vietnamDateKey(new Date(item.dt * 1000));
      const dateParts = date.split('-');
      const label = date === today ? 'Hôm nay'
        : dayNames[new Date(date + 'T00:00:00Z').getUTCDay()] + ', ' + dateParts[2] + '/' + dateParts[1];
      const next = {
        date, label, description: item.weather?.[0]?.description || 'Không rõ',
        tempMin: item.main.temp_min ?? item.main.temp, tempMax: item.main.temp_max ?? item.main.temp,
        rainProbability: Math.round((item.pop ?? 0) * 100), humidity: item.main.humidity,
        windSpeed: Math.round(item.wind.speed * 3.6), icon: item.weather?.[0]?.icon || null,
      };
      const day = dailyMap.get(date);
      if (!day) dailyMap.set(date, next);
      else {
        day.tempMin = Math.min(day.tempMin, next.tempMin); day.tempMax = Math.max(day.tempMax, next.tempMax);
        day.rainProbability = Math.max(day.rainProbability, next.rainProbability);
        day.humidity = Math.max(day.humidity, next.humidity); day.windSpeed = Math.max(day.windSpeed, next.windSpeed);
      }
    }
    const daily = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 7)
      .map(day => ({ ...day, tempMin: Math.round(day.tempMin), tempMax: Math.round(day.tempMax), farmingTip: getDailyFarmingSuggestion(day) }));
    const { riskLevel, advisories, alerts } = generateAdvisories({
      temperature: temp, feelsLike, humidity, windSpeed, rainProbability, rainAmount,
    }, daily);
    const sourceWarning = isFallback
      ? (dataSource === 'mixed'
        ? 'Thời tiết hiện tại từ nhà cung cấp; dự báo là dữ liệu mô phỏng do dịch vụ dự báo không khả dụng.'
        : 'Dữ liệu thời tiết và khuyến cáo đang mô phỏng, không phải quan trắc hoặc dự báo thực tế.')
      : null;
    return res.json({
      success: true, message: 'Lấy dữ liệu thời tiết và khuyến cáo canh tác thành công.',
      data: {
        location: {
          name: locationName, province: province || null, district: district || null,
          cultivationAreaId: area?._id.toString() || null, areaName: area?.name || null,
          cropType: area?.cropType || null, hasPreciseCoordinates, dataSource, isFallback,
          currentSource: weatherData.currentSource, forecastSource: weatherData.forecastSource,
          warning: [warning, sourceWarning].filter(Boolean).join(' ') || null,
        },
        riskLevel, current: {
          temperature: temp, feelsLike, humidity, pressure: current.main.pressure ?? null,
          windSpeed, rainProbability, rainAmount, description: current.weather?.[0]?.description || 'Không rõ',
          icon: current.weather?.[0]?.icon || null, observedAt: new Date(current.dt * 1000).toISOString(),
          sunrise: current.sys?.sunrise, sunset: current.sys?.sunset,
        },
        daily, hourly, advisories, alerts, updatedAt: formatVietnamDateTime(),
      },
    });
  } catch {
    console.error('[WeatherController] Weather request failed');
    return res.status(500).json({ success: false, message: 'Lỗi server khi tải dữ liệu thời tiết' });
  }
};

export const searchGeocodeLocations = async (req, res) => {
  if (!validateQuery(req.query) || typeof req.query.q !== 'string' || !req.query.q.trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp từ khóa tìm kiếm hợp lệ.' });
  }
  try {
    return res.json({ success: true, data: await searchLocations(req.query.q) });
  } catch {
    console.error('[WeatherController] Location search failed');
    return res.status(502).json({ success: false, message: 'Dịch vụ tìm địa điểm tạm thời không khả dụng. Vui lòng thử lại.' });
  }
};

export const getPopularLocations = async (req, res) => res.json({ success: true, data: POPULAR_LOCATIONS_LIST });
export const getWeatherForecast = async (req, res) => respondWeather(req, res);
export const getWeatherByArea = async (req, res) => respondWeather(req, res, req.params.areaId);
export const getWeatherOverview = async (req, res) => getWeatherForecast(req, res);
