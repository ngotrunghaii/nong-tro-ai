import React, { useState, useEffect } from 'react';
import {
  Wallet, Wheat, TrendingUp, DollarSign, Search, Plus,
  BarChart3, CheckCircle2, Clock, Leaf, ArrowUpRight, CalendarDays, MapPin, Database, AlertCircle,
  Pencil, Trash2
} from 'lucide-react';
import apiClient from '../services/apiClient';
import ExpenseFormModal from '../components/costs/ExpenseFormModal';
import HarvestFormModal from '../components/costs/HarvestFormModal';

// ─── Demo Data (Chart and Efficiency section remain demo as requested) ────────────────
const DEMO_CHART = [
  { month: '12/25', cost: 8200000, revenue: 22000000 },
  { month: '01/26', cost: 9500000, revenue: 18500000 },
  { month: '02/26', cost: 7800000, revenue: 31000000 },
  { month: '03/26', cost: 11200000, revenue: 27500000 },
  { month: '04/26', cost: 9000000, revenue: 24000000 },
  { month: '05/26', cost: 12450000, revenue: 28750000 },
];

const AREA_EFFICIENCY = [
  { name: 'Vườn mì', revenue: 143700000, cost: 6050000, profit: 137650000, rate: 95.8 },
  { name: 'Ruộng lúa', revenue: 26600000, cost: 4100000, profit: 22500000, rate: 84.6 },
  { name: 'Vườn cam', revenue: 18700000, cost: 2300000, profit: 16400000, rate: 87.7 },
];

