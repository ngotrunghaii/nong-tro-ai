import React, { useState } from 'react';
import {
  Download,
  Calendar,
  Filter,
  TrendingUp,
  TrendingDown,
  Wallet,
  Wheat,
  CircleDollarSign,
  PieChart as PieChartIcon,
  AlertCircle,
  CheckCircle2,
  Info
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

import { exportReportToPdf } from '../features/reports/utils/exportReportPdf';

// ─── MOCK DATA ──────────────────────────────────────────────────────────────

const reportData = {
  reportTitle: 'BÁO CÁO TỔNG QUAN CANH TÁC',
  reportCode: `NT-REPORT-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`,
  generatedAt: new Date().toLocaleDateString('vi-VN'),
  generatedBy: 'Nguyen Van A',
  role: 'Farmer',
  filters: {
    period: '6 tháng gần đây',
    area: 'Tất cả khu canh tác',
    crop: 'Tất cả loại cây'
  },
  summary: 'Trong 6 tháng gần đây, hệ thống ghi nhận tổng chi phí 12.500.000đ và doanh thu ước tính 28.000.000đ. Lợi nhuận tạm tính đạt 15.500.000đ, trong đó Vườn mì là khu canh tác có hiệu quả tốt nhất.',
  overview: [
    {
      title: 'Tổng chi phí',
      value: '12.500.000đ',
      trend: '+5%',
      trendType: 'up',
      icon: Wallet,
      color: 'text-slate-600',
      footer: 'Đã ghi nhận 18 khoản chi',
    },
    {
      title: 'Tổng thu hoạch',
      value: '3.2 tấn',
      trend: '+12%',
      trendType: 'up',
      icon: Wheat,
      color: 'text-slate-600',
      footer: 'Từ 6 đợt thu hoạch',
    },
    {
      title: 'Doanh thu ước tính',
      value: '28.000.000đ',
      trend: '+8%',
      trendType: 'up',
      icon: CircleDollarSign,
      color: 'text-slate-600',
      footer: 'Tính theo giá bán dự kiến',
    },
    {
      title: 'Lợi nhuận tạm tính',
      value: '15.500.000đ',
      trend: '+15%',
      trendType: 'up',
      icon: TrendingUp,
      color: 'text-slate-600',
      footer: 'Chưa bao gồm chi phí phát sinh',
    }
  ],
  monthlyData: [
    { name: 'T1', cost: 2.0, revenue: 0 },
    { name: 'T2', cost: 1.5, revenue: 0 },
    { name: 'T3', cost: 3.0, revenue: 0 },
    { name: 'T4', cost: 2.5, revenue: 5.0 },
    { name: 'T5', cost: 1.0, revenue: 8.0 },
    { name: 'T6', cost: 2.5, revenue: 15.0 },
  ],
  costStructure: [
    { name: 'Phân bón', value: 36, color: '#64748b', note: 'Chiếm tỷ trọng cao nhất' },
    { name: 'Nhân công', value: 24, color: '#94a3b8', note: 'Cần theo dõi theo mùa vụ' },
    { name: 'Giống cây', value: 16, color: '#cbd5e1', note: 'Ổn định' },
    { name: 'Thuốc BVTV', value: 12, color: '#e2e8f0', note: 'Cần dùng đúng liều lượng' },
    { name: 'Tưới tiêu', value: 8, color: '#f1f5f9', note: 'Phụ thuộc thời tiết' },
    { name: 'Khác', value: 4, color: '#f8fafc', note: 'Chi phí nhỏ' },
  ],
  areaPerformance: [
    {
      id: 1,
      name: 'Vườn mì',
      crop: 'Mì / Sắn',
      area: '1.000 m²',
      cost: '4.200.000đ',
      harvest: '1.2 tấn',
      profit: '7.800.000đ',
      status: 'Hiệu quả tốt',
      statusColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      note: 'Thu hoạch ổn định',
    },
    {
      id: 2,
      name: 'Ruộng lúa',
      crop: 'Lúa',
      area: '2.000 m²',
      cost: '5.500.000đ',
      harvest: '1.5 tấn',
      profit: '6.300.000đ',
      status: 'Ổn định',
      statusColor: 'bg-blue-50 text-blue-700 border-blue-100',
      note: 'Chi phí phân bón cao',
    },
    {
      id: 3,
      name: 'Bến chò',
      crop: 'Bắp',
      area: '800 m²',
      cost: '2.800.000đ',
      harvest: '0.5 tấn',
      profit: '1.400.000đ',
      status: 'Cần theo dõi',
      statusColor: 'bg-amber-50 text-amber-700 border-amber-100',
      note: 'Cần kiểm tra sâu bệnh',
    },
  ],
  insights: [
    {
      type: 'warning',
      priority: 'Cần theo dõi',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      text: 'Chi phí phân bón chiếm tỷ trọng cao nhất trong kỳ báo cáo.',
    },
    {
      type: 'success',
      priority: 'Tốt',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      text: 'Vườn mì đang có lợi nhuận tốt nhất, có thể dùng làm khu tham chiếu.',
    },
    {
      type: 'normal',
      priority: 'Bình thường',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      text: 'Khu bến chò có lợi nhuận thấp, nên kiểm tra lại chi phí và tình trạng cây.',
    },
    {
      type: 'normal',
      priority: 'Bình thường',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      text: 'Một số khu canh tác có lịch sử chẩn đoán AI, nên kiểm tra định kỳ.',
    }
  ],
  notes: [
    'Dữ liệu trong báo cáo được tổng hợp từ các thông tin người dùng đã nhập vào hệ thống.',
    'Doanh thu và lợi nhuận là số liệu tạm tính phục vụ quản lý canh tác.',
    'Kết quả chẩn đoán AI chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.'
  ]
};
  {
    title: 'Tổng chi phí',
    value: '12.500.000đ',
    trend: '+5%',
    trendType: 'up',
    icon: Wallet,
    color: 'text-slate-600',
    footer: 'Đã ghi nhận 18 khoản chi',
  },
  {
    title: 'Tổng thu hoạch',
    value: '3.2 tấn',
    trend: '+12%',
    trendType: 'up',
    icon: Wheat,
    color: 'text-slate-600',
    footer: 'Từ 6 đợt thu hoạch',
  },
  {
    title: 'Doanh thu ước tính',
    value: '28.000.000đ',
    trend: '+8%',
    trendType: 'up',
    icon: CircleDollarSign,
    color: 'text-slate-600',
    footer: 'Tính theo giá bán dự kiến',
  },
  {
    title: 'Lợi nhuận tạm tính',
    value: '15.500.000đ',
    trend: '+15%',
    trendType: 'up',
    icon: TrendingUp,
    color: 'text-slate-600',
    footer: 'Chưa bao gồm chi phí phát sinh',
  },
];

