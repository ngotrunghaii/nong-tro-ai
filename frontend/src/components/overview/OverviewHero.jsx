import React from 'react';
import { BookOpen, MapPin, Calendar, AlertTriangle, CloudRain, Droplets, Leaf } from 'lucide-react';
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
    <div className="relative rounded-3xl overflow-hidden shadow-lg" style={{ minHeight: 320 }}>

      {/* ── Background image (object-cover, no stretch) ──────────── */}
      <img
        src={overviewHeroBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* ── Left-to-right dark overlay so text stays readable ─────── */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(2,20,12,0.96) 0%, rgba(4,40,22,0.90) 38%, rgba(5,55,30,0.60) 58%, rgba(5,55,30,0.10) 78%, transparent 100%)',
        }}
      />

      {/* ── Subtle dot pattern on dark side only ─────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(209,250,229,0.15) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(90deg, black 0%, black 45%, transparent 70%)',
          WebkitMaskImage: 'linear-gradient(90deg, black 0%, black 45%, transparent 70%)',
        }}
      />

      {/* ── Main content layer ────────────────────────────────────── */}
      <div className="relative z-10 flex min-h-[320px] lg:min-h-[340px]">

        {/* Left: text + CTAs */}
        <div className="flex flex-col justify-center px-8 lg:px-14 pt-14 pb-10 w-full lg:w-[55%]">

          {/* Eyebrow */}
          <div className="flex items-center gap-2 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">
              Nông Trợ AI
            </span>
          </div>

          {/* Title */}
          <h1 className="text-4xl lg:text-5xl font-black text-white leading-[1.1] mb-4 tracking-tight">
            Tổng quan<br />
            <span className="text-emerald-400">canh tác hôm nay</span>
          </h1>

          {/* Description */}
          <p className="text-emerald-100/70 text-sm leading-relaxed mb-7 max-w-sm">
            Theo dõi khu canh tác, mùa vụ, chi phí và cảnh báo quan trọng trong một màn hình.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3 mb-7">
            <Link to="/costs-harvests" className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg hover:shadow-emerald-500/30 transition-all">
              <BookOpen size={16} />
              Ghi nhật ký mới
            </Link>
            <Link
              to="/cultivation-areas"
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all backdrop-blur-sm"
            >
              <MapPin size={16} />
              Xem khu canh tác
            </Link>
          </div>

          {/* Meta row */}
          <div className="flex items-center flex-wrap gap-5 text-[12px] text-emerald-200/70">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="text-emerald-400" />
              Cập nhật {todayDate}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={13} className="text-emerald-400" />
              {areaCount} khu đang theo dõi
            </span>
            {alertCount > 0 && (
              <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <AlertTriangle size={13} />
                {alertCount} cảnh báo ưu tiên
              </span>
            )}
          </div>
        </div>

        {/* Right: Floating info cards (real React components, not in the image) */}
        <div className="hidden lg:flex flex-col justify-center items-end pr-10 gap-3 w-[45%]">

          {/* Card 1: Thời tiết */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3.5 shadow-xl border border-blue-100 flex items-center gap-3 min-w-[190px]">
            <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <CloudRain size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Thời tiết</p>
              <p className="text-sm font-black text-slate-800">{tempStr}</p>
            </div>
          </div>

          {/* Card 2: Độ ẩm */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3.5 shadow-xl border border-cyan-100 flex items-center gap-3 min-w-[190px]">
            <div className="w-9 h-9 bg-cyan-100 text-cyan-600 rounded-xl flex items-center justify-center shrink-0">
              <Droplets size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Độ ẩm</p>
              <p className="text-sm font-black text-slate-800">{humidityStr}</p>
            </div>
          </div>

          {/* Card 3: Thông báo */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3.5 shadow-xl border border-emerald-100 flex items-center gap-3 min-w-[190px]">
            <div className="w-9 h-9 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Cần chú ý</p>
              <p className="text-sm font-black text-slate-800">{alertCount > 0 ? `${alertCount} việc` : 'Tốt'}</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
