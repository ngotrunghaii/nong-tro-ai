import React from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Map, Leaf, AlertTriangle, LayoutGrid } from "lucide-react";
import cultivationHeroBg from "../../assets/images/cultivation/cultivation-hero-bg.png";

function buildStatCards(stats) {
  return [
    {
      value: stats ? String(stats.totalAreas) : "–",
      label: "Khu canh tác",
      sub: "Đang theo dõi",
      icon: LayoutGrid,
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
    },
    {
      value: stats ? `${stats.totalArea} ha` : "–",
      label: "Tổng diện tích",
      sub: "Canh tác",
      icon: Map,
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      value: stats ? String(stats.uniqueCropTypes) : "–",
      label: "Loại cây trồng",
      sub: "Chính",
      icon: Leaf,
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
    },
    {
      value: stats ? String(stats.alerts) : "0",
      label: "Cảnh báo",
      sub: "Hiện tại",
      icon: AlertTriangle,
      iconBg: "bg-red-100",
      iconColor: "text-red-500",
    },
  ];
}

export default function CultivationHero({ onAddNew, stats }) {
  const navigate = useNavigate();
  const statCards = buildStatCards(stats);

  const handleAddNew = () => {
    navigate('/cultivation-areas/create');
    if (onAddNew) onAddNew();
  };
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/30 shadow-[0_20px_60px_rgba(15,23,42,0.16)]">
      {/* Ảnh thật, không còn dùng backgroundImage */}
      <img
        src={cultivationHeroBg}
        alt="Khu canh tác Nông Trợ AI"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Overlay bên trái để chữ đọc được, nhưng vẫn thấy ảnh */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/55 to-emerald-950/10" />

      {/* Lớp tối nhẹ phía dưới để ảnh có chiều sâu */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-emerald-950/40 to-transparent" />

      <div className="relative z-10 grid min-h-[260px] sm:min-h-[330px] grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
        {/* Left content */}
        <div className="flex max-w-2xl flex-col justify-center">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-black uppercase tracking-[0.28em] text-emerald-300">
              Khu canh tác
            </span>
          </div>

          <h1 className="max-w-xl text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black leading-tight tracking-tight text-white drop-shadow-sm">
            Quản lý khu canh tác
            <span className="block text-emerald-300">
              tất cả trong tầm tay
            </span>
          </h1>

          <p className="mt-5 max-w-lg text-sm leading-7 text-emerald-50/90">
            Theo dõi, cập nhật và quản lý thông tin các ruộng, rẫy, vườn của
            hộ nông dân một cách dễ dàng và hiệu quả.
          </p>

          <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row flex-wrap gap-3">
            <button
              type="button"
              onClick={handleAddNew}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 min-h-[48px]"
            >
              <Plus size={18} />
              Thêm khu canh tác mới
            </button>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-extrabold text-white backdrop-blur transition hover:bg-white/15 min-h-[48px]"
            >
              <Map size={18} />
              Xem bản đồ
            </button>
          </div>
        </div>

        {/* Right stat cards */}
        <div className="hidden items-center justify-end lg:flex">
          <div className="grid w-full max-w-[360px] grid-cols-2 gap-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/60 bg-white/90 p-5 shadow-xl shadow-emerald-950/10 backdrop-blur-md"
                >
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${stat.iconBg} ${stat.iconColor}`}
                  >
                    <Icon size={20} />
                  </div>

                  <p className="text-3xl font-black leading-none text-slate-950">
                    {stat.value}
                  </p>

                  <p className="mt-2 text-sm font-extrabold text-slate-800">
                    {stat.label}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {stat.sub}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}