import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import { Link } from 'react-router-dom';
import {
  CloudSun,
  Wind,
  Droplets,
  AlertTriangle,
  RefreshCw,
  Sun,
  MapPin,
  Sunrise,
  Sunset,
  Cloud,
  CloudRain,
  Sprout,
  ShieldAlert,
  Bug,
  Leaf,
  CalendarDays,
  LineChart as LineChartIcon,
  Loader2,
  CheckCircle2,
  Info,
  Navigation,
  Search,
  Gauge,
  Check,
  Radio,
  Sparkles,
  TreePine,
  LocateFixed,
  ArrowRight,
  ExternalLink,
  Edit3
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { getWeatherForecast, getPopularLocations, searchLocationSuggestions } from '../services/weatherService';
import apiClient from '../services/apiClient';
import { loadWeatherAreas } from '../services/weatherAreas';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { cropCodeToLabel } from '../utils/cropTypes';

const STORAGE_KEY = 'nongtro_weather_last_target';

const QUICK_PROVINCES = [
  { id: 'tay ninh', name: 'Tây Ninh' },
  { id: 'dak lak', name: 'Đắk Lắk' },
  { id: 'lam dong', name: 'Lâm Đồng' },
  { id: 'tien giang', name: 'Tiền Giang' },
  { id: 'dong nai', name: 'Đồng Nai' },
  { id: 'binh phuoc', name: 'Bình Phước' },
  { id: 'gia lai', name: 'Gia Lai' },
  { id: 'an giang', name: 'An Giang' },
  { id: 'can tho', name: 'Cần Thơ' }
];

export default function WeatherPage() {
  const { sessionRevision } = useAuth();
  return <WeatherView key={sessionRevision} />;
}

function WeatherView() {
  const { user } = useAuth();
  const userId = user?._id || user?.id || '';
  const storageKey = STORAGE_KEY + ':' + userId;
  const [activeTab, setActiveTab] = useState('area');
  const [areas, setAreas] = useState([]);
  const [areaStatus, setAreaStatus] = useState('loading');
  const [chosenAreaId, setSelectedAreaId] = useState('');
  const selectedAreaId = chosenAreaId || (activeTab === 'area' && areas.length
    ? String(areas[0].id || areas[0]._id) : '');
  const [popularLocations, setPopularLocations] = useState(QUICK_PROVINCES);
  const [selectedLocation, setSelectedLocation] = useState('tay ninh');
  const [locationTarget, setLocationTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentCoords, setCurrentCoords] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [forecastDaysCount, setForecastDaysCount] = useState(5);
  const [weatherData, setWeatherData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState(null);
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const initialized = areaStatus !== 'loading';
  const changedTarget = useRef(false);
  const weatherTicket = useRef(null);
  const searchTicket = useRef(null);
  const isOnline = useNetworkStatus();
  const pageScope = useLedgerRequestScope('weather-page');
  const target = useMemo(() => {
    if (activeTab === 'area') return selectedAreaId ? { cultivationAreaId: selectedAreaId } : null;
    if (activeTab === 'current_geo') return currentCoords
      ? { ...currentCoords, location: 'Vị trí hiện tại của thiết bị (GPS)' } : null;
    return locationTarget || { q: selectedLocation };
  }, [activeTab, selectedAreaId, currentCoords, locationTarget, selectedLocation]);
  const requestScope = useLedgerRequestScope('weather:' + activeTab + ':' + JSON.stringify(target));

  useEffect(() => {
    if (initialized) return;
    const ticket = pageScope.begin('initialize');
    const initializeData = async () => {
      try {
        const items = await loadWeatherAreas(apiClient, userId, () => pageScope.current(ticket));
        if (!items || !pageScope.current(ticket)) return;
        let popList = QUICK_PROVINCES;
        try {
          const popRes = await getPopularLocations();
          if (Array.isArray(popRes?.data)) popList = popRes.data;
        } catch { /* The built-in location list is a UI option list, not weather data. */ }
        if (!pageScope.current(ticket)) return;
        setAreaStatus('ready');
        setAreas(items);
        setPopularLocations(popList);
        if (!changedTarget.current) {
          let saved;
          try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Ignore invalid preferences. */ }
          if (saved?.tab === 'area' && items.some(a => String(a.id || a._id) === saved.value)) {
            setSelectedAreaId(saved.value);
          } else if (saved?.tab === 'location' && typeof saved.value === 'string' && saved.value.trim()) {
            setActiveTab('location'); setSelectedLocation(saved.value); setLocationTarget(saved.params || null);
          } else if (!items.length) {
            setActiveTab('location');
          }
        }
      } catch {
        if (!pageScope.current(ticket)) return;
        setAreaStatus('error');
        if (!changedTarget.current) setIsLoading(false);
      }
    };
    initializeData();
  }, [pageScope, storageKey, userId, initialized]);

  const fetchWeather = useCallback(async (showUpdating = false) => {
    if (!target) return;
    const ticket = requestScope.claim('weather');
    if (!ticket) return;
    weatherTicket.current = ticket;
    setIsLoading(!showUpdating);
    setIsUpdating(showUpdating);
    setError(null);
    setLocationError(null);
    try {
      const response = await getWeatherForecast(target);
      if (!requestScope.current(ticket)) return;
      if (!response?.success) throw new Error('Không thể tải dữ liệu thời tiết.');
      setWeatherData(response.data);
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          tab: activeTab, value: target.cultivationAreaId || target.q || target.location, params: target,
        }));
      } catch { /* A storage failure must not turn a successful forecast into an API error. */ }
    } catch (err) {
      if (!requestScope.current(ticket)) return;
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thời tiết. Vui lòng thử lại.');
      setWeatherData(null);
    } finally {
      if (requestScope.current(ticket)) {
        requestScope.release(ticket);
        setIsLoading(false);
        setIsUpdating(false);
      }
    }
  }, [requestScope, target, storageKey, activeTab]);

  useEffect(() => {
    if (!initialized) return;
    const ticket = requestScope.capture();
    Promise.resolve().then(() => {
      if (requestScope.current(ticket) && target) fetchWeather();
    });
  }, [initialized, target, fetchWeather, requestScope]);

  const cancelSearch = () => {
    pageScope.release(searchTicket.current);
    pageScope.begin('search');
    setIsSearchingLocation(false);
    setShowSuggestions(false);
    setLocationSuggestions([]);
  };
  const changeTarget = () => {
    changedTarget.current = true;
    requestScope.release(weatherTicket.current);
    requestScope.begin('weather');
    pageScope.begin('geolocation');
    cancelSearch();
    setIsLocating(false);
    setIsLoading(false);
    setIsUpdating(false);
    setError(null);
    setLocationError(null);
    setWeatherData(null);
  };
  const handleAreaTab = () => {
    if (activeTab === 'area') return;
    changeTarget();
    setActiveTab('area');
  };
  const handleAreaChange = (value) => {
    if (value === selectedAreaId) return;
    changeTarget(); setSelectedAreaId(value);
  };
  const handleLocationTab = () => {
    if (activeTab === 'location') return;
    changeTarget(); setActiveTab('location');
  };
  const handleUseCurrentLocation = () => {
    changeTarget();
    setActiveTab('current_geo');
    setSelectedAreaId('');
    setCurrentCoords(null);
    if (!navigator.geolocation) {
      setLocationError('Trình duyệt không hỗ trợ định vị. Vui lòng chọn khu canh tác hoặc địa phương.');
      return;
    }
    const ticket = pageScope.begin('geolocation');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      position => {
        if (!pageScope.current(ticket)) return;
        setIsLocating(false);
        setCurrentCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      geoError => {
        if (!pageScope.current(ticket)) return;
        setIsLocating(false);
        const messages = {
          1: 'Bạn chưa cấp quyền truy cập vị trí. Vui lòng cho phép quyền vị trí hoặc chọn khu vườn/địa phương.',
          2: 'Tín hiệu định vị không khả dụng. Vui lòng chọn khu canh tác hoặc địa phương.',
          3: 'Quá thời gian xác định vị trí. Vui lòng bấm thử lại hoặc chọn địa phương.',
        };
        setLocationError(messages[geoError.code] || 'Không thể lấy vị trí hiện tại. Vui lòng chọn địa phương.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };
  const handleSearchSubmit = async (event) => {
    event?.preventDefault();
    if (!searchQuery.trim()) return;
    const ticket = pageScope.claim('search');
    if (!ticket) return;
    searchTicket.current = ticket;
    setIsSearchingLocation(true);
    setShowSuggestions(true);
    setError(null);
    try {
      const response = await searchLocationSuggestions(searchQuery.trim());
      if (!pageScope.current(ticket)) return;
      if (!response.success || !Array.isArray(response.data)) throw new Error('Invalid search data');
      setLocationSuggestions(response.data);
      if (!response.data.length) setError('Không tìm thấy địa điểm này. Vui lòng thử từ khóa khác.');
    } catch {
      if (pageScope.current(ticket)) setError('Lỗi khi tìm kiếm địa điểm, vui lòng thử lại.');
    } finally {
      if (pageScope.current(ticket)) {
        pageScope.release(ticket);
        setIsSearchingLocation(false);
      }
    }
  };
  const handleSelectSuggestion = (suggestion) => {
    changeTarget();
    setSearchQuery(suggestion.displayName);
    setActiveTab('location');
    setLocationTarget({ lat: suggestion.lat, lng: suggestion.lon, location: suggestion.displayName });
  };
  const handleQuickSelectLocation = (name) => {
    changeTarget();
    setSearchQuery('');
    setSelectedLocation(name);
    setLocationTarget({ q: name });
    setActiveTab('location');
  };

  const areaCount = areaStatus === 'ready' ? ` (${areas.length})` : '';

  // Trích xuất dữ liệu hiển thị
  const location = useMemo(() => weatherData?.location || {}, [weatherData]);
  const current = weatherData?.current || {};
  const dailyList = useMemo(() => weatherData?.daily || [], [weatherData]);
  const advisories = weatherData?.advisories || [];
  const alerts = weatherData?.alerts || [];
  const riskLevel = weatherData?.riskLevel || 'low';
  const updatedAt = weatherData?.updatedAt;
  const isFallback = weatherData?.location?.isFallback;

  // Lấy thông tin khu canh tác đang chọn
  const currentSelectedArea = useMemo(() => {
    if (activeTab !== 'area' || !selectedAreaId) return null;
    return areas.find((a) => (a.id && a.id === selectedAreaId) || (a._id && a._id === selectedAreaId)) || null;
  }, [activeTab, selectedAreaId, areas]);

  // Kiểm tra xem vị trí hiện tại đã có tọa độ GPS chính xác chưa
  const hasPreciseCoords = useMemo(() => {
    // 1. Ưu tiên cao nhất: Backend trả về cờ báo đã dùng tọa độ chính xác
    if (location?.hasPreciseCoordinates != null) {
      return !!location.hasPreciseCoordinates;
    }
    // 2. Dự phòng (Fallback local logic):
    if (activeTab === 'current_geo') {
      return !!currentCoords; // Chỉ chính xác nếu đã lấy được GPS
    }
    if (activeTab === 'area') {
      if (!currentSelectedArea) return false;
      return !!(
        (currentSelectedArea.latitude != null && currentSelectedArea.longitude != null) ||
        (currentSelectedArea.coordinates?.lat != null && currentSelectedArea.coordinates?.lng != null)
      );
    }
    return false;
  }, [activeTab, location, currentSelectedArea, currentCoords]);

  // Cắt số ngày dự báo theo lựa chọn (5 hoặc 7 ngày)
  const displayDaily = useMemo(() => {
    return dailyList.slice(0, forecastDaysCount);
  }, [dailyList, forecastDaysCount]);

  // Dữ liệu cho biểu đồ Recharts
  const chartData = useMemo(() => {
    return displayDaily.map((day) => ({
      name: day.label?.replace('Thứ ', 'T') || day.date,
      'Nhiệt độ tối đa (°C)': day.tempMax,
      'Nhiệt độ tối thiểu (°C)': day.tempMin,
      'Khả năng mưa (%)': day.rainProbability
    }));
  }, [displayDaily]);

  // Render Icon thời tiết
  const renderWeatherIcon = (iconCode, description = '', className = 'w-6 h-6') => {
    const desc = (description || '').toLowerCase();
    const code = (iconCode || '').toLowerCase();

    if (desc.includes('mưa') || code.includes('10') || code.includes('09')) {
      return <CloudRain className={`${className} text-indigo-500`} />;
    }
    if (desc.includes('mây') || code.includes('02') || code.includes('03') || code.includes('04')) {
      return <Cloud className={`${className} text-sky-500`} />;
    }
    if (desc.includes('nắng') || code.includes('01')) {
      return <Sun className={`${className} text-amber-500`} />;
    }
    return <CloudSun className={`${className} text-sky-500`} />;
  };

  // Render Icon cho danh mục khuyến cáo
  const getAdvisoryCategoryIcon = (category, type) => {
    switch (category) {
      case 'spray':
        return <ShieldAlert className="w-5 h-5 text-purple-600" />;
      case 'irrigation':
        return <Droplets className="w-5 h-5 text-blue-600" />;
      case 'disease':
        return <Bug className="w-5 h-5 text-rose-600" />;
      case 'fertilizer':
      case 'general':
        return <Leaf className="w-5 h-5 text-emerald-600" />;
      default:
        if (type === 'rain') return <CloudRain className="w-5 h-5 text-indigo-600" />;
        if (type === 'wind') return <Wind className="w-5 h-5 text-teal-600" />;
        return <Sprout className="w-5 h-5 text-emerald-600" />;
    }
  };

  // Badge mức độ ưu tiên khuyến cáo
  const renderPriorityBadge = (level) => {
    switch (level) {
      case 'high':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            Ưu tiên cao
          </span>
        );
      case 'medium':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            Lưu ý
          </span>
        );
      case 'low':
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Thuận lợi
          </span>
        );
    }
  };

  // Format thời gian mọc/lặn mặt trời
  const formatSunTime = (unixTime) => {
    if (!unixTime) return '--:--';
    const date = new Date(unixTime * 1000);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* ── OFFLINE BANNER ────────────────────────────────────────────────── */}
      {!isOnline && (
        <div className="bg-amber-500 text-white px-4 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium shadow-sm">
          <Radio className="w-5 h-5 shrink-0 animate-pulse" />
          <span>Bạn đang ở chế độ ngoại tuyến. Dữ liệu thời tiết có thể chưa được làm mới.</span>
        </div>
      )}

      {/* ── HEADER & TITLE ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100/70 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0 shadow-sm">
              <CloudSun size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Thời tiết & Khuyến cáo canh tác</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                  Hỗ trợ nông dân
                </span>
                {isFallback && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    Dữ liệu mô phỏng
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                Tra cứu thời tiết theo từng khu vườn hoặc địa phương của bà con để chủ động điều chỉnh lịch tưới tiêu, bón phân, phun thuốc và chăm sóc cây trồng.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Days Filter */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 shadow-inner">
              <CalendarDays size={15} className="text-slate-400 mr-2 shrink-0" />
              <select
                value={forecastDaysCount}
                onChange={(e) => setForecastDaysCount(Number(e.target.value))}
                className="bg-transparent border-none text-xs font-semibold text-slate-800 focus:ring-0 cursor-pointer pr-4"
              >
                <option value={5}>Dự báo 5 ngày</option>
                <option value={7}>Dự báo 7 ngày</option>
              </select>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => fetchWeather(true)}
              disabled={isLoading || isUpdating || isLocating || !isOnline}
              className="flex items-center justify-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isUpdating ? (
                <>
                  <Loader2 size={15} className="mr-1.5 animate-spin" />
                  Đang tải...
                </>
              ) : (
                <>
                  <RefreshCw size={15} className="mr-1.5" />
                  Làm mới
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── BỘ ĐIỀU KHIỂN CHỌN VỊ TRÍ THÂN THIỆN CHO NÔNG DÂN ────────────── */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
            <MapPin size={14} className="text-emerald-600" />
            Chọn vị trí xem thời tiết:
          </div>

          {/* 3 Chế độ chọn (Tabs) */}
          <div className="flex flex-col xs:flex-row w-full gap-1.5 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200/60 mb-4 overflow-hidden">
            {/* Tab 1: Khu canh tác của tôi */}
            <button
              onClick={handleAreaTab}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'area'
                  ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80 ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 border border-transparent'
              }`}
            >
              <TreePine size={15} className={activeTab === 'area' ? 'text-emerald-600' : 'text-slate-400'} />
              <span className="hidden sm:inline">Khu canh tác{areaCount}</span>
              <span className="sm:hidden">Khu vườn{areaCount}</span>
            </button>

            {/* Tab 2: Vị trí hiện tại (GPS) */}
            <button
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'current_geo'
                  ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80 ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 border border-transparent'
              }`}
            >
              {isLocating ? (
                <Loader2 size={15} className="text-emerald-600 animate-spin" />
              ) : (
                <LocateFixed size={15} className={activeTab === 'current_geo' ? 'text-emerald-600' : 'text-slate-400'} />
              )}
              <span className="hidden sm:inline">{isLocating ? 'Đang dò GPS...' : 'Dùng vị trí hiện tại'}</span>
              <span className="sm:hidden">{isLocating ? 'Dò GPS...' : 'GPS'}</span>
            </button>

            {/* Tab 3: Chọn / Tìm địa phương */}
            <button
              onClick={handleLocationTab}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'location'
                  ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80 ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 border border-transparent'
              }`}
            >
              <Search size={15} className={activeTab === 'location' ? 'text-emerald-600' : 'text-slate-400'} />
              <span className="hidden sm:inline">Tìm / Chọn địa phương</span>
              <span className="sm:hidden">Địa phương</span>
            </button>
          </div>

          {/* Chi tiết theo từng Tab */}
          {activeTab === 'area' && (
            <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-3.5 space-y-3">
              {areaStatus === 'loading' ? (
                <p role="status" className="text-xs text-slate-600">Đang tải danh sách khu canh tác...</p>
              ) : areaStatus === 'error' ? (
                <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-rose-700">
                  Không thể tải đầy đủ danh sách khu canh tác.
                  <button
                    type="button"
                    onClick={() => setAreaStatus('loading')}
                    className="font-bold underline"
                  >
                    Thử lại
                  </button>
                </div>
              ) : areas.length > 0 ? (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                    <span className="text-xs font-bold text-emerald-950 shrink-0">Chọn khu vườn:</span>
                    <select
                      value={selectedAreaId}
                      onChange={(e) => handleAreaChange(e.target.value)}
                      className="w-full sm:max-w-md bg-white border border-emerald-200 text-xs font-bold text-slate-800 rounded-xl px-3 py-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs cursor-pointer"
                    >
                      {areas.map((a) => {
                        const hasGPS = !!((a.latitude != null && a.longitude != null) || (a.coordinates?.lat != null && a.coordinates?.lng != null));
                        return (
                          <option key={a.id || a._id} value={a.id || a._id}>
                            {a.name} ({cropCodeToLabel(a.cropType) || 'Cây trồng'}) {a.location ? `- ${a.location}` : ''} {hasGPS ? '✓ [Đã có GPS]' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Status Badge & Action */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {hasPreciseCoords ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Đã có vị trí chính xác
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 shadow-2xs">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          Chưa có vị trí chính xác
                        </span>
                        {currentSelectedArea && (
                          <Link
                            to={`/cultivation-areas/${currentSelectedArea.id || currentSelectedArea._id}/edit`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-2xs"
                          >
                            <span>Cập nhật vị trí</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>Bạn chưa có khu canh tác nào được lưu trong hệ thống.</span>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/cultivation-areas/create"
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                    >
                      + Tạo khu vườn mới
                    </Link>
                    <button
                      onClick={handleLocationTab}
                      className="text-xs font-bold text-emerald-700 underline"
                    >
                      Hoặc chọn tỉnh thành
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'current_geo' && (
            <div className={`border rounded-2xl p-3.5 flex items-center justify-between gap-3 ${currentCoords ? 'bg-sky-50/50 border-sky-100' : 'bg-amber-50/50 border-amber-100'}`}>
              <div className={`flex items-center gap-2.5 text-xs font-medium ${currentCoords ? 'text-sky-900' : 'text-amber-900'}`}>
                <Navigation className={`w-4 h-4 shrink-0 ${currentCoords ? 'text-sky-600 animate-pulse' : 'text-amber-600'}`} />
                <span>
                  {currentCoords ? (
                    <>Đang hiển thị thời tiết theo <strong>Vị trí thực tế của thiết bị</strong> (GPS trình duyệt).</>
                  ) : (
                    <>Chưa có vị trí GPS. <strong>Chưa có dữ liệu thời tiết cho vị trí hiện tại</strong>.</>
                  )}
                </span>
              </div>
              <button
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-2xs shrink-0"
              >
                {isLocating ? 'Đang định vị...' : 'Định vị lại'}
              </button>
            </div>
          )}

          {activeTab === 'location' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                {/* Dropdown Tỉnh/Thành */}
                <div className="sm:col-span-5">
                  <select
                    value={selectedLocation}
                    onChange={(e) => handleQuickSelectLocation(e.target.value)}
                    className="w-full h-[42px] bg-white border border-slate-200 text-xs font-semibold text-slate-800 rounded-xl px-3 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs cursor-pointer outline-none transition-all"
                  >
                    <option value="" disabled>-- Chọn Tỉnh / Thành phố --</option>
                    {popularLocations.map((p) => (
                      <option key={p.id || p.name} value={p.name}>
                        {p.name} {p.region ? `(${p.region})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Form tìm kiếm địa danh */}
                <div className="sm:col-span-7 relative">
                  <form onSubmit={handleSearchSubmit} className="flex flex-row items-center gap-2.5">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="Hoặc gõ Huyện / Xã / Tỉnh (VD: Tân Châu...)"
                        value={searchQuery}
                        onChange={(e) => {
                          cancelSearch();
                          setSearchQuery(e.target.value);
                        }}
                        className="w-full h-[42px] bg-white border border-slate-200 text-xs text-slate-800 rounded-xl pl-9 pr-3 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs placeholder:text-slate-400 outline-none transition-all"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <button
                      type="submit"
                      disabled={isSearchingLocation}
                      className="h-[42px] px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl text-xs font-bold transition shadow-2xs shrink-0 flex items-center justify-center whitespace-nowrap"
                    >
                      {isSearchingLocation ? <Loader2 size={16} className="animate-spin" /> : 'Tìm kiếm'}
                    </button>
                  </form>

                  {/* Dropdown gợi ý */}
                  {showSuggestions && locationSuggestions.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
                      <div className="text-[10px] font-bold text-slate-400 px-3 py-2 bg-slate-50 border-b border-slate-100 uppercase">
                        Kết quả tìm kiếm
                      </div>
                      <ul className="divide-y divide-slate-100">
                        {locationSuggestions.map((loc, idx) => (
                          <li key={idx}>
                            <button
                              type="button"
                              onClick={() => handleSelectSuggestion(loc)}
                              className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 transition-colors flex items-start gap-2"
                            >
                              <MapPin size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-slate-800 truncate">{loc.displayName}</div>
                                {loc.district || loc.province ? (
                                  <div className="text-[10px] text-slate-500 truncate">
                                    {[loc.district, loc.province].filter(Boolean).join(', ')}
                                  </div>
                                ) : null}
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Chips chọn nhanh */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Vùng trọng điểm:</span>
                {QUICK_PROVINCES.slice(0, 7).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleQuickSelectLocation(p.name)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                      selectedLocation.toLowerCase() === p.name.toLowerCase() && !searchQuery
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notifications and error banners */}
      {locationError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3.5 rounded-2xl flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Lưu ý định vị vị trí</p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{locationError}</p>
            </div>
          </div>
          <button
            onClick={handleLocationTab}
            className="px-3 py-1 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition shrink-0"
          >
            Chọn địa phương
          </button>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3.5 rounded-2xl flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Không thể lấy dữ liệu thời tiết</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchWeather(true)}
            disabled={isLoading || isUpdating || !isOnline}
            className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-4 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Đang cập nhật thời tiết & khuyến cáo canh tác...</p>
        </div>
      ) : !weatherData ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <MapPin className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-2">Chưa có dữ liệu thời tiết</h3>
          <p className="text-sm text-slate-500 max-w-md leading-relaxed">
            {locationError || error || 'Vui lòng chọn khu canh tác, cấp quyền vị trí hoặc tìm kiếm địa phương để xem dự báo thời tiết và khuyến cáo.'}
          </p>
        </div>
      ) : (
        <>
          {/* ── LOCATION STATUS INDICATOR BAR ───────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
                {activeTab === 'area' ? (
                  <TreePine className="w-5 h-5 text-emerald-700" />
                ) : activeTab === 'current_geo' ? (
                  <Navigation className="w-5 h-5 text-sky-600 animate-pulse" />
                ) : (
                  <MapPin className="w-5 h-5 text-emerald-700" />
                )}
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Đang xem thời tiết theo:
                </div>
                <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                  {activeTab === 'area' && currentSelectedArea ? (
                    <>
                      <span>Khu: {currentSelectedArea.name}</span>
                      {currentSelectedArea.cropType && (
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {cropCodeToLabel(currentSelectedArea.cropType)}
                        </span>
                      )}
                      {currentSelectedArea.location && (
                        <span className="text-xs font-normal text-slate-500 hidden md:inline">
                          ({currentSelectedArea.location})
                        </span>
                      )}
                    </>
                  ) : activeTab === 'current_geo' ? (
                    <span>{currentCoords && hasPreciseCoords ? 'Vị trí hiện tại của thiết bị (GPS)' : `Vị trí mặc định: ${location?.name || 'Tây Ninh'}`}</span>
                  ) : (
                    <span>{location?.name || selectedLocation}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start sm:self-center">
              {hasPreciseCoords ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Đã có vị trí chính xác
                </span>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    {activeTab === 'area' ? 'Chưa có vị trí chính xác' : 'Vị trí mặc định'}
                  </span>
                  {activeTab === 'area' && currentSelectedArea && (
                    <Link
                      to={`/cultivation-areas/${currentSelectedArea.id || currentSelectedArea._id}/edit`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-2xs"
                    >
                      <span>Cập nhật vị trí</span>
                      <Edit3 className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── CẢNH BÁO NẾU KHU CHƯA CÓ VỊ TRÍ CHÍNH XÁC ───────────────── */}
          {activeTab === 'area' && !hasPreciseCoords && currentSelectedArea && (
            <div className="bg-amber-50/90 border border-amber-200 text-amber-900 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-950">
                    Khu canh tác "{currentSelectedArea.name}" chưa có vị trí chính xác
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                    Khu canh tác này chưa có vị trí chính xác. Vui lòng cập nhật vị trí để dự báo thời tiết chính xác hơn.
                  </p>
                </div>
              </div>
              <Link
                to={`/cultivation-areas/${currentSelectedArea.id || currentSelectedArea._id}/edit`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-2xs shrink-0 self-start sm:self-center"
              >
                <span>Cập nhật vị trí ngay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* ── OVERALL RISK LEVEL BANNER ──────────────────────────────────── */}
          {riskLevel === 'high' && (
            <div className="bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200/80 rounded-2xl p-4 md:p-5 flex items-start gap-4 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-rose-900 uppercase tracking-wide">Mức độ rủi ro thời tiết: CAO</h2>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-200 text-rose-800">CẢNH BÁO</span>
                </div>
                <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                  Có hiện tượng thời tiết bất lợi (mưa dông lớn / nắng gắt / gió mạnh). Đề nghị tạm hoãn phun thuốc BVTV và kiểm tra kỹ các hướng dẫn bên dưới.
                </p>
              </div>
            </div>
          )}

          {riskLevel === 'medium' && (
            <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200/80 rounded-2xl p-4 md:p-5 flex items-start gap-4 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Info className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-amber-900 uppercase tracking-wide">Mức độ rủi ro thời tiết: TRUNG BÌNH</h2>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-200 text-amber-800">CHÚ Ý</span>
                </div>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  Thời tiết có một số yếu tố cần lưu ý (độ ẩm cao hoặc nắng ấm). Chú ý thời gian tưới tiêu và thăm đồng phòng bệnh nấm.
                </p>
              </div>
            </div>
          )}

          {riskLevel === 'low' && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-4 md:p-5 flex items-start gap-4 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-emerald-900 uppercase tracking-wide">Mức độ rủi ro thời tiết: THẤP (THUẬN LỢI)</h2>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-200 text-emerald-800">LÝ TƯỞNG</span>
                </div>
                <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                  Điều kiện thời tiết ôn hòa, rất thuận lợi cho các hoạt động chăm sóc cây trồng, bón phân đón đọt hoặc thu hoạch nông sản.
                </p>
              </div>
            </div>
          )}

          {/* ── TODAY'S WEATHER CARD ──────────────────────────────────────── */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-sky-100/40 via-emerald-50/20 to-transparent rounded-full pointer-events-none -mr-20 -mt-20"></div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
              {/* Main Temperature Display */}
              <div className="flex items-center gap-6 lg:w-5/12">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-sky-50 to-emerald-50 border border-slate-100 flex items-center justify-center shrink-0 shadow-inner">
                  {renderWeatherIcon(current.icon, current.description, 'w-14 h-14 drop-shadow')}
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-black text-slate-900 tracking-tighter">
                      {current.temperature ?? 30}°
                    </span>
                    <span className="text-base font-bold text-slate-500">C</span>
                  </div>
                  <div className="text-base font-bold text-slate-800 capitalize mt-1 flex items-center gap-2">
                    <span>{current.description || 'Trời nắng nhiều mây'}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1 font-semibold flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{location.name || 'Khu vực canh tác'}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Cảm giác như <strong className="text-slate-700">{current.feelsLike ?? current.temperature}°C</strong>
                    {' • '}
                    Cập nhật lúc: {updatedAt || 'Hôm nay'}
                  </div>
                </div>
              </div>

              <div className="hidden lg:block w-px h-32 bg-slate-100"></div>

              {/* Meteorological Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 lg:flex-1">
                {/* Humidity */}
                <div className="bg-slate-50/80 hover:bg-slate-50 p-3.5 rounded-2xl border border-slate-100/80 transition">
                  <div className="flex items-center text-xs font-semibold text-slate-500 mb-1">
                    <Droplets className="w-4 h-4 text-blue-500 mr-1.5" />
                    Độ ẩm
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">{current.humidity ?? 70}%</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {current.humidity >= 80 ? 'Ẩm cao (nấm bệnh)' : 'Mức ổn định'}
                  </div>
                </div>

                {/* Rain Chance */}
                <div className="bg-slate-50/80 hover:bg-slate-50 p-3.5 rounded-2xl border border-slate-100/80 transition">
                  <div className="flex items-center text-xs font-semibold text-slate-500 mb-1">
                    <CloudRain className="w-4 h-4 text-indigo-500 mr-1.5" />
                    Nguy cơ mưa
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">{current.rainProbability ?? 20}%</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {current.rainProbability >= 60 ? 'Mưa nhiều - Hoãn thuốc' : 'Khô ráo'}
                  </div>
                </div>

                {/* Wind Speed */}
                <div className="bg-slate-50/80 hover:bg-slate-50 p-3.5 rounded-2xl border border-slate-100/80 transition">
                  <div className="flex items-center text-xs font-semibold text-slate-500 mb-1">
                    <Wind className="w-4 h-4 text-teal-500 mr-1.5" />
                    Tốc độ gió
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">
                    {current.windSpeed ?? 10} <span className="text-xs font-medium text-slate-500">km/h</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {current.windSpeed >= 20 ? 'Gió mạnh - Tạt thuốc' : 'Gió nhẹ'}
                  </div>
                </div>

                {/* Atmospheric Pressure */}
                <div className="bg-slate-50/80 hover:bg-slate-50 p-3.5 rounded-2xl border border-slate-100/80 transition">
                  <div className="flex items-center text-xs font-semibold text-slate-500 mb-1">
                    <Gauge className="w-4 h-4 text-slate-500 mr-1.5" />
                    Áp suất
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">
                    {current.pressure ?? '--'} <span className="text-xs font-medium text-slate-500">hPa</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Áp suất không khí (hPa)</div>
                </div>

                {/* Sunrise */}
                <div className="bg-orange-50/40 hover:bg-orange-50/60 p-3.5 rounded-2xl border border-orange-100/60 transition">
                  <div className="flex items-center text-xs font-semibold text-orange-800 mb-1">
                    <Sunrise className="w-4 h-4 text-orange-500 mr-1.5" />
                    Mặt trời mọc
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">{formatSunTime(current.sunrise)}</div>
                  <div className="text-[10px] text-orange-600/80 mt-0.5">Thời điểm tưới lý tưởng</div>
                </div>

                {/* Sunset */}
                <div className="bg-orange-50/40 hover:bg-orange-50/60 p-3.5 rounded-2xl border border-orange-100/60 transition">
                  <div className="flex items-center text-xs font-semibold text-orange-800 mb-1">
                    <Sunset className="w-4 h-4 text-orange-600 mr-1.5" />
                    Mặt trời lặn
                  </div>
                  <div className="text-lg font-extrabold text-slate-800">{formatSunTime(current.sunset)}</div>
                  <div className="text-[10px] text-orange-600/80 mt-0.5">Tưới chiều muộn mát mẻ</div>
                </div>
              </div>
            </div>
          </div>

          {/* ── 5-7 DAY FORECAST CARDS ────────────────────────────────────── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-emerald-600" />
                Dự báo chi tiết {displayDaily.length} ngày tới
              </h2>
              <span className="text-xs font-medium text-slate-500">Tự động tính toán khuyến cáo hàng ngày</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {displayDaily.map((day, idx) => {
                const isToday = day.label === 'Hôm nay';
                return (
                  <div
                    key={day.date || idx}
                    className={`p-4 rounded-2xl border flex flex-col justify-between transition-all duration-200 shadow-sm ${
                      isToday
                        ? 'bg-gradient-to-b from-emerald-50/90 to-white border-emerald-300 ring-2 ring-emerald-500/20'
                        : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-md'
                    }`}
                  >
                    <div>
                      {/* Day Title */}
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-xs font-extrabold ${isToday ? 'text-emerald-800' : 'text-slate-700'}`}>
                          {day.label}
                        </span>
                        {isToday && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                            Hôm nay
                          </span>
                        )}
                      </div>

                      {/* Icon & Temp */}
                      <div className="flex items-center justify-center my-3">
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                          {renderWeatherIcon(day.icon, day.description, 'w-8 h-8')}
                        </div>
                      </div>

                      <div className="text-center">
                        <div className="text-xs font-bold text-slate-800 capitalize truncate mb-1">
                          {day.description || 'Nắng ráo'}
                        </div>
                        <div className="text-base font-black text-slate-900">
                          {day.tempMax}°{' '}
                          <span className="text-xs font-medium text-slate-400">/ {day.tempMin}°C</span>
                        </div>
                      </div>

                      {/* Rain Probability Badge */}
                      <div className="flex items-center justify-center mt-2.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            day.rainProbability >= 60
                              ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              : day.rainProbability >= 30
                              ? 'bg-sky-100 text-sky-800 border border-sky-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Droplets className="w-3 h-3 mr-1" />
                          {day.rainProbability}% mưa
                        </span>
                      </div>
                    </div>

                    {/* Daily Farming Tip */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100">
                      <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50/60 p-2 rounded-xl border border-emerald-100/80 leading-snug text-center">
                        {day.farmingTip || 'Thời tiết ổn định'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── WEATHER TRENDS CHART & ADVISORIES GRID ────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Left Column: Actionable Farming Recommendations (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden h-full flex flex-col">
                <div className="px-6 py-5 border-b border-slate-100 bg-emerald-50/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                      <Sprout className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">Khuyến cáo canh tác theo thời tiết</h3>
                      <p className="text-xs text-slate-500">Quy tắc canh tác thông minh hỗ trợ quyết định kịp thời</p>
                    </div>
                  </div>
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                </div>

                <div className="p-6 space-y-4 flex-1">
                  {advisories.length > 0 ? (
                    advisories.map((advisory, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border transition-all duration-150 ${
                          advisory.level === 'high'
                            ? 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50/70'
                            : advisory.level === 'medium'
                            ? 'bg-amber-50/40 border-amber-200/80 hover:bg-amber-50/70'
                            : 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/70'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                            {getAdvisoryCategoryIcon(advisory.category, advisory.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                              <h4 className="text-sm font-extrabold text-slate-900">{advisory.title}</h4>
                              {renderPriorityBadge(advisory.level)}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{advisory.description}</p>

                            {/* Action Checklist */}
                            {Array.isArray(advisory.actions) && advisory.actions.length > 0 && (
                              <div className="mt-3 pt-2.5 border-t border-slate-200/60">
                                <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                                  Hành động gợi ý cho nông dân:
                                </span>
                                <ul className="space-y-1.5">
                                  {advisory.actions.map((act, actIdx) => (
                                    <li key={actIdx} className="flex items-center text-xs font-medium text-slate-700">
                                      <Check className="w-3.5 h-3.5 text-emerald-600 mr-2 shrink-0" />
                                      <span>{act}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-slate-500 text-xs">
                      Không có khuyến nghị đặc biệt. Thời tiết hiện tại thích hợp chăm sóc cây trồng theo định kỳ.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Recharts Chart & Alerts (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* Temperature & Rain Chart */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <LineChartIcon className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">Diễn biến Nhiệt độ & Mưa</h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">Xu hướng {displayDaily.length} ngày</span>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[20, 42]} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                          fontSize: '12px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="Nhiệt độ tối đa (°C)"
                        fill="#fed7aa"
                        stroke="#f97316"
                        strokeWidth={2.5}
                      />
                      <Bar
                        yAxisId="right"
                        dataKey="Khả năng mưa (%)"
                        fill="#818cf8"
                        radius={[6, 6, 0, 0]}
                        barSize={16}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Weather Alerts Box */}
              <div className="bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 rounded-3xl border border-amber-200/80 p-5 md:p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h3 className="text-sm font-extrabold text-amber-950">Bản tin cảnh báo thời tiết</h3>
                </div>
                {alerts.length > 0 ? (
                  <ul className="space-y-3">
                    {alerts.map((alert, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-amber-100 shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                        <div>
                          <h5 className="text-xs font-bold text-slate-800">{alert.title || 'Cảnh báo'}</h5>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{alert.description || alert.text}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-amber-800 font-medium py-2 text-center">Không có cảnh báo nguy hiểm trong thời gian tới.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SAFETY & THESIS DISCLAIMER ────────────────────────────────────── */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          <span className="font-bold text-slate-700">Lưu ý nông nghiệp:</span> Dữ liệu dự báo thời tiết và khuyến cáo canh tác mang tính chất hỗ trợ và tham khảo. Bà con nông dân nên linh hoạt kết hợp với quan sát thực địa thổ nhưỡng và tập quán địa phương để đạt hiệu quả cao nhất.
        </p>
      </div>
    </div>
  );
}
