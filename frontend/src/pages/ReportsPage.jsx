import { useAuth } from '../contexts/AuthContext';
import DateInput from '../components/ui/DateInput';
import { reportDateInputValidity } from '../utils/dateInput';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Filter,
  TrendingUp,
  Wallet,
  Wheat,
  CircleDollarSign,
  PieChart as PieChartIcon,
  Loader2,
  FileText,
  Download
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

import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import apiClient from '../services/apiClient';
import { reportService } from '../services/reportService';
import { formatMoney } from '../utils/formatUtils';
import { formatHarvestQuantity, summarizeHarvestQuantities, formatHarvestQuantitySummary, LEDGER_ROUNDING_NOTE } from '../utils/harvestUnits';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b', '#0ea5e9'];

export default function ReportsPageRoute() {
 const { sessionRevision } = useAuth();
 return <ReportsPage key={sessionRevision} />;
}

function ReportsPage() {
  const dateFiltersRef = useRef(null);
  const scope = useLedgerRequestScope();
  const [filterArea, setFilterArea] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dateRangeError, setDateRangeError] = useState(null);
  
  const [areas, setAreas] = useState([]);
  const [areasError, setAreasError] = useState(false);
  const lastParamsRef = useRef({});
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Fetch areas across pages (backend caps limit at 50)
  const [areasAttempt, setAreasAttempt] = useState(0);
  const readAreas = useCallback(async request => {
    const items = [];
    for (let page = 1; ; page++) {
      const response = await apiClient.get('/cultivation-areas', { params: { page, limit: 50 } });
      if (!scope.current(request)) return null;
      const data = response.data?.data;
      items.push(...(data?.items || []));
      if (!data?.pagination?.hasNextPage && !(page < data?.pagination?.totalPages)) return items;
    }
  }, [scope]);
  useEffect(() => {
    const request = scope.begin('areas');
    const fetchAreas = async () => {
      try {
        const items = await readAreas(request);
        if (items) { setAreas(items); setAreasError(false); }
      } catch (err) {
        console.error('Failed to fetch areas:', err);
        if (scope.current(request)) setAreasError(true);
      }
    };
    fetchAreas();
  }, [scope, readAreas, areasAttempt]);

  const validateDateRange = () => {
    if (!reportDateInputValidity(dateFiltersRef.current)) return false;
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setDateRangeError('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
      return false;
    }
    setDateRangeError(null);
    return true;
  };

  const loadReport = useCallback(params => {
    const request = scope.begin('report');
    lastParamsRef.current = params;
    return reportService.getReportSummary(params).then(response => {
      if (scope.current(request)) setReportData(response);
    }).catch(err => {
      if (scope.current(request)) {
        setReportData(null);
        setError(err.response?.data?.message || 'Không thể tải dữ liệu báo cáo. Vui lòng thử lại.');
      }
    }).finally(() => { if (scope.current(request)) setLoading(false); });
  }, [scope]);
  useEffect(() => { loadReport({}); }, [loadReport]);

  const fetchReport = () => {
    if (!validateDateRange()) return;
    const params = {};
    if (filterArea !== 'all') params.cultivationAreaId = filterArea;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    setLoading(true); setError(null);
    return loadReport(params);
  };

  const handleRetry = () => {
    if (areasError) setAreasAttempt(value => value + 1);
    if (error) { setLoading(true); setError(null); loadReport(lastParamsRef.current); }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const handleResetFilters = () => {
    setDateRangeError(null);
    setFilterArea('all');
    setDateFrom('');
    setDateTo('');
    setLoading(true); setError(null); loadReport({});
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  };

  const prepareExportData = async (params, request) => {
    // Without the area list the file would silently miss its areas, so load it again first.
    const exportAreas = areasError ? await readAreas(request) : areas;
    if (!exportAreas) return null;
    const currentSummary = await reportService.getReportSummary(params);
    if (!scope.current(request)) return null;
    const readAll = async type => {
      const rows = [];
      for (let page = 1; ; page++) {
        const result = await reportService.getReportDetails({ ...params, type, page, limit: 100 });
        if (!scope.current(request)) return null;
        if (!Array.isArray(result?.data) || !Number.isInteger(result?.pagination?.totalPages)) throw new Error('Invalid export pagination');
        rows.push(...result.data);
        if (page >= result.pagination.totalPages) return rows;
      }
    };
    const [fullExpenses, fullHarvests] = await Promise.all([readAll('expense'), readAll('harvest')]);
    if (!scope.current(request)) return null;
    const uniqueExpenses = new Set(fullExpenses.map(r => String(r._id || r.id))).size;
    const uniqueHarvests = new Set(fullHarvests.map(r => String(r._id || r.id))).size;
    if (
      fullExpenses.length !== currentSummary.summary.expenseCount ||
      fullHarvests.length !== currentSummary.summary.harvestCount ||
      uniqueExpenses !== fullExpenses.length ||
      uniqueHarvests !== fullHarvests.length
    ) {
      throw new Error('Export changed while loading. Retry.');
    }
    const areaId = params.cultivationAreaId || 'all';
    const targetArea = exportAreas.find(a => String(a.id || a._id) === String(areaId));
    return {
      ...currentSummary, expenses: fullExpenses, harvests: fullHarvests,
      areas: areaId === 'all' ? exportAreas : (targetArea ? [targetArea] : []),
      filters: { ...params, cultivationAreaId: areaId, areaId, area: areaId === 'all' ? 'Tất cả khu canh tác' : targetArea?.name }
    };
  };

  const exportReport = async kind => {
    const request = scope.claim('export');
    if (!request) return;
    const isCurrent = () => scope.current(request);
    // Export the applied filter shown in the cards, not an unapplied edit in the form.
    const applied = reportData?.filters || {};
    const params = Object.fromEntries(Object.entries(applied).filter(([, value]) => value && value !== 'all'));
    if (kind === 'pdf') setExportingPdf(true); else setExportingExcel(true);
    try {
      const data = await prepareExportData(params, request);
      if (!data || !isCurrent()) return;
      if (kind === 'pdf') {
        const { exportReportToPdf } = await import('../features/reports/utils/exportReportPdf.js');
        if (isCurrent()) await exportReportToPdf(data, { isCurrent });
      } else {
        const { exportReportToExcel } = await import('../features/reports/utils/exportReportExcel.js');
        if (isCurrent()) await exportReportToExcel(data, {}, { isCurrent });
      }
    } catch {
      if (isCurrent()) alert('Không thể xuất báo cáo đầy đủ. Vui lòng thử lại.');
    } finally {
      if (isCurrent()) { scope.release(request); setExportingPdf(false); setExportingExcel(false); }
    }
  };
  const handleExportPdf = () => exportReport('pdf');
  const handleExportExcel = () => exportReport('xlsx');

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

  const { summary, monthlyComparison, expenseCategories, harvestQuantities, recentExpenses, recentHarvests } = reportData || {};
  const hasData = summary && (
    summary.totalExpenses > 0 || 
    summary.totalRevenue > 0 || 
    summary.expenseCount > 0 || 
    summary.harvestCount > 0 || 
    (recentExpenses && recentExpenses.length > 0) || 
    (recentHarvests && recentHarvests.length > 0)
  );

  const isFiltered = Object.values(reportData?.filters || {}).some(value => value && value !== 'all');

  return (
    <div className="w-full space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-slate-600 bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase tracking-wider">
                <PieChartIcon size={12} />
                Báo cáo
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
              Báo cáo sản xuất & mùa vụ
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Theo dõi chi phí, doanh thu và hiệu quả canh tác
            </p>
          </div>
          {hasData && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto md:shrink-0">
              <button
                onClick={handleExportExcel}
                disabled={exportingExcel || exportingPdf}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs sm:text-sm font-bold hover:bg-emerald-100 transition-colors disabled:opacity-50 min-h-[44px]"
              >
                {exportingExcel ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                {exportingExcel ? 'Đang xuất...' : 'Xuất Excel'}
              </button>
              <button
                onClick={handleExportPdf}
                disabled={exportingExcel || exportingPdf}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs sm:text-sm font-bold hover:bg-blue-100 transition-colors disabled:opacity-50 min-h-[44px]"
              >
                {exportingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                {exportingPdf ? 'Đang xuất...' : 'Xuất PDF'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <h2 className="text-xs sm:text-sm font-bold text-slate-700 mb-3 flex items-center gap-2 uppercase tracking-wider">
          <Filter size={15} className="text-slate-400" />
          Lọc dữ liệu báo cáo
        </h2>
        <p className="text-xs text-slate-500 mb-2">{reportData?.filters?.cultivationAreaId ? (areas.find(a => (a.id || a._id) === reportData.filters.cultivationAreaId)?.name || 'Khu đã chọn') : 'Tất cả khu canh tác'}. {LEDGER_ROUNDING_NOTE}</p>
        <form ref={dateFiltersRef} onSubmit={handleFilterSubmit} className="flex flex-col md:flex-row items-stretch md:items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Khu canh tác</label>
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-700 focus:outline-none focus:border-emerald-500 min-h-[44px] cursor-pointer"
            >
              <option value="all">Tất cả khu canh tác</option>
              {areas.map(a => (
                <option key={a.id || a._id} value={a.id || a._id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Từ ngày</label>
            <DateInput
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setDateRangeError(null); }}
              aria-describedby={dateRangeError ? 'report-date-range-error' : undefined}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-700 focus:outline-none focus:border-emerald-500 min-h-[44px]"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Đến ngày</label>
            <DateInput
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setDateRangeError(null); }}
              aria-describedby={dateRangeError ? 'report-date-range-error' : undefined}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-700 focus:outline-none focus:border-emerald-500 min-h-[44px]"
            />
          </div>
          <div className="flex items-center gap-2 pt-1 md:pt-0">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 md:flex-none px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 min-h-[44px]"
            >
              Xem báo cáo
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={loading}
              className="flex-1 md:flex-none px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 min-h-[44px]"
            >
              Đặt lại
            </button>
          </div>
        </form>
        {dateRangeError && <p id="report-date-range-error" role="alert" className="text-rose-500 text-xs sm:text-sm mt-3 font-medium">{dateRangeError}</p>}
        {(error || areasError) && (
          <p role="alert" className="text-rose-500 text-xs sm:text-sm mt-3 font-medium">
            {error || 'Không thể tải danh sách khu canh tác.'}
            <button type="button" onClick={handleRetry} className="ml-2 min-h-[36px] font-bold underline">Thử lại</button>
          </p>
        )}
      </div>

        {!hasData && error ? null : !hasData ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <FileText size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">{isFiltered ? 'Không có dữ liệu phù hợp với bộ lọc' : 'Chưa có dữ liệu'}</h3>
            <p className="text-sm text-slate-500 max-w-md">
              {isFiltered
                ? 'Không có khoản chi phí hay đợt thu hoạch nào khớp với khu và khoảng thời gian đã chọn.'
                : 'Bạn chưa có ghi nhận chi phí hay đợt thu hoạch nào.'}
            </p>
          </div>
        ) : (
          <>
            {/* THỐNG KÊ TỔNG QUAN (CARDS) */}
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col col-span-1 min-[480px]:col-span-2 lg:col-span-1">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lợi nhuận dự kiến</div>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <TrendingUp size={16} />
                  </div>
                </div>
                <div className={`text-xl font-bold tracking-tight mb-1 ${summary?.projectedProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {formatMoney(summary?.projectedProfit)}
                </div>
                <div className="text-xs text-slate-400 mt-auto">Tổng thu - Tổng chi</div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tiền thu được</div>
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <CircleDollarSign size={16} />
                  </div>
                </div>
                <div className="text-lg md:text-xl font-bold text-slate-800 tracking-tight mb-1">
                  {formatMoney(summary?.totalRevenue)}
                </div>
                <div className="text-xs text-slate-400 mt-auto">Doanh thu tạm tính</div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tiền đã chi</div>
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
                    <Wallet size={16} />
                  </div>
                </div>
                <div className="text-lg md:text-xl font-bold text-slate-800 tracking-tight mb-1">
                  {formatMoney(summary?.totalExpenses)}
                </div>
                <div className="text-xs text-slate-400 mt-auto">Tổng chi phí</div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Số đợt thu hoạch</div>
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                    <Wheat size={16} />
                  </div>
                </div>
                <div className="text-lg md:text-xl font-bold text-slate-800 tracking-tight mb-1">
                  {summary?.harvestCount || 0} đợt
                </div>
                <div className="text-xs text-slate-400 mt-auto">
                  {formatHarvestQuantitySummary(summarizeHarvestQuantities(harvestQuantities || []))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Số khoản chi</div>
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                    <FileText size={16} />
                  </div>
                </div>
                <div className="text-lg md:text-xl font-bold text-slate-800 tracking-tight mb-1">
                  {summary?.expenseCount || 0} khoản
                </div>
                <div className="text-xs text-slate-400 mt-auto">Chi phí đã ghi nhận</div>
              </div>
            </div>

            {/* BIỂU ĐỒ */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              
              {/* Biểu đồ chi phí và doanh thu */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 flex flex-col overflow-hidden">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Thu - Chi theo tháng</h3>
                  <p className="text-xs text-slate-500 mt-0.5">So sánh chi phí và doanh thu hàng tháng</p>
                </div>
                <div className="flex-1 min-h-[300px] w-full" style={{ marginLeft: '-20px' }}>
                  {monthlyComparison?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300} minHeight={280}>
                      <BarChart data={monthlyComparison} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="month"
                          axisLine={{ stroke: '#e2e8f0' }}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#64748b' }}
                          dy={10}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#64748b' }}
                          tickFormatter={(val) => val >= 1000000 ? `${(val/1000000).toFixed(0)}tr` : val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}
                        />
                        <Tooltip 
                          cursor={{ fill: '#f8fafc' }}
                          formatter={(value) => formatMoney(value)}
                          labelFormatter={(label) => `Tháng ${label}`}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                        />
                        <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }} />
                        <Bar dataKey="expenses" name="Chi phí" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="revenue" name="Doanh thu" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-400 text-sm">Chưa có dữ liệu biểu đồ</div>
                  )}
                </div>
              </div>

              {/* Biểu đồ cơ cấu chi phí */}
              <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Cơ cấu chi phí</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Tỷ trọng các loại chi phí</p>
                </div>
                <div className="flex-1 min-h-[220px] w-full flex items-center justify-center relative">
                  {expenseCategories?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={240} minHeight={220}>
                      <PieChart>
                        <Pie
                          data={expenseCategories}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="amount"
                          stroke="#fff"
                          strokeWidth={2}
                        >
                          {expenseCategories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value, name, props) => [`${formatMoney(value)} (${props.payload.percentage}%)`, name]}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px', padding: '8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-400 text-sm">Chưa có chi phí</div>
                  )}
                </div>
                <div className="mt-4 max-h-48 overflow-y-auto pr-2">
                  <div className="space-y-3">
                    {expenseCategories?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                          <span className="text-slate-700 truncate max-w-[120px]" title={item.category}>{item.category}</span>
                        </div>
                        <span className="font-semibold text-slate-800">{item.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* DANH SÁCH GẦN ĐÂY */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
              {loading && <div className="absolute inset-0 bg-white/50 z-10 rounded-xl" />}
              
              {/* Chi phí gần đây */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="text-sm font-bold text-slate-800">Khoản chi gần đây</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left whitespace-nowrap">
                    <thead className="bg-slate-50/80 text-[11px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Ngày</th>
                        <th className="px-5 py-3 font-semibold">Khoản chi</th>
                        <th className="px-5 py-3 font-semibold">Khu vực</th>
                        <th className="px-5 py-3 font-semibold text-right">Số tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentExpenses?.length > 0 ? (
                        recentExpenses.map((item) => (
                          <tr key={item._id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-5 py-3 text-slate-500">{formatDate(item.expenseDate)}</td>
                            <td className="px-5 py-3 font-medium text-slate-700">{item.title}</td>
                            <td className="px-5 py-3 text-slate-500">{item.cultivationArea?.name || '-'}</td>
                            <td className="px-5 py-3 font-bold text-orange-600 text-right">{formatMoney(item.amount)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-5 py-8 text-center text-sm text-slate-400">
                            Không có khoản chi nào
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Thu hoạch gần đây */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="text-sm font-bold text-slate-800">Thu hoạch gần đây</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left whitespace-nowrap">
                    <thead className="bg-slate-50/80 text-[11px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Ngày</th>
                        <th className="px-5 py-3 font-semibold">Đợt thu</th>
                        <th className="px-5 py-3 font-semibold text-right">Sản lượng</th>
                        <th className="px-5 py-3 font-semibold text-right">Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentHarvests?.length > 0 ? (
                        recentHarvests.map((item) => (
                          <tr key={item._id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-5 py-3 text-slate-500">{formatDate(item.harvestDate)}</td>
                            <td className="px-5 py-3 font-medium text-slate-700">{item.title}</td>
                            <td className="px-5 py-3 text-slate-700 text-right">{formatHarvestQuantity(item.quantity, item.unit)}</td>
                            <td className="px-5 py-3 font-bold text-blue-600 text-right">{formatMoney(item.totalRevenue || (item.quantity * item.unitPrice))}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-5 py-8 text-center text-sm text-slate-400">
                            Không có đợt thu hoạch nào
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </>
        )}
      </div>
  );
}