const MONTHLY_DATA = [
  { name: 'T1', cost: 2.0, revenue: 0 },
  { name: 'T2', cost: 1.5, revenue: 0 },
  { name: 'T3', cost: 3.0, revenue: 0 },
  { name: 'T4', cost: 2.5, revenue: 5.0 },
  { name: 'T5', cost: 1.0, revenue: 8.0 },
  { name: 'T6', cost: 2.5, revenue: 15.0 },
];

const COST_BREAKDOWN = [
  { name: 'Phân bón', value: 36, color: '#64748b' }, // slate-500
  { name: 'Nhân công', value: 24, color: '#94a3b8' }, // slate-400
  { name: 'Giống cây', value: 16, color: '#cbd5e1' }, // slate-300
  { name: 'Thuốc BVTV', value: 12, color: '#e2e8f0' }, // slate-200
  { name: 'Tưới tiêu', value: 8, color: '#f1f5f9' }, // slate-100
  { name: 'Khác', value: 4, color: '#f8fafc' }, // slate-50
];

const AREA_REPORTS = [
  {
    id: 1,
    name: 'Vườn mì',
    crop: 'Mì / Sắn',
    area: '1.000 m²',
    cost: '4.200.000đ',
    harvest: '1.2 tấn',
    profit: '7.800.000đ',
    status: 'Hiệu quả tốt',
    statusColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    note: 'Thu hoạch ổn định',
  },
  {
    id: 2,
    name: 'Ruộng lúa',
    crop: 'Lúa',
    area: '2.000 m²',
    cost: '5.500.000đ',
    harvest: '1.5 tấn',
    profit: '6.300.000đ',
    status: 'Ổn định',
    statusColor: 'bg-blue-50 text-blue-700 border-blue-100',
    note: 'Chi phí phân bón cao',
  },
  {
    id: 3,
    name: 'Bến chò',
    crop: 'Bắp',
    area: '800 m²',
    cost: '2.800.000đ',
    harvest: '0.5 tấn',
    profit: '1.400.000đ',
    status: 'Cần theo dõi',
    statusColor: 'bg-amber-50 text-amber-700 border-amber-100',
    note: 'Cần kiểm tra sâu bệnh',
  },
];

