import { useState, useEffect } from 'react';
import {
  Calendar,
  Filter,
  TrendingUp,
  Wallet,
  Wheat,
  CircleDollarSign,
  PieChart as PieChartIcon,
  Loader2,
  FolderOpen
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

import apiClient from '../services/apiClient';
import { reportService } from '../services/reportService';
import { printReport } from '../features/reports/utils/printReport';

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState('6months');
  const [filterArea, setFilterArea] = useState('all');
  const [filterCrop, setFilterCrop] = useState('all');
  
  const [areas, setAreas] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  // Lấy danh sách khu canh tác cho bộ lọc
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const response = await apiClient.get('/cultivation-areas?limit=100');
        if (response.data?.data?.items) {
          setAreas(response.data.data.items);
        }
      } catch (err) {
        console.error('Failed to fetch areas:', err);
      }
    };
    fetchAreas();
  }, []);

  // Lấy dữ liệu báo cáo
  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = { period: timeRange };
        if (filterArea && filterArea !== 'all') params.cultivationAreaId = filterArea;
        if (filterCrop && filterCrop !== 'all') params.cropType = filterCrop;

        const data = await reportService.getOverviewReport(params);
        setReportData(data?.data);
      } catch (err) {
        console.error('Failed to fetch report:', err);
        setError('Không thể tải dữ liệu báo cáo. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [timeRange, filterArea, filterCrop]);

  const handleExportPDF = async () => {
    if (isExporting || !reportData) return;
    try {
      setIsExporting(true);
      await printReport(reportData);
    } catch (err) {
      console.error(err);
      alert('Không thể mở bản in báo cáo. Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading && !reportData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-500">
          <Loader2 className="animate-spin mb-4" size={32} />
          <p>Đang tải dữ liệu báo cáo...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-center max-w-sm w-full">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Filter size={24} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi tải dữ liệu</h3>
          <p className="text-sm text-slate-600">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-6 px-4 py-2 bg-emerald-600 text-white rounded font-medium text-sm hover:bg-emerald-700 w-full"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  // Determine an empty state if no areas exist overall
  const isCompletelyEmpty = areas.length === 0;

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
                {reportData?.reportTitle || 'Báo cáo tổng quan canh tác'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Tổng hợp dữ liệu chi phí, thu hoạch và hiệu quả sản xuất từ các khu canh tác đã ghi nhận.
              </p>
              
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <Calendar size={12} /> Cập nhật lần cuối: Hôm nay, {new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                </span>
                <span className="flex items-center gap-1">
                  <DatabaseIcon size={12} /> Nguồn dữ liệu: Chi phí, Thu hoạch, Nhật ký canh tác, Chẩn đoán AI
                </span>
              </div>
            </div>
            
            {/* Tóm tắt nhanh */}
            <div className="md:w-1/3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-700">Tóm tắt kỳ báo cáo:</span> {reportData?.summary}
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
                {areas.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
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
                <option value="cassava">Mì / Sắn</option>
                <option value="rice">Lúa</option>
                <option value="corn">Bắp</option>
                <option value="durian">Sầu riêng</option>
                <option value="coffee">Cà phê</option>
                <option value="vegetable">Rau màu</option>
                <option value="fruit">Cây ăn quả</option>
                <option value="pepper">Hồ tiêu</option>
                <option value="other">Khác</option>
              </select>
            </div>
            <div className="w-full md:w-1/4">
              <label className="block text-xs font-medium text-slate-500 mb-1">Thời gian</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm text-slate-700 focus:outline-none focus:border-slate-400 transition-colors"
              >
                <option value="month">1 tháng gần đây</option>
                <option value="3months">3 tháng gần đây</option>
                <option value="6months">6 tháng gần đây</option>
                <option value="year">1 năm qua</option>
                <option value="all">Toàn thời gian</option>
              </select>
            </div>
            <div className="w-full md:w-1/4 md:text-right mt-4 md:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting || loading || !reportData}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? <Loader2 size={15} className="animate-spin text-slate-500" /> : <FolderOpen size={15} className="text-slate-500" />}
                {isExporting ? 'Đang mở bản in...' : 'In / Xuất PDF'}
              </button>
            </div>
          </div>
        </div>

        {isCompletelyEmpty ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <PieChartIcon size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Chưa có đủ dữ liệu để tạo báo cáo chi tiết</h3>
            <p className="text-sm text-slate-500 max-w-md">
              Bạn cần thêm khu canh tác, chi phí, hoặc thu hoạch để hệ thống tổng hợp thành báo cáo hoàn chỉnh.
            </p>
          </div>
        ) : (
          <>
            {/* ── THỐNG KÊ TỔNG QUAN (CARDS) ───────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              {reportData?.overview.map((stat, idx) => {
                let Icon = Wallet;
                if (idx === 1) Icon = Wheat;
                if (idx === 2) Icon = CircleDollarSign;
                if (idx === 3) Icon = TrendingUp;

                return (
                  <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                    <div className="flex justify-between items-start mb-4">
                      <div className="text-sm font-semibold text-slate-600">{stat.title}</div>
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                        <Icon size={16} className="text-slate-500" />
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 mb-2">Dữ liệu {reportData?.filters?.period}</div>
                    <div className={`text-xl font-bold tracking-tight mb-3 ${stat.color}`}>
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              
              {/* Biểu đồ chi phí và doanh thu */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Chi phí và doanh thu theo tháng</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Đơn vị: VNĐ</p>
                </div>
                <div className="flex-1 min-h-[250px] w-full flex items-center justify-center">
                  {reportData?.monthlyFinance?.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reportData.monthlyFinance} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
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
                          tickFormatter={(val) => val >= 1000000 ? `${(val/1000000).toFixed(1)}M` : val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}
                        />
                        <Tooltip 
                          cursor={{ fill: '#f8fafc' }}
                          formatter={(value) => [`${value.toLocaleString('vi-VN')}đ`]}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                        />
                        <Legend iconType="square" wrapperStyle={{ paddingTop: '20px', fontSize: '11px' }} />
                        <Bar dataKey="cost" name="Chi phí" fill="#94a3b8" radius={[2, 2, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="revenue" name="Doanh thu" fill="#334155" radius={[2, 2, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-sm text-slate-400">Không có dữ liệu biểu đồ</span>
                  )}
                </div>
              </div>

              {/* Biểu đồ cơ cấu chi phí */}
              <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Cơ cấu chi phí sản xuất</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Tỷ trọng các nhóm chi phí</p>
                </div>
                <div className="flex-1 min-h-[180px] w-full flex items-center justify-center">
                  {reportData?.costStructure?.length > 0 ? (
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
                            <Cell key={`cell-${index}`} fill={entry.color || '#cbd5e1'} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value) => [`${value}%`]}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', padding: '4px 8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <span className="text-sm text-slate-400">Chưa có chi phí</span>
                  )}
                </div>
                <div className="mt-4">
                  <div className="space-y-2">
                    {reportData?.costStructure?.slice(0, 4).map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: item.color || '#cbd5e1' }} />
                          <span className="text-slate-600">{item.name}</span>
                        </div>
                        <span className="font-semibold text-slate-700">{item.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ── BẢNG HIỆU QUẢ KHU CANH TÁC & CẢNH BÁO ───────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              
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
                      {reportData?.areaPerformance?.length > 0 ? (
                        reportData.areaPerformance.map((item) => (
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
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="px-5 py-8 text-center text-sm text-slate-400">
                            Chưa có dữ liệu khu canh tác.
                          </td>
                        </tr>
                      )}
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
                  {reportData?.insights?.map((sug, idx) => (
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
          </>
        )}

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
