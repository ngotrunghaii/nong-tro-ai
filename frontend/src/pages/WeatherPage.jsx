import React, { useState } from 'react';
import { 
  CloudSun, 
  Wind, 
  Droplets, 
  Thermometer, 
  AlertTriangle,
  RefreshCw,
  Gauge,
  Sun,
  MapPin,
  ListTodo,
  Sunrise,
  Sunset,
  Cloud,
  CloudRain,
  Sprout,
  ShieldAlert,
  Bug,
  Leaf,
  CalendarDays,
  LineChart
} from 'lucide-react';
import { mockWeatherData } from './weatherMockData';

export default function WeatherPage() {
  const [selectedArea, setSelectedArea] = useState('b');
  const [forecastDays, setForecastDays] = useState('5');
  const { current, forecast, tips, alerts, areas } = mockWeatherData;

  const renderWeatherIcon = (iconName, className = "w-5 h-5") => {
    switch (iconName) {
      case 'cloud': return <Cloud className={className} />;
      case 'cloud-rain': return <CloudRain className={className} />;
      case 'sun': return <Sun className={className} />;
      default: return <CloudSun className={className} />;
    }
  };

  const getTipIcon = (type) => {
    switch (type) {
      case 'water': return <Droplets className="w-5 h-5 text-blue-500" />;
      case 'spray': return <ShieldAlert className="w-5 h-5 text-purple-500" />;
      case 'pest': return <Bug className="w-5 h-5 text-rose-500" />;
      case 'fertilize': return <Leaf className="w-5 h-5 text-emerald-500" />;
      default: return <Sprout className="w-5 h-5 text-emerald-500" />;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'Cao':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200 rounded-md">Cao</span>;
      case 'Trung bình':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 border border-amber-200 rounded-md">Trung bình</span>;
      case 'Thấp':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-md">Thấp</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      
      {/* ── HEADER ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/50 p-1">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-sky-200/50">
            <CloudSun size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-700 tracking-wider">
                THỜI TIẾT
              </span>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">Theo dõi thời tiết nông nghiệp</h1>
            </div>
            <p className="text-sm text-slate-600 max-w-xl">
              Xem thời tiết theo khu canh tác để đưa ra quyết định tưới tiêu, bón phân và chăm sóc cây phù hợp.
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-sm px-3 py-1.5 h-10">
            <MapPin size={16} className="text-slate-400 mr-2" />
            <select 
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 cursor-pointer p-0 pr-6"
            >
              {areas.map(area => (
                <option key={area.id} value={area.id}>{area.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-sm px-3 py-1.5 h-10">
            <CalendarDays size={16} className="text-slate-400 mr-2" />
            <select 
              value={forecastDays}
              onChange={(e) => setForecastDays(e.target.value)}
              className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 cursor-pointer p-0 pr-6"
            >
              <option value="5">5 ngày</option>
              <option value="7">7 ngày</option>
            </select>
          </div>
          <button className="flex items-center justify-center px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl transition-colors text-sm font-medium shadow-sm h-10">
            <RefreshCw size={16} className="mr-2 text-slate-400" />
            Cập nhật
          </button>
        </div>
      </div>

      {/* ── TODAY'S WEATHER ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 md:p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-12">
          
          {/* Main Info */}
          <div className="flex items-center gap-6 lg:w-1/3">
            <CloudSun size={80} strokeWidth={1.5} className="text-sky-500 shrink-0 drop-shadow-sm" />
            <div>
              <div className="text-5xl font-black text-slate-800 tracking-tighter mb-1">
                {current.temp}°
              </div>
              <div className="text-lg font-bold text-slate-700">{current.condition}</div>
              <div className="text-sm text-slate-500 mt-1">Cảm giác như {current.feelsLike}°C</div>
              <div className="text-xs text-slate-400 mt-1">Cập nhật lúc {current.updatedAt}</div>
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
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><CloudRain className="w-3.5 h-3.5 mr-1.5 text-indigo-400" /> Khả năng mưa</div>
              <div className="text-lg font-bold text-slate-800">{current.rainChance}%</div>
            </div>
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><Wind className="w-3.5 h-3.5 mr-1.5 text-teal-400" /> Gió</div>
              <div className="text-lg font-bold text-slate-800">{current.wind} <span className="text-xs font-normal text-slate-500">km/h</span></div>
            </div>
            <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
              <div className="text-slate-500 text-xs font-medium flex items-center mb-1.5"><Sun className="w-3.5 h-3.5 mr-1.5 text-amber-400" /> UV Index</div>
              <div className="text-lg font-bold text-slate-800">{current.uvLevel} <span className="text-xs font-normal text-slate-500">({current.uvIndex})</span></div>
            </div>
            
            <div className="col-span-2 md:col-span-4 grid grid-cols-2 gap-4 mt-2">
               <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50/30 border border-orange-100/50">
                  <span className="text-sm text-slate-600 flex items-center font-medium"><Sunrise className="w-4 h-4 mr-2 text-orange-400" /> Mặt trời mọc</span>
                  <span className="text-sm font-bold text-slate-800">{current.sunrise}</span>
               </div>
               <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50/30 border border-orange-100/50">
                  <span className="text-sm text-slate-600 flex items-center font-medium"><Sunset className="w-4 h-4 mr-2 text-orange-500" /> Mặt trời lặn</span>
                  <span className="text-sm font-bold text-slate-800">{current.sunset}</span>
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
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {forecast.map((day, idx) => (
            <div 
              key={idx} 
              className={`p-4 rounded-2xl border flex flex-col items-center text-center transition-all shadow-sm ${
                idx === 0 
                  ? 'bg-sky-50/80 border-sky-200' 
                  : 'bg-white border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <span className={`text-sm font-bold mb-1 ${idx === 0 ? 'text-sky-700' : 'text-slate-700'}`}>{day.dayName} {day.date}</span>
              {renderWeatherIcon(day.icon, `w-10 h-10 my-3 ${idx === 0 ? 'text-sky-500' : 'text-slate-400'}`)}
              <span className="text-sm font-semibold text-slate-800 mb-1">{day.condition}</span>
              <span className="text-lg font-bold text-slate-800 mb-2">
                {day.maxTemp}° <span className="text-sm font-medium text-slate-400 mx-1">/</span> <span className="text-sm font-medium text-slate-500">{day.minTemp}°</span>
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
              {tips.map((tip) => (
                <div key={tip.id} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50/50 border border-slate-100 hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                    {getTipIcon(tip.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-sm font-bold text-slate-800">{tip.title}</h3>
                      {getPriorityBadge(tip.priority)}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {tip.desc}
                    </p>
                  </div>
                </div>
              ))}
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
              <ul className="space-y-4">
                {alerts.map((alert) => (
                  <li key={alert.id} className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0"></div>
                    <p className="text-sm text-amber-900 font-medium leading-relaxed">
                      {alert.text}
                    </p>
                  </li>
                ))}
              </ul>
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
            
            <div className="space-y-4">
              {forecast.map((day, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-600 w-10">{day.date}</span>
                  <div className="flex-1 flex flex-col gap-1.5">
                    {/* Temp Bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-orange-400 h-full rounded-full" 
                          style={{ width: `${(day.maxTemp / 40) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 w-6 text-right">{day.maxTemp}°</span>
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
          </div>

        </div>
      </div>

    </div>
  );
}
