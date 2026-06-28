import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  TrendingDown,
  Wallet,
  Wheat,
  CircleDollarSign,
  PieChart as PieChartIcon,
  AlertTriangle,
  Lightbulb,
  Map,
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// ─── MOCK DATA ──────────────────────────────────────────────────────────────

const OVERVIEW_STATS = [
  {
    title: 'Tổng chi phí',
    value: '12.500.000đ',
    trend: '+5%',
    trendType: 'up', // chi phí tăng -> không tốt lắm nhưng vẫn là trend lên
    icon: Wallet,
    color: 'text-rose-600',
    bgColor: 'bg-rose-100',
  },
  {
    title: 'Tổng thu hoạch',
    value: '3.2 tấn',
    trend: '+12%',
    trendType: 'up',
    icon: Wheat,
    color: 'text-amber-600',
    bgColor: 'bg-amber-100',
  },
  {
    title: 'Doanh thu ước tính',
    value: '28.000.000đ',
    trend: '+8%',
    trendType: 'up',
    icon: CircleDollarSign,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100',
  },
  {
    title: 'Lợi nhuận tạm tính',
    value: '15.500.000đ',
    trend: '+15%',
    trendType: 'up',
    icon: TrendingUp,
    color: 'text-sky-600',
    bgColor: 'bg-sky-100',
  },
];

const MONTHLY_DATA = [
  { name: 'T1', cost: 2000000, revenue: 0 },
  { name: 'T2', cost: 1500000, revenue: 0 },
  { name: 'T3', cost: 3000000, revenue: 0 },
  { name: 'T4', cost: 2500000, revenue: 5000000 },
  { name: 'T5', cost: 1000000, revenue: 8000000 },
  { name: 'T6', cost: 2500000, revenue: 15000000 },
];

const COST_BREAKDOWN = [
  { name: 'Giống cây', value: 2000000, color: '#3b82f6' }, // blue
  { name: 'Phân bón', value: 4500000, color: '#eab308' }, // yellow
  { name: 'Thuốc BVTV', value: 1500000, color: '#ef4444' }, // red
  { name: 'Nhân công', value: 3000000, color: '#8b5cf6' }, // purple
  { name: 'Tưới tiêu', value: 1000000, color: '#0ea5e9' }, // sky
  { name: 'Khác', value: 500000, color: '#94a3b8' }, // slate
];

