import React, { useState, useEffect } from 'react';
import { 
  CloudSun, Wind, Droplets, AlertTriangle, RefreshCw, Sun, MapPin, Sunrise, Sunset, Cloud, CloudRain, Sprout, ShieldAlert, Bug, Leaf, CalendarDays, LineChart, Loader2
} from 'lucide-react';
import { mockWeatherData } from './weatherMockData';
import { getWeatherByArea } from '../services/weatherService';
import apiClient from '../services/apiClient';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export default function WeatherPage() {
  const [areas, setAreas] = useState([]);
  const [selectedArea, setSelectedArea] = useState('');
  const [forecastDaysSelect, setForecastDaysSelect] = useState('5');
  const [weatherData, setWeatherData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState(null);
  const isOnline = useNetworkStatus();
  
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const response = await apiClient.get('/cultivation-areas');
        if (response.data?.data?.items && response.data.data.items.length > 0) {
          setAreas(response.data.data.items);
          setSelectedArea(response.data.data.items[0].id);
        } else {
          setAreas([]);
          // Fetch default weather if no areas
          fetchWeather();
        }
      } catch (err) {
        console.error('Failed to fetch areas:', err);
        setAreas([]);
        fetchWeather();
      }
    };
    fetchAreas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchWeather(showUpdating = false) {
    if (showUpdating) {
      setIsUpdating(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    if (!selectedArea) {
      setWeatherData(null);
      setIsLoading(false);
      setIsUpdating(false);
      return;
    }

    try {
      const fetchPromise = getWeatherByArea(selectedArea);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('TIMEOUT')), 10000)
      );
      
      const response = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (response.success) {
        setWeatherData(response.data);
      } else {
        throw new Error(response.message || 'Lỗi không xác định');
      }
    } catch (err) {
      console.error(err);
      if (err.message === 'TIMEOUT') {
        setError('Không thể tải dữ liệu thời tiết. Vui lòng kiểm tra kết nối hoặc thử lại sau.');
      } else {
        setError(err.response?.data?.message || err.message || 'Không thể tải dữ liệu thời tiết. Vui lòng kiểm tra kết nối hoặc thử lại sau.');
      }
      setWeatherData(null);
    } finally {
      setIsLoading(false);
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    if (selectedArea) {
      fetchWeather();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedArea]);

  // Map new API structure to display structure
  let displayData;
  
  if (weatherData) {
    displayData = {
      current: {
        ...weatherData.current,
        rainChance: weatherData.current.rainProbability,
        description: weatherData.current.condition
      },
      forecastDays: weatherData.daily.map(d => ({
        ...d,
        description: d.condition,
        rainChance: d.rainProbability
      })),
      recommendations: weatherData.advisories.filter(a => a.level !== 'high'),
      alerts: weatherData.advisories.filter(a => a.level === 'high').map(a => ({ text: a.description })),
      updatedAt: weatherData.updatedAt
    };
  } else {
    // Fallback to mock data if no area selected
    displayData = {
      current: {
        temperature: mockWeatherData.current.temp,
        feelsLike: mockWeatherData.current.feelsLike,
        humidity: mockWeatherData.current.humidity,
        pressure: 1012,
        windSpeed: mockWeatherData.current.wind,
        rainChance: mockWeatherData.current.rainChance,
        description: mockWeatherData.current.condition,
        icon: '04d',
        sunrise: mockWeatherData.current.sunrise,
        sunset: mockWeatherData.current.sunset
      },
      forecastDays: mockWeatherData.forecast.map(f => ({
        date: '2026-06-24',
        label: f.dayName,
        description: f.condition,
        tempMin: f.minTemp,
        tempMax: f.maxTemp,
        rainChance: f.rainChance,
        suggestion: f.suggestion,
        icon: f.icon
      })),
      recommendations: mockWeatherData.tips.map(t => ({
        level: t.priority === 'Cao' ? 'high' : (t.priority === 'Trung bình' ? 'medium' : 'low'),
        title: t.title,
        description: t.desc
      })),
      alerts: mockWeatherData.alerts.map(a => ({ text: a.text })),
      updatedAt: mockWeatherData.current.updatedAt
    };
  }

  const { current, forecastDays, recommendations, alerts, updatedAt } = displayData;
  const isMockData = !weatherData;
  const isDev = import.meta.env.DEV;
  const shouldShowWeather = weatherData || (isMockData && isDev);

  const rainChanceToday = Math.max(current?.rainChance || 0, forecastDays?.[0]?.rainChance || 0);

  const renderWeatherIcon = (iconName, className = "w-5 h-5") => {
    if (!iconName) return <CloudSun className={className} />;
    const icon = iconName.toLowerCase();
    if (icon.includes('rain') || icon.includes('09') || icon.includes('10')) return <CloudRain className={className} />;
    if (icon.includes('cloud') || icon.includes('02') || icon.includes('03') || icon.includes('04')) return <Cloud className={className} />;
    if (icon.includes('sun') || icon.includes('01')) return <Sun className={className} />;
    return <CloudSun className={className} />;
  };

  const getTipIcon = (title) => {
    if (!title) return <Sprout className="w-5 h-5 text-emerald-500" />;
    const t = title.toLowerCase();
    if (t.includes('tưới') || t.includes('nước') || t.includes('mưa')) return <Droplets className="w-5 h-5 text-blue-500" />;
    if (t.includes('thuốc') || t.includes('phun')) return <ShieldAlert className="w-5 h-5 text-purple-500" />;
    if (t.includes('sâu') || t.includes('bệnh') || t.includes('nấm')) return <Bug className="w-5 h-5 text-rose-500" />;
    if (t.includes('phân') || t.includes('bón') || t.includes('cỏ')) return <Leaf className="w-5 h-5 text-emerald-500" />;
    return <Sprout className="w-5 h-5 text-emerald-500" />;
  };

  const getPriorityBadge = (priorityLevel) => {
    switch (priorityLevel) {
      case 'high':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200 rounded-md">Cao</span>;
      case 'medium':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 border border-amber-200 rounded-md">Trung bình</span>;
      case 'low':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-md">Thấp</span>;
      default:
        return null;
    }
  };

  const formatTime = (unixTime) => {
    if (!unixTime) return '--:--';
    if (typeof unixTime === 'string') return unixTime;
    const date = new Date(unixTime * 1000);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  // Tính uvLevel và uvIndex giả lập vì OpenWeather API free ko có UV index trong current
  const uvLevel = "Vừa";
  const uvIndex = "4";

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">Đang tải dữ liệu thời tiết...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      
      {/* ── ERROR BANNER ──────────────────────────────────────────────────────── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">{error}</div>
        </div>
      )}

      {weatherData?.area?.warning && !error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-xl flex items-start gap-3">
          <MapPin className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
          <div className="text-sm font-medium">{weatherData.area.warning}</div>
        </div>
      )}

      {/* ── HEADER ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/50 p-1">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-sky-200/50">
            <CloudSun size={24} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-700 tracking-wider">
                THỜI TIẾT
              </span>
              {isMockData && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-700 tracking-wider border border-amber-200">
                  DỮ LIỆU MINH HỌA
                </span>
              )}
              <h1 className="text-xl font-bold text-slate-800 tracking-tight w-full sm:w-auto">Theo dõi thời tiết nông nghiệp</h1>
            </div>
            <p className="text-sm text-slate-600 max-w-xl">
              Xem thời tiết theo khu canh tác để đưa ra quyết định tưới tiêu, bón phân và chăm sóc cây phù hợp.
            </p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto mt-4 lg:mt-0">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-sm px-3 py-1.5 h-12 sm:h-10">
            <MapPin size={16} className="text-slate-400 mr-2 shrink-0" />
            <select 
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 cursor-pointer p-0 pr-6 w-full"
            >
              {areas.length > 0 ? (
                areas.map(area => (
                  <option key={area.id} value={area.id}>{area.name}</option>
                ))
              ) : (
                <option value="">Bến chò (Mặc định)</option>
              )}
            </select>
          </div>
          <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-sm px-3 py-1.5 h-12 sm:h-10">
            <CalendarDays size={16} className="text-slate-400 mr-2 shrink-0" />
            <select 
              value={forecastDaysSelect}
              onChange={(e) => setForecastDaysSelect(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 cursor-pointer p-0 pr-6 w-full"
            >
              <option value="5">5 ngày</option>
              <option value="7">7 ngày</option>
            </select>
          </div>
          <button 
            onClick={() => fetchWeather(true)}
            disabled={isUpdating || !isOnline}
            className="flex items-center justify-center px-4 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl transition-colors text-sm font-semibold shadow-sm h-12 sm:h-10 min-w-[120px] disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isUpdating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Đang cập nhật...
              </>
            ) : (
              <>
                <RefreshCw size={16} className="mr-2" />
                Cập nhật
              </>
            )}
          </button>
        </div>
      </div>

      {!shouldShowWeather && error && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700 mb-1">Dữ liệu không khả dụng</h3>
          <p className="text-sm text-slate-500">
            Không thể tải dữ liệu thời tiết thực tế từ máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.
          </p>
        </div>
      )}

      {shouldShowWeather && (
        <>
          {/* ── TODAY'S WEATHER ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 md:p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-12">
          
          {/* Main Info */}
          <div className="flex items-center gap-6 lg:w-1/3">
            {renderWeatherIcon(current.icon, "w-20 h-20 text-sky-500 shrink-0 drop-shadow-sm")}
            <div>
              <div className="text-5xl font-black text-slate-800 tracking-tighter mb-1">
                {current.temperature}°
              </div>
              <div className="text-lg font-bold text-slate-700 capitalize">{current.description}</div>
              <div className="text-sm text-slate-500 mt-1">Cảm giác như {current.feelsLike}°C</div>
              <div className="text-xs text-slate-400 mt-1">Cập nhật lúc {updatedAt ? (typeof updatedAt === 'string' && updatedAt.includes('T') ? new Date(updatedAt).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'}) : updatedAt) : '--:--'}</div>
            </div>
          </div>

          <div className="hidden lg:block w-px h-24 bg-slate-100"></div>

          {/* Secondary Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:flex-1">
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><Droplets className="w-3.5 h-3.5 mr-1.5 text-blue-400" /> Độ ẩm</div>
              <div className="text-lg font-bold text-slate-800">{current.humidity}%</div>
            </div>
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><CloudRain className="w-3.5 h-3.5 mr-1.5 text-indigo-400" /> Nguy cơ mưa hôm nay</div>
              <div className="text-lg font-bold text-slate-800">{rainChanceToday}%</div>
            </div>
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><Wind className="w-3.5 h-3.5 mr-1.5 text-teal-400" /> Gió</div>
              <div className="text-lg font-bold text-slate-800">{current.windSpeed} <span className="text-xs font-normal text-slate-500">km/h</span></div>
            </div>
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><Sun className="w-3.5 h-3.5 mr-1.5 text-amber-400" /> UV Index</div>
              <div className="text-lg font-bold text-slate-800">{uvLevel} <span className="text-xs font-normal text-slate-500">({uvIndex})</span></div>
            </div>
            
            <div className="col-span-2 md:col-span-4 grid grid-cols-2 gap-4 mt-2">
               <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50/30 border border-orange-100/50">
                  <span className="text-sm text-slate-600 flex items-center font-medium"><Sunrise className="w-4 h-4 mr-2 text-orange-400" /> Mặt trời mọc</span>
                  <span className="text-sm font-bold text-slate-800">{formatTime(current.sunrise)}</span>
               </div>
               <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50/30 border border-orange-100/50">
                  <span className="text-sm text-slate-600 flex items-center font-medium"><Sunset className="w-4 h-4 mr-2 text-orange-500" /> Mặt trời lặn</span>
                  <span className="text-sm font-bold text-slate-800">{formatTime(current.sunset)}</span>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 5-DAY FORECAST ────────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-bold text-slate-800 mb-3 ml-1 flex items-center">
          <CalendarDays className="w-4 h-4 mr-2 text-slate-500" />
          Dự báo 5 ngày tới
        </h2>
        {forecastDays.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {forecastDays.map((day, idx) => (
              <div 
                key={idx} 
                className={`p-4 rounded-2xl border flex flex-col items-center text-center transition-all shadow-sm ${
                  idx === 0 
                    ? 'bg-sky-50/80 border-sky-200' 
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <span className={`text-sm font-bold mb-1 ${idx === 0 ? 'text-sky-700' : 'text-slate-700'}`}>{day.label}</span>
                {renderWeatherIcon(day.icon || day.description, `w-10 h-10 my-3 ${idx === 0 ? 'text-sky-500' : 'text-slate-400'}`)}
                <span className="text-sm font-semibold text-slate-800 mb-1 capitalize truncate w-full">{day.description}</span>
                <span className="text-lg font-bold text-slate-800 mb-2">
                  {day.tempMax}° <span className="text-sm font-medium text-slate-400 mx-1">/</span> <span className="text-sm font-medium text-slate-500">{day.tempMin}°</span>
                </span>
                <div className="flex items-center text-xs font-semibold text-indigo-500 mb-3 bg-indigo-50 px-2 py-1 rounded-md">
                  <Droplets className="w-3.5 h-3.5 mr-1" /> {day.rainChance}% mưa
                </div>
                <p className="text-[11px] text-slate-500 leading-snug font-medium line-clamp-2 px-1">
                  {day.suggestion}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            Chưa có dữ liệu dự báo.
          </div>
        )}
      </div>

      {/* ── BOTTOM GRID ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        
        {/* LEFT COLUMN: Farming Tips (lg:col-span-8) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden h-full">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/30">
              <h2 className="text-base font-bold text-slate-800 flex items-center">
                <Sprout className="w-5 h-5 mr-2.5 text-emerald-600" />
                Gợi ý canh tác hôm nay
              </h2>
            </div>
            <div className="p-6 space-y-5">
              {recommendations.length > 0 ? (
                recommendations.map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50/50 border border-slate-100 hover:bg-slate-50 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      {getTipIcon(tip.title)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="text-sm font-bold text-slate-800">{tip.title}</h3>
                        {getPriorityBadge(tip.level)}
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {tip.description}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500 text-center py-4">Chưa có khuyến nghị đặc biệt cho thời tiết hiện tại.</div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Alerts & Chart (lg:col-span-4) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Weather Alerts */}
          <div className="bg-amber-50/50 rounded-2xl shadow-sm border border-amber-200/60 overflow-hidden">
            <div className="px-6 py-4 border-b border-amber-100/80 bg-amber-100/30">
              <h2 className="text-sm font-bold text-amber-900 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 text-amber-600" />
                Cảnh báo thời tiết
              </h2>
            </div>
            <div className="p-6">
              {alerts.length > 0 ? (
                <ul className="space-y-4">
                  {alerts.map((alert, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0"></div>
                      <p className="text-sm text-amber-900 font-medium leading-relaxed">
                        {alert.description || alert.text}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-amber-800 text-center py-2">Không có cảnh báo thời tiết đặc biệt.</div>
              )}
            </div>
          </div>

          {/* Compact Chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <LineChart className="w-4 h-4 mr-2 text-slate-500" />
                Diễn biến thời tiết
              </h2>
            </div>
            
            {forecastDays.length > 0 ? (
              <>
                <div className="space-y-4">
                  {forecastDays.map((day, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-600 w-10 truncate">{day.label}</span>
                      <div className="flex-1 flex flex-col gap-1.5">
                        {/* Temp Bar */}
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-orange-400 h-full rounded-full" 
                              style={{ width: `${Math.min((day.tempMax / 45) * 100, 100)}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] font-bold text-slate-500 w-6 text-right">{day.tempMax}°</span>
                        </div>
                        {/* Rain Bar */}
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-indigo-400 h-full rounded-full" 
                              style={{ width: `${day.rainChance}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] font-bold text-slate-500 w-6 text-right">{day.rainChance}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-6">
                   <div className="flex items-center text-[10px] font-medium text-slate-500"><div className="w-2 h-2 rounded-full bg-orange-400 mr-1.5"></div>Nhiệt độ</div>
                   <div className="flex items-center text-[10px] font-medium text-slate-500"><div className="w-2 h-2 rounded-full bg-indigo-400 mr-1.5"></div>Mưa</div>
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-500 text-center py-4">Chưa có dữ liệu dự báo để vẽ biểu đồ.</div>
            )}
          </div>

        </div>
      </div>
        </>
      )}

    </div>
  );
}
