import React from 'react';
import { BookOpen, MapPin, Calendar, AlertTriangle, CloudRain, Droplets } from 'lucide-react';
import { Link } from 'react-router-dom';
import overviewHeroBg from '../../assets/images/overview-hero-bg.png';

export default function OverviewHero({ userName, weatherData, stats, attentionItems }) {
  const areaCount = stats?.totalAreas || 3;
  const alertCount = attentionItems?.length || 1;
  const tempStr = weatherData?.current?.temperature ? `${weatherData.current.temperature}°C` : '24h tới';
  const humidityStr = weatherData?.current?.humidity ? `${weatherData.current.humidity}%` : '78%';

  const todayDate = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date());

  return (
    <div className="relative rounded-2xl overflow-hidden min-h-[180px] md:min-h-[300px]" style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>

      {/* ── Background image ───────────────────────────────────── */}
      <img
        src={overviewHeroBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* ── Overlay ─────────────────────────────────────────────── */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(2,20,12,0.92) 0%, rgba(4,40,22,0.85) 35%, rgba(5,55,30,0.50) 55%, rgba(5,55,30,0.08) 75%, transparent 100%)',
        }}
      />

      {/* ── Dot pattern ─────────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(209,250,229,0.15) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(90deg, black 0%, black 45%, transparent 70%)',
          WebkitMaskImage: 'linear-gradient(90deg, black 0%, black 45%, transparent 70%)',
        }}
      />

      {/* ── Main content ────────────────────────────────────────── */}
      <div className="relative z-10 flex min-h-[140px] sm:min-h-[210px] md:min-h-[300px] lg:min-h-[320px]">

        {/* Left: text + CTAs */}
        <div className="flex flex-col justify-center px-4 sm:px-5 md:px-8 lg:px-12 pt-3 sm:pt-6 md:pt-10 pb-3 sm:pb-5 md:pb-8 w-full lg:w-[55%]">

          {/* Eyebrow */}
          <div className="flex items-center gap-2 mb-1.5 md:mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">
              Quản lý canh tác
            </span>
          </div>

          {/* Title — luôn hiển thị, font nhỏ hơn ở mobile */}
          <h1 className="text-white leading-[1.15] mb-2 sm:mb-3 tracking-tight text-[22px] sm:text-[28px] md:text-[40px] lg:text-[48px] font-[800]">
            Tổng quan<br />
            <span className="text-emerald-400">canh tác hôm nay</span>
          </h1>

          {/* Description — ẩn ở mobile để tiết kiệm chiều cao */}
          <p className="hidden sm:block text-emerald-100/70 text-[14px] md:text-sm leading-relaxed mb-4 md:mb-7 max-w-sm">
            Theo dõi khu canh tác, mùa vụ, chi phí và cảnh báo quan trọng trong một màn hình.
          </p>

          {/* CTAs — 2 nút nằm ngang ngay cả ở mobile */}
          <div className="flex flex-row gap-2 sm:gap-3 mt-1.5 sm:mt-0 mb-2 sm:mb-5 md:mb-7">
            <Link
              to="/costs-harvests"
              className="flex items-center justify-center gap-1.5 sm:gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl text-[13px] sm:text-[15px] font-semibold transition-all min-h-[44px] flex-1 sm:flex-none"
              style={{ boxShadow: '0 2px 8px rgba(16,185,129,0.25)' }}
            >
              <BookOpen size={16} className="shrink-0" />
              <span className="sm:hidden">Nhật ký</span>
              <span className="hidden sm:inline">Ghi nhật ký mới</span>
            </Link>
            <Link
              to="/cultivation-areas"
              className="flex items-center justify-center gap-1.5 sm:gap-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl text-[13px] sm:text-[15px] font-bold transition-all backdrop-blur-sm min-h-[44px] flex-1 sm:flex-none"
            >
              <MapPin size={16} className="shrink-0" />
              <span className="sm:hidden">Canh tác</span>
              <span className="hidden sm:inline">Xem khu canh tác</span>
            </Link>
          </div>

          {/* Meta row — ẩn ở mobile để hero không quá cao */}
          <div className="hidden sm:flex flex-wrap gap-x-4 gap-y-2 text-[11px] sm:text-[12px] text-emerald-200/70">
            <span className="flex items-center gap-1.5">
              <Calendar size={12} className="text-emerald-400 shrink-0" />
              Cập nhật {todayDate}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={12} className="text-emerald-400 shrink-0" />
              {areaCount} khu đang theo dõi
            </span>
            {alertCount > 0 && (
              <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <AlertTriangle size={12} className="shrink-0" />
                {alertCount} cảnh báo
              </span>
            )}
          </div>
        </div>

        {/* Right: Floating info cards — chỉ desktop */}
        <div className="hidden lg:flex flex-col justify-center items-end pr-10 gap-3 w-[45%]">

          {/* Card 1: Thời tiết */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-6 py-4 shadow-xl border border-blue-100 flex items-center gap-3 min-w-[210px]">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <CloudRain size={20} />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Thời tiết</p>
              <p className="text-[15px] font-black text-slate-800">{tempStr}</p>
            </div>
          </div>

          {/* Card 2: Độ ẩm */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-6 py-4 shadow-xl border border-cyan-100 flex items-center gap-3 min-w-[210px]">
            <div className="w-10 h-10 bg-cyan-100 text-cyan-600 rounded-xl flex items-center justify-center shrink-0">
              <Droplets size={20} />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Độ ẩm</p>
              <p className="text-[15px] font-black text-slate-800">{humidityStr}</p>
            </div>
          </div>

          {/* Card 3: Cần chú ý */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-6 py-4 shadow-xl border border-emerald-100 flex items-center gap-3 min-w-[210px]">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">Cần chú ý</p>
              <p className="text-[15px] font-black text-slate-800">{alertCount > 0 ? `${alertCount} việc` : 'Tốt'}</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