const maxChartVal = Math.max(...DEMO_CHART.map((d) => Math.max(d.cost, d.revenue)));

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) => (n || 0).toLocaleString('vi-VN') + ' đ';
const fmtQty = (n) => {
  if (!n || n <= 0) return '0 kg';
  if (n >= 1000) {
    return (n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tấn';
  }
  return n.toLocaleString('vi-VN') + ' kg';
};
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, iconBg, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between h-[110px]">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon size={20} />
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-0.5">{label}</p>
        <p className="text-xl font-extrabold text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SectionTitle({ title, sub, icon: Icon, iconColor }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2">
        {Icon && <Icon size={18} className={iconColor || "text-slate-500"} />}
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      </div>
      {sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CostsHarvestsPage() {
  const [search, setSearch] = useState('');
  const [areas, setAreas] = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');

  const [expenses, setExpenses] = useState({ items: [], summary: { totalAmount: 0, totalItems: 0 } });
  const [harvests, setHarvests] = useState({ items: [], summary: { totalQuantity: 0, totalRevenue: 0, totalItems: 0 } });

  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isHarvestModalOpen, setIsHarvestModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [editingHarvest, setEditingHarvest] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  const handleComingSoon = () => alert('Chức năng này sẽ được bổ sung ở bước tiếp theo.');

  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await apiClient.get('/cultivation-areas');
        const items = res.data?.data?.items || res.data?.data || [];
        setAreas(Array.isArray(items) ? items : []);
        if (Array.isArray(items) && items.length > 0) {
          setSelectedAreaId(items[0].id || items[0]._id);
        } else {
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Lỗi tải danh sách khu canh tác:', err);
        setApiError('Lỗi khi tải danh sách khu canh tác.');
        setIsLoading(false);
      }
    };
    fetchAreas();
  }, []);

  const reloadAreas = async () => {
    try {
      const res = await apiClient.get('/cultivation-areas');
      const items = res.data?.data?.items || res.data?.data || [];
      setAreas(Array.isArray(items) ? items : []);
    } catch (err) {
      console.error('Lỗi reload danh sách khu canh tác:', err);
    }
  };

  const reloadExpensesHarvests = async (areaId) => {
    const id = areaId || selectedAreaId;
    if (!id) return;
    setIsLoading(true);
    setApiError(null);
    try {
      const [expRes, harRes] = await Promise.all([
        apiClient.get(`/cultivation-areas/${id}/expenses`),
        apiClient.get(`/cultivation-areas/${id}/harvests`)
      ]);
      setExpenses(expRes.data?.data || { items: [], summary: { totalAmount: 0, totalItems: 0 } });
      setHarvests(harRes.data?.data || { items: [], summary: { totalQuantity: 0, totalRevenue: 0, totalItems: 0 } });
    } catch (err) {
      console.error('Lỗi tải dữ liệu chi phí và thu hoạch:', err);
      setApiError('Lỗi khi tải dữ liệu chi phí và thu hoạch. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedAreaId) return;
    reloadExpensesHarvests(selectedAreaId);
  }, [selectedAreaId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExpenseSaved = () => {
    reloadExpensesHarvests();
    setSuccessToast(editingExpense ? 'Đã cập nhật chi phí.' : 'Đã ghi chi phí mới.');
    setTimeout(() => setSuccessToast(''), 3000);
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  };

  const handleDeleteExpense = async (expense) => {
    const expenseId = expense.id || expense._id;
    if (!window.confirm('Bạn có chắc muốn xóa khoản chi phí này không?')) return;
    try {
      await apiClient.patch(`/cultivation-areas/${selectedAreaId}/expenses/${expenseId}/archive`);
      setSuccessToast('Đã xóa chi phí.');
      setTimeout(() => setSuccessToast(''), 3000);
      reloadExpensesHarvests();
    } catch (err) {
      console.error('Lỗi khi xóa chi phí:', err);
      alert(err.response?.data?.message || 'Xóa thất bại. Vui lòng thử lại.');
    }
  };

  const handleHarvestSaved = () => {
    reloadExpensesHarvests();
    setSuccessToast(editingHarvest ? 'Đã cập nhật thu hoạch.' : 'Đã ghi thu hoạch mới.');
    setTimeout(() => setSuccessToast(''), 3000);
  };

  const handleEditHarvest = (harvest) => {
    setEditingHarvest(harvest);
    setIsHarvestModalOpen(true);
  };

  const handleDeleteHarvest = async (harvest) => {
    const harvestId = harvest.id || harvest._id;
    if (!window.confirm('Bạn có chắc muốn xóa dữ liệu thu hoạch này không?')) return;
    try {
      await apiClient.patch(`/cultivation-areas/${selectedAreaId}/harvests/${harvestId}/archive`);
      setSuccessToast('Xóa thu hoạch thành công.');
      setTimeout(() => setSuccessToast(''), 3000);
      reloadExpensesHarvests();
    } catch (err) {
      console.error('Lỗi khi xóa thu hoạch:', err);
      alert(err.response?.data?.message || 'Xóa thất bại. Vui lòng thử lại.');
    }
  };

  const selectedArea = Array.isArray(areas) ? areas.find(a => (a.id || a._id) === selectedAreaId) : null;
  const selectedAreaName = selectedArea?.name || '';

  const expenseItems = Array.isArray(expenses?.items) ? expenses.items : (Array.isArray(expenses) ? expenses : []);
  const filteredExpenses = expenseItems.filter((c) => {
    const searchText = (c?.title || c?.category || '').toLowerCase();
    return searchText.includes(search.toLowerCase());
  });

  const harvestItems = Array.isArray(harvests?.items) ? harvests.items : (Array.isArray(harvests) ? harvests : []);
  const filteredHarvests = harvestItems.filter((h) => {
    const searchText = (h?.title || '').toLowerCase();
    return searchText.includes(search.toLowerCase());
  });

  const totalExpense = filteredExpenses.reduce((sum, c) => sum + (Number(c?.amount) || 0), 0);
  const totalHarvestQuantity = filteredHarvests.reduce((sum, h) => sum + (Number(h?.quantity) || 0), 0);
  const totalRevenue = filteredHarvests.reduce((sum, h) => {
    const rev = h?.totalRevenue !== undefined && h?.totalRevenue !== null
      ? Number(h.totalRevenue)
      : (Number(h?.quantity) || 0) * (Number(h?.unitPrice) || 0);
    return sum + (isNaN(rev) ? 0 : rev);
  }, 0);
  const profit = totalRevenue - totalExpense;



  return (
    <div className="w-full px-6 py-6 space-y-6">

      {/* ── Dashboard Header Card ────────────────────────────────────────── */}
      <div className="rounded-3xl border border-slate-200 shadow-sm bg-gradient-to-r from-emerald-50 via-white to-lime-50 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Left: Title area */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Wallet size={20} className="text-emerald-600" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full">
                Chi phí &amp; Thu hoạch
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mt-3">
              Quản lý chi phí &amp; thu hoạch
            </h1>
            <p className="text-slate-500 mt-1.5 text-sm max-w-lg">
              Theo dõi chi phí, sản lượng thu hoạch và hiệu quả kinh tế theo từng khu canh tác.
            </p>
            {/* Chips */}
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm">
                <CalendarDays size={13} className="text-slate-400" /> Cập nhật mới nhất
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm">
                <MapPin size={13} className="text-slate-400" /> {areas.length} khu canh tác
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full shadow-sm">
                <Database size={13} className="text-emerald-500" /> Dữ liệu thực
              </span>
            </div>
          </div>

          {/* Right: Action buttons */}
          <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full lg:w-auto">
            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-sm font-bold transition-colors border border-emerald-200 w-full sm:w-auto"
            >
              <Plus size={15} /> Ghi chi phí
            </button>
            <button
              onClick={() => { setEditingHarvest(null); setIsHarvestModalOpen(true); }}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm w-full sm:w-auto"
            >
              <Plus size={15} /> Ghi thu hoạch
            </button>
          </div>
        </div>
      </div>

      {successToast && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 flex items-center gap-2 font-semibold text-sm">
          <span>✓</span> {successToast}
        </div>
      )}

      {apiError && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle size={20} />
          <span>{apiError}</span>
        </div>
      )}

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <StatCard icon={Wallet} iconBg="bg-red-100 text-red-600" label="Chi phí khu vực" value={fmt(totalExpense)} />
        <StatCard icon={Wheat} iconBg="bg-amber-100 text-amber-600" label="Sản lượng khu vực" value={fmtQty(totalHarvestQuantity)} />
        <StatCard icon={DollarSign} iconBg="bg-blue-100 text-blue-600" label="Doanh thu khu vực" value={fmt(totalRevenue)} />
        <StatCard icon={TrendingUp} iconBg="bg-emerald-100 text-emerald-600" label="Lợi nhuận dự kiến" value={fmt(profit)} />
      </div>

      {/* ── Filter Bar ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-3 sm:p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center w-full">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm giao dịch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/20 min-h-[44px]"
            />
          </div>
          <select
            value={selectedAreaId}
            onChange={(e) => setSelectedAreaId(e.target.value)}
            className="w-full sm:w-auto px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-emerald-500 min-h-[44px] cursor-pointer"
          >
            {areas.length === 0 && <option value="">Không có khu canh tác</option>}
            {areas.map(a => (
              <option key={a.id || a._id} value={a.id || a._id}>{a.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Tables & Mobile Cards row ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">

        {/* Cost section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[280px]">
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center">
            <SectionTitle title="Chi phí gần đây" icon={Wallet} iconColor="text-red-500" />
            {isLoading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto flex-1">
            {!isLoading && filteredExpenses.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm flex items-center justify-center h-full">
                Chưa có khoản chi phí nào
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide border-b border-slate-100">
                    <th className="text-left px-5 py-3">Hạng mục</th>
                    <th className="text-left px-3 py-3">Khu</th>
                    <th className="text-right px-3 py-3">Số tiền</th>
                    <th className="text-center px-3 py-3">Ngày</th>
                    <th className="text-center px-3 py-3">T.Thái</th>
                    <th className="text-center px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((c) => (
                    <tr key={c.id || c._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-5 py-3.5 font-bold text-slate-800">{c.title}</td>
                      <td className="px-3 py-3.5 text-slate-600">{selectedAreaName}</td>
                      <td className="px-3 py-3.5 text-right font-extrabold text-red-600 whitespace-nowrap">{fmt(c.amount)}</td>
                      <td className="px-3 py-3.5 text-center text-slate-500 whitespace-nowrap">{formatDate(c.expenseDate)}</td>
                      <td className="px-3 py-3.5 text-center whitespace-nowrap">
                        {c.paymentStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 size={12} /> Đã TT
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Clock size={12} /> Chờ TT
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditExpense(c)}
                            title="Sửa chi phí"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(c)}
                            title="Xóa chi phí"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile Card View (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100 flex-1 p-2">
            {!isLoading && filteredExpenses.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                Chưa có khoản chi phí nào
              </div>
            ) : (
              filteredExpenses.map((c) => (
                <div key={c.id || c._id} className="p-3 bg-slate-50/50 rounded-xl mb-2 border border-slate-100 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-slate-800 text-sm">{c.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatDate(c.expenseDate)} • {selectedAreaName}</p>
                    </div>
                    <p className="font-black text-red-600 text-sm whitespace-nowrap">{fmt(c.amount)}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-1">
                    <div>
                      {c.paymentStatus === 'paid' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 size={12} /> Đã thanh toán
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          <Clock size={12} /> Chưa thanh toán
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditExpense(c)}
                        className="p-2 rounded-lg bg-emerald-50 text-emerald-700 min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="Sửa chi phí"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteExpense(c)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="Xóa chi phí"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 sm:px-6 py-3 bg-red-50/50 border-t border-red-100 text-xs sm:text-sm font-bold text-red-700 flex justify-end items-center">
            <span>Tổng chi phí: <span className="text-sm sm:text-base ml-1.5">{fmt(totalExpense)}</span></span>
          </div>
        </div>

        {/* Harvest section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[280px]">
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center">
            <SectionTitle title="Thu hoạch gần đây" icon={Wheat} iconColor="text-amber-500" />
            {isLoading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto flex-1">
            {!isLoading && filteredHarvests.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm flex items-center justify-center h-full">
                Chưa có dữ liệu thu hoạch
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide border-b border-slate-100">
                    <th className="text-left px-5 py-3">Tiêu đề</th>
                    <th className="text-left px-3 py-3">Khu</th>
                    <th className="text-right px-3 py-3">KL (kg)</th>
                    <th className="text-right px-3 py-3">Đơn giá</th>
                    <th className="text-right px-3 py-3">Doanh thu</th>
                    <th className="text-center px-3 py-3">Ngày</th>
                    <th className="text-center px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHarvests.map((h) => (
                    <tr key={h.id || h._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-5 py-3.5 font-bold text-slate-800">{h.title}</td>
                      <td className="px-3 py-3.5 text-slate-600">{selectedAreaName}</td>
                      <td className="px-3 py-3.5 text-right text-slate-700 font-medium whitespace-nowrap">{(h.quantity || 0).toLocaleString('vi-VN')}</td>
                      <td className="px-3 py-3.5 text-right text-slate-600 whitespace-nowrap">{fmt(h.unitPrice)}</td>
                      <td className="px-3 py-3.5 text-right font-extrabold text-emerald-700 whitespace-nowrap">{fmt(h.totalRevenue)}</td>
                      <td className="px-3 py-3.5 text-center text-slate-500 whitespace-nowrap">{formatDate(h.harvestDate)}</td>
                      <td className="px-2 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditHarvest(h)}
                            title="Sửa thu hoạch"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteHarvest(h)}
                            title="Xóa thu hoạch"
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile Card View (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100 flex-1 p-2">
            {!isLoading && filteredHarvests.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                Chưa có dữ liệu thu hoạch
              </div>
            ) : (
              filteredHarvests.map((h) => (
                <div key={h.id || h._id} className="p-3 bg-slate-50/50 rounded-xl mb-2 border border-slate-100 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-slate-800 text-sm">{h.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatDate(h.harvestDate)} • {selectedAreaName}</p>
                    </div>
                    <p className="font-black text-emerald-700 text-sm whitespace-nowrap">{fmt(h.totalRevenue)}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-1">
                    <div className="text-xs text-slate-600">
                      <span className="font-bold">{(h.quantity || 0).toLocaleString('vi-VN')} kg</span> • Đơn giá: {fmt(h.unitPrice)}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditHarvest(h)}
                        className="p-2 rounded-lg bg-emerald-50 text-emerald-700 min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="Sửa thu hoạch"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteHarvest(h)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="Xóa thu hoạch"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 sm:px-6 py-3 bg-emerald-50/50 border-t border-emerald-100 text-xs sm:text-sm font-bold text-emerald-700 flex justify-end items-center">
            <span>Tổng doanh thu: <span className="text-sm sm:text-base ml-1.5">{fmt(totalRevenue)}</span></span>
          </div>
        </div>
      </div>

      {/* ── Chart (Dữ liệu minh họa) ─────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 relative">
        <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
          <BarChart3 size={11} /> Dữ liệu minh họa
        </div>
        <SectionTitle title="Biểu đồ chi phí & doanh thu theo tháng" sub="Dữ liệu minh họa — So sánh chi phí và doanh thu trong 6 tháng gần nhất." />
        <div className="flex gap-4 mb-6 text-xs font-bold">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Chi phí</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Doanh thu</span>
        </div>
        <div className="flex items-end gap-4 h-56 overflow-x-auto pb-2">
          {DEMO_CHART.map((d) => {
            const costPct = Math.round((d.cost / maxChartVal) * 100);
            const revPct = Math.round((d.revenue / maxChartVal) * 100);
            return (
              <div key={d.month} className="flex-1 min-w-[70px] flex flex-col items-center gap-2">
                <div className="flex items-end gap-1.5 h-44 w-full justify-center">
                  <div
                    className="w-6 bg-red-400 rounded-t-md transition-all hover:opacity-80"
                    style={{ height: `${costPct}%` }}
                    title={`Chi phí: ${d.cost.toLocaleString()} đ`}
                  />
                  <div
                    className="w-6 bg-emerald-500 rounded-t-md transition-all hover:opacity-80"
                    style={{ height: `${revPct}%` }}
                    title={`Doanh thu: ${d.revenue.toLocaleString()} đ`}
                  />
                </div>
                <span className="text-xs text-slate-500 font-bold whitespace-nowrap">{d.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Area Efficiency ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 relative">
        <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
          <BarChart3 size={11} /> Dữ liệu minh họa
        </div>
        <SectionTitle
          title="Hiệu quả theo khu canh tác"
          sub="Dữ liệu minh họa — Tổng hợp lợi nhuận và tỷ suất sinh lời theo từng khu."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {AREA_EFFICIENCY.map((a) => (
            <div key={a.name} className="bg-slate-50/50 rounded-2xl border border-slate-100 p-5 hover:border-emerald-100 transition-colors">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shadow-sm">
                  <Leaf size={18} />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">{a.name}</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Doanh thu</span>
                  <span className="font-bold text-slate-800">{a.revenue.toLocaleString()} đ</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Chi phí</span>
                  <span className="font-bold text-red-600">{a.cost.toLocaleString()} đ</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Lợi nhuận</span>
                  <span className="font-bold text-emerald-700 text-base">{a.profit.toLocaleString()} đ</span>
                </div>
                <div className="pt-4 mt-2 border-t border-slate-200 border-dashed">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wide">Tỷ suất sinh lời</span>
                    <span className="font-extrabold text-emerald-600 text-lg">{a.rate}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${a.rate}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* ── Expense Form Modal ────────────────────────────────────────────── */}
      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        onClose={() => { setIsExpenseModalOpen(false); setEditingExpense(null); }}
        areas={areas}
        defaultAreaId={selectedAreaId}
        onSuccess={handleExpenseSaved}
        onAreasRefresh={reloadAreas}
        editingExpense={editingExpense}
      />

      {/* ── Harvest Form Modal ────────────────────────────────────────────── */}
      <HarvestFormModal
        isOpen={isHarvestModalOpen}
        onClose={() => { setIsHarvestModalOpen(false); setEditingHarvest(null); }}
        areas={areas}
        defaultAreaId={selectedAreaId}
        onSuccess={handleHarvestSaved}
        editingHarvest={editingHarvest}
      />
    </div>
  );
}