const MANAGEMENT_INSIGHTS = [
  {
    type: 'warning',
    priority: 'Cần theo dõi',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    text: 'Chi phí phân bón chiếm tỷ trọng cao nhất trong kỳ báo cáo (36%), cần rà soát lại định mức sử dụng.',
  },
  {
    type: 'success',
    priority: 'Tốt',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    text: 'Vườn mì đang có lợi nhuận tốt nhất, có thể dùng làm khu tham chiếu cho các mùa vụ sau.',
  },
  {
    type: 'normal',
    priority: 'Bình thường',
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    text: 'Khu bến chò có biên lợi nhuận thấp hơn trung bình, nên kiểm tra lại chi phí và tình trạng cây trồng.',
  }
];

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState('6_months');
  const [filterArea, setFilterArea] = useState('all');
  const [filterCrop, setFilterCrop] = useState('all');
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    if (isExporting) return;
    try {
      setIsExporting(true);
      await exportReportToPdf(reportData);
    } catch (error) {
      alert('Không thể xuất báo cáo. Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* ── HEADER ──────────────────────────────────────────────────────────── */}
        <div className="bg-white px-6 py-5 rounded-xl border border-slate-200">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-slate-500 bg-slate-100 border border-slate-200 text-[10px] font-semibold uppercase tracking-wider">
                  <PieChartIcon size={12} />
                  Báo cáo
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">
                Báo cáo tổng quan canh tác
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Tổng hợp dữ liệu chi phí, thu hoạch và hiệu quả sản xuất từ các khu canh tác đã ghi nhận.
              </p>
              
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <Calendar size={12} /> Cập nhật lần cuối: Hôm nay, 08:30
                </span>
                <span className="flex items-center gap-1">
                  <DatabaseIcon size={12} /> Nguồn dữ liệu: Chi phí, Thu hoạch, Nhật ký canh tác, Chẩn đoán AI
                </span>
              </div>
            </div>
            
            {/* Tóm tắt nhanh */}
            <div className="md:w-1/3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-700">Tóm tắt kỳ báo cáo:</span> Trong 6 tháng gần đây, hệ thống ghi nhận tổng chi phí 12.500.000đ và doanh thu ước tính 28.000.000đ. Lợi nhuận tạm tính đạt 15.500.000đ, trong đó Vườn mì là khu canh tác có hiệu quả tốt nhất.
            </div>
          </div>
        </div>

        {/* ── BỘ LỌC ───────────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            Điều kiện báo cáo
          </h2>
          <div className="flex flex-col md:flex-row items-end gap-4">
            <div className="w-full md:w-1/4">
              <label className="block text-xs font-medium text-slate-500 mb-1">Khu canh tác</label>
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm text-slate-700 focus:outline-none focus:border-slate-400 transition-colors"
              >
                <option value="all">Tất cả khu canh tác</option>
                <option value="vườn mì">Vườn mì</option>
                <option value="ruộng lúa">Ruộng lúa</option>
                <option value="bến chò">Bến chò</option>
              </select>
            </div>
            <div className="w-full md:w-1/4">
              <label className="block text-xs font-medium text-slate-500 mb-1">Loại cây</label>
              <select
                value={filterCrop}
                onChange={(e) => setFilterCrop(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm text-slate-700 focus:outline-none focus:border-slate-400 transition-colors"
              >
                <option value="all">Tất cả loại cây</option>
                <option value="mì">Mì / Sắn</option>
                <option value="lúa">Lúa</option>
                <option value="bắp">Bắp</option>
              </select>
            </div>
            <div className="w-full md:w-1/4">
              <label className="block text-xs font-medium text-slate-500 mb-1">Khoảng thời gian</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm text-slate-700 focus:outline-none focus:border-slate-400 transition-colors"
              >
                <option value="this_month">Tháng này</option>
                <option value="3_months">3 tháng gần đây</option>
                <option value="6_months">6 tháng gần đây</option>
                <option value="this_year">Năm nay</option>
              </select>
            </div>
            <div className="w-full md:w-1/4 md:text-right mt-4 md:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={15} className="text-slate-500" />
                {isExporting ? 'Đang tạo PDF...' : 'Xuất báo cáo PDF'}
              </button>
            </div>
          </div>
        </div>

        {/* ── THỐNG KÊ TỔNG QUAN (CARDS) ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {reportData.overview.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Icon size={16} className={stat.color} />
                    <span className="text-sm font-semibold">{stat.title}</span>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                    stat.trendType === 'up' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                  }`}>
                    {stat.trend}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mb-2">Từ dữ liệu 6 tháng gần đây</div>
                <div className="text-xl font-bold text-slate-800 tracking-tight mb-3">
                  {stat.value}
                </div>
                <div className="mt-auto pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                  {stat.footer}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── BIỂU ĐỒ ───────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Biểu đồ chi phí và doanh thu */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-800">Chi phí và doanh thu theo tháng</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Đơn vị: Triệu đồng</p>
            </div>
            <div className="flex-1 min-h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={{ stroke: '#e2e8f0' }} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    dx={-10}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    formatter={(value) => [`${value} triệu VNĐ`]}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Legend iconType="square" wrapperStyle={{ paddingTop: '20px', fontSize: '11px' }} />
                  <Bar dataKey="cost" name="Chi phí" fill="#94a3b8" radius={[2, 2, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="revenue" name="Doanh thu" fill="#334155" radius={[2, 2, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-600 italic">
                * Nhận xét: Doanh thu tăng mạnh trong tháng T6 do có đợt thu hoạch chính.
              </p>
            </div>
          </div>

          {/* Biểu đồ cơ cấu chi phí */}
          <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-800">Cơ cấu chi phí sản xuất</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Tỷ trọng các nhóm chi phí</p>
            </div>
            <div className="flex-1 min-h-[180px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reportData.costStructure}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="#fff"
                    strokeWidth={2}
                  >
                    {reportData.costStructure.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`${value}%`]}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', padding: '4px 8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4">
              <div className="space-y-2">
                {reportData.costStructure.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-600">{item.name}</span>
                    </div>
                    <span className="font-semibold text-slate-700">{item.value}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-600 italic">
                  * Nhận xét: Phân bón đang chiếm tỷ trọng cao nhất.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── BẢNG HIỆU QUẢ KHU CANH TÁC & CẢNH BÁO ───────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Bảng khu canh tác */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-800">
                Hiệu quả từng khu canh tác
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50/80 text-[11px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Khu canh tác</th>
                    <th className="px-5 py-3 font-semibold">Loại cây</th>
                    <th className="px-5 py-3 font-semibold text-right">Chi phí</th>
                    <th className="px-5 py-3 font-semibold text-right">Thu hoạch</th>
                    <th className="px-5 py-3 font-semibold text-right">Lợi nhuận</th>
                    <th className="px-5 py-3 font-semibold text-center">Tình trạng</th>
                    <th className="px-5 py-3 font-semibold">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportData.areaPerformance.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-700">{item.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">DT: {item.area}</div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{item.crop}</td>
                      <td className="px-5 py-3 font-medium text-slate-600 text-right">{item.cost}</td>
                      <td className="px-5 py-3 font-medium text-slate-600 text-right">{item.harvest}</td>
                      <td className="px-5 py-3 font-bold text-slate-700 text-right">{item.profit}</td>
                      <td className="px-5 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${item.statusColor}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[11px] text-slate-500">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Nhận định quản lý */}
          <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-800">
                Nhận định quản lý
              </h3>
            </div>
            <div className="p-5 space-y-4">
              {reportData.insights.map((sug, idx) => (
                <div key={idx} className="flex flex-col gap-1.5 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${sug.badgeClass}`}>
                      {sug.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {sug.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

// Icon Database mô phỏng từ lucide-react do thiếu import
const DatabaseIcon = ({ size, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
  </svg>
);