const AREA_REPORTS = [
  {
    id: 1,
    name: 'vườn mì',
    crop: 'Mì / Sắn',
    area: '1.000 m²',
    cost: '4.200.000đ',
    harvest: '1.2 tấn',
    profit: '7.800.000đ',
    status: 'Hiệu quả tốt',
    statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  {
    id: 2,
    name: 'ruộng lúa',
    crop: 'Lúa',
    area: '2.000 m²',
    cost: '5.500.000đ',
    harvest: '1.5 tấn',
    profit: '6.300.000đ',
    status: 'Ổn định',
    statusColor: 'bg-sky-100 text-sky-700 border-sky-200',
  },
  {
    id: 3,
    name: 'bến chò',
    crop: 'Bắp',
    area: '800 m²',
    cost: '2.800.000đ',
    harvest: '0.5 tấn',
    profit: '1.400.000đ',
    status: 'Cần theo dõi',
    statusColor: 'bg-amber-100 text-amber-700 border-amber-200',
  },
];

const SUGGESTIONS = [
  {
    icon: AlertTriangle,
    text: 'Chi phí phân bón chiếm tỷ trọng cao (36%), cần theo dõi để tối ưu lượng phân bón.',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    icon: Lightbulb,
    text: 'Vườn mì đang có lợi nhuận tốt nhất trong kỳ báo cáo (tỷ suất lợi nhuận cao).',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200'
  },
  {
    icon: Activity,
    text: 'Một số khu canh tác có lịch sử chẩn đoán AI về nấm bệnh, nên kiểm tra định kỳ.',
    color: 'text-sky-600',
    bgColor: 'bg-sky-50',
    borderColor: 'border-sky-200'
  }
];

// Formatter cho tooltip Recharts
const formatCurrency = (value) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState('6_months');
  const [filterArea, setFilterArea] = useState('all');
  const [filterCrop, setFilterCrop] = useState('all');

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* ── HEADER ──────────────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold tracking-wider mb-3">
              <PieChartIcon size={12} />
              BÁO CÁO
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              Báo cáo tổng quan canh tác
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Theo dõi chi phí, thu hoạch, lợi nhuận và hiệu quả từng khu canh tác.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="appearance-none pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-sm transition-all"
              >
                <option value="this_month">Tháng này</option>
                <option value="3_months">3 tháng gần đây</option>
                <option value="6_months">6 tháng gần đây</option>
                <option value="this_year">Năm nay</option>
              </select>
              <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
            <button className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm">
              <Download size={15} />
              Xuất báo cáo
            </button>
          </div>
        </div>

        {/* ── BỘ LỌC ───────────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 min-w-fit">
              <Filter size={16} className="text-slate-400" />
              Bộ lọc:
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
              >
                <option value="all">Tất cả khu canh tác</option>
                <option value="vườn mì">Vườn mì</option>
                <option value="ruộng lúa">Ruộng lúa</option>
                <option value="bến chò">Bến chò</option>
              </select>
              <select
                value={filterCrop}
                onChange={(e) => setFilterCrop(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
              >
                <option value="all">Tất cả loại cây</option>
                <option value="mì">Mì / Sắn</option>
                <option value="lúa">Lúa</option>
                <option value="bắp">Bắp</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── THỐNG KÊ TỔNG QUAN (CARDS) ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {OVERVIEW_STATS.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 flex flex-col hover:border-emerald-200 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${stat.bgColor} flex items-center justify-center`}>
                    <Icon size={20} className={stat.color} />
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-md ${
                    stat.trendType === 'up' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                  }`}>
                    {stat.trendType === 'up' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {stat.trend}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-500 mb-1">{stat.title}</p>
                <p className="text-2xl font-bold text-slate-800 tracking-tight">{stat.value}</p>
              </div>
            );
          })}
        </div>

        {/* ── BIỂU ĐỒ ───────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Biểu đồ chi phí và doanh thu */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 flex flex-col">
            <div className="mb-6">
              <h3 className="text-base font-bold text-slate-800">Chi phí và doanh thu theo tháng</h3>
              <p className="text-xs text-slate-500 mt-1">Đơn vị tính: VNĐ (Mẫu 6 tháng)</p>
            </div>
            <div className="flex-1 min-h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MONTHLY_DATA} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#64748b' }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    tickFormatter={(val) => `${val / 1000000}M`}
                    dx={-10}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f1f5f9' }}
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }} />
                  <Bar dataKey="cost" name="Chi phí" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="revenue" name="Doanh thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Biểu đồ cơ cấu chi phí */}
          <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 flex flex-col">
            <div className="mb-2">
              <h3 className="text-base font-bold text-slate-800">Cơ cấu chi phí</h3>
              <p className="text-xs text-slate-500 mt-1">Phân bổ chi phí theo danh mục</p>
            </div>
            <div className="flex-1 min-h-[250px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={COST_BREAKDOWN}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {COST_BREAKDOWN.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-3 mt-4">
              {COST_BREAKDOWN.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium text-slate-600 truncate">{item.name}</span>
                    <span className="text-[10px] font-bold text-slate-800">
                      {Math.round((item.value / 12500000) * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── BẢNG HIỆU QUẢ KHU CANH TÁC & CẢNH BÁO ───────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Bảng khu canh tác */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800 flex items-center">
                <Map size={18} className="mr-2 text-emerald-600" />
                Hiệu quả từng khu canh tác
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Khu canh tác</th>
                    <th className="px-6 py-4 font-semibold">Loại cây</th>
                    <th className="px-6 py-4 font-semibold text-right">Chi phí</th>
                    <th className="px-6 py-4 font-semibold text-right">Thu hoạch</th>
                    <th className="px-6 py-4 font-semibold text-right">Lợi nhuận</th>
                    <th className="px-6 py-4 font-semibold text-center">Tình trạng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AREA_REPORTS.map((item) => (
                    <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">{item.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Diện tích: {item.area}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700">
                          {item.crop}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-rose-600 text-right">{item.cost}</td>
                      <td className="px-6 py-4 font-medium text-slate-700 text-right">{item.harvest}</td>
                      <td className="px-6 py-4 font-bold text-emerald-600 text-right">{item.profit}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold border ${item.statusColor}`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cảnh báo / Nhận định */}
          <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-200/80 flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/30">
              <h3 className="text-base font-bold text-slate-800 flex items-center">
                <Lightbulb size={18} className="mr-2 text-amber-500" />
                Nhận định từ hệ thống
              </h3>
            </div>
            <div className="p-6 space-y-4">
              {SUGGESTIONS.map((sug, idx) => {
                const Icon = sug.icon;
                return (
                  <div key={idx} className={`p-4 rounded-xl border ${sug.borderColor} ${sug.bgColor} flex items-start gap-3`}>
                    <Icon size={18} className={`${sug.color} shrink-0 mt-0.5`} />
                    <p className={`text-sm font-medium ${sug.color} leading-relaxed`}>
                      {sug.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
