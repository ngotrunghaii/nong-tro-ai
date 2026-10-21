import { BookOpen, MapPin, Calendar, AlertTriangle, CloudRain, Droplets } from 'lucide-react';
import { Link } from 'react-router-dom';
import overviewHeroBg from '../../assets/images/overview-hero-bg.webp';

export default function OverviewHero({ userName, weatherData, stats, attentionItems }) {
  const areaCount = stats?.totalAreas || 0;
  const alertCount = attentionItems?.length || 0;
  const tempStr = Number.isFinite(weatherData?.current?.temperature) ? weatherData.current.temperature + '\u00b0C' : '--';
  const humidityStr = Number.isFinite(weatherData?.current?.humidity) ? weatherData.current.humidity + '%' : '--';

  const todayDate = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date());

  return (
    <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden min-h-[160px] sm:min-h-[220px] md:min-h-[280px] shadow-sm border border-emerald-950/10">

      {/* ── Background image ───────────────────────────────────── */}
      <img
        src={overviewHeroBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* ── Gradient Overlay ─────────────────────────────────────── */}
      <div className="overview-hero-overlay absolute inset-0" />

      {/* ── Dot pattern ─────────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(209,250,229,0.12) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'linear-gradient(90deg, black 0%, black 50%, transparent 80%)',
          WebkitMaskImage: 'linear-gradient(90deg, black 0%, black 50%, transparent 80%)',
        }}
      />

      {/* ── Main content ────────────────────────────────────────── */}
      <div className="relative z-10 flex items-center justify-between p-4 sm:p-6 md:p-8 lg:p-10 min-h-[160px] sm:min-h-[220px] md:min-h-[280px]">

        {/* Left: text + CTAs */}
        <div className="flex flex-col justify-center w-full lg:w-[60%]">

          {/* Eyebrow */}
          <div className="flex items-center gap-2 mb-1.5 sm:mb-2.5">
            <span className="hidden sm:block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="min-w-0 break-words text-sm sm:text-[11px] font-semibold sm:font-bold sm:uppercase sm:tracking-[0.2em] text-emerald-50 sm:text-emerald-300">
              {userName ? `Xin chào, ${userName}` : 'Quản lý canh tác'}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-white leading-tight mb-3 tracking-tight text-[22px] sm:text-2xl md:text-3xl lg:text-4xl font-extrabold">
            <span className="sm:hidden">Hôm nay canh tác thế nào?</span>
            <span className="hidden sm:inline">Tổng quan <span className="text-emerald-400">canh tác hôm nay</span></span>
          </h1>

          {/* Description */}
          <p className="hidden sm:block text-emerald-100/80 text-xs sm:text-sm leading-relaxed mb-4 md:mb-6 max-w-md">
            Theo dõi tình hình mùa vụ, chi phí và cảnh báo quan trọng trong một màn hình.
          </p>

          {/* CTAs */}
          <div className="flex items-center gap-2 sm:gap-3 mt-1 sm:mt-0">
            <Link
              to="/farming-logs"
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-white px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[44px] shadow-sm whitespace-nowrap"
            >
              <BookOpen size={16} className="shrink-0" />
              <span>Ghi nhật ký</span>
            </Link>
            <Link
              to="/cultivation-areas"
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 active:scale-98 border border-white/25 text-white px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-all backdrop-blur-xs min-h-[44px] whitespace-nowrap"
            >
              <MapPin size={16} className="shrink-0" />
              <span>Khu canh tác</span>
            </Link>
          </div>

          {/* Meta row */}
          <div className="hidden sm:flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-emerald-200/70 mt-3 md:mt-4">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="text-emerald-400 shrink-0" />
              {todayDate}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={13} className="text-emerald-400 shrink-0" />
              {areaCount} khu canh tác
            </span>
            {alertCount > 0 && (
              <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <AlertTriangle size={13} className="shrink-0" />
                {alertCount} việc cần chú ý
              </span>
            )}
          </div>
        </div>

        {/* Right: Floating info cards — hiển thị trên màn hình rộng */}
        <div className="hidden lg:flex flex-col justify-center items-end gap-2.5 w-[38%]">
          {/* Card 1: Thời tiết */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3 shadow-lg border border-blue-100 flex items-center gap-3 min-w-[200px]">
            <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <CloudRain size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Thời tiết</p>
              <p className="text-sm font-extrabold text-slate-800">{tempStr}</p>
              <p className="text-[10px] text-slate-500">{!weatherData ? 'Ch\u01b0a c\u00f3 d\u1eef li\u1ec7u th\u1eddi ti\u1ebft' : weatherData.location?.isFallback ? 'D\u1eef li\u1ec7u m\u00f4 ph\u1ecfng' : 'OpenWeather'}</p>
            </div>
          </div>

          {/* Card 2: Độ ẩm */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3 shadow-lg border border-cyan-100 flex items-center gap-3 min-w-[200px]">
            <div className="w-9 h-9 bg-cyan-100 text-cyan-600 rounded-xl flex items-center justify-center shrink-0">
              <Droplets size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Độ ẩm</p>
              <p className="text-sm font-extrabold text-slate-800">{humidityStr}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
