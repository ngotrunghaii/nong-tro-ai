import React, { useState } from 'react';
import {
  Wallet, Wheat, TrendingUp, DollarSign, Search, Plus,
  BarChart3, CheckCircle2, Clock, Leaf, ArrowUpRight,
} from 'lucide-react';
import heroImg from '../assets/costs-harvests-hero.png';

// ─── Demo Data ────────────────────────────────────────────────────────────────

const DEMO_COSTS = [
  { id: 1, name: 'Phân bón',    area: 'Vườn mì',    amount: 2500000, date: '14/05/2026', status: 'paid' },
  { id: 2, name: 'Thuốc sâu',  area: 'Ruộng lúa',  amount: 1850000, date: '13/05/2026', status: 'paid' },
  { id: 3, name: 'Nhân công',  area: 'Vườn mì',    amount: 2000000, date: '12/05/2026', status: 'paid' },
  { id: 4, name: 'Tưới nước',  area: 'Vườn cam',   amount:  750000, date: '10/05/2026', status: 'paid' },
  { id: 5, name: 'Phân bón',   area: 'Ruộng lúa',  amount: 3200000, date: '09/05/2026', status: 'pending' },
];

const DEMO_HARVESTS = [
  { id: 1, area: 'Vườn mì',   crop: 'Sầu riêng', qty: 1250, price: 60000, total: 75000000,  date: '14/05/2026' },
  { id: 2, area: 'Ruộng lúa', crop: 'Lúa',       qty: 2000, price:  7000, total: 14000000,  date: '12/05/2026' },
  { id: 3, area: 'Vườn cam',  crop: 'Cam sành',  qty:  850, price: 22000, total: 18700000,  date: '11/05/2026' },
  { id: 4, area: 'Vườn mì',   crop: 'Sầu riêng', qty: 1145, price: 60000, total: 68700000,  date: '07/05/2026' },
  { id: 5, area: 'Ruộng lúa', crop: 'Lúa',       qty: 1800, price:  7000, total: 12600000,  date: '05/05/2026' },
];

const DEMO_CHART = [
  { month: '12/25', cost: 8200000,  revenue: 22000000 },
  { month: '01/26', cost: 9500000,  revenue: 18500000 },
  { month: '02/26', cost: 7800000,  revenue: 31000000 },
  { month: '03/26', cost: 11200000, revenue: 27500000 },
  { month: '04/26', cost: 9000000,  revenue: 24000000 },
  { month: '05/26', cost: 12450000, revenue: 28750000 },
];

const AREA_EFFICIENCY = [
  { name: 'Vườn mì',   revenue: 143700000, cost: 6050000,  profit: 137650000, rate: 95.8 },
  { name: 'Ruộng lúa', revenue: 26600000,  cost: 4100000,  profit: 22500000,  rate: 84.6 },
  { name: 'Vườn cam',  revenue: 18700000,  cost: 2300000,  profit: 16400000,  rate: 87.7 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) => n.toLocaleString('vi-VN') + ' đ';
const fmtQty = (n) => n.toLocaleString('vi-VN') + ' kg';

const maxChartVal = Math.max(...DEMO_CHART.map((d) => Math.max(d.cost, d.revenue)));

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, iconBg, label, value, trend }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon size={20} />
        </div>
        <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
          <ArrowUpRight size={13} /> {trend}
        </span>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-1">{label}</p>
        <p className="text-xl font-extrabold text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SectionTitle({ title, sub }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      {sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CostsHarvestsPage() {
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');

  const handleComingSoon = () => alert('Chức năng này sẽ được bổ sung ở bước tiếp theo.');

  const filteredCosts = DEMO_COSTS.filter((c) => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.area.toLowerCase().includes(search.toLowerCase());
    const matchArea = areaFilter === 'all' || c.area === areaFilter;
    return matchSearch && matchArea;
  });

  const filteredHarvests = DEMO_HARVESTS.filter((h) => {
    const matchSearch = h.crop.toLowerCase().includes(search.toLowerCase()) || h.area.toLowerCase().includes(search.toLowerCase());
    const matchArea = areaFilter === 'all' || h.area === areaFilter;
    return matchSearch && matchArea;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="relative rounded-2xl overflow-hidden h-48 sm:h-56 flex items-center px-8 shadow-sm border border-slate-200"
        style={{ backgroundImage: `url(${heroImg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-white/85 via-white/60 to-transparent" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow">
              <Wallet size={20} className="text-white" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">Chi phí &amp; Thu hoạch</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 leading-tight">Quản lý chi phí &amp; thu hoạch</h1>
          <p className="text-slate-600 mt-1 text-sm max-w-md">
            Theo dõi chi phí, sản lượng thu hoạch và hiệu quả kinh tế theo từng khu canh tác.
          </p>
        </div>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet}    iconBg="bg-red-100 text-red-600"     label="Tổng chi phí tháng này"    value="12.450.000 đ"  trend="+8%" />
        <StatCard icon={Wheat}     iconBg="bg-amber-100 text-amber-600" label="Tổng sản lượng thu hoạch"  value="3.245 kg"      trend="+12%" />
        <StatCard icon={DollarSign} iconBg="bg-blue-100 text-blue-600"  label="Doanh thu tạm tính"        value="28.750.000 đ"  trend="+5%" />
        <StatCard icon={TrendingUp} iconBg="bg-emerald-100 text-emerald-600" label="Lợi nhuận dự kiến"  value="16.300.000 đ"  trend="+15%" />
      </div>

      {/* ── Filter Bar ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm giao dịch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Tất cả khu</option>
            <option value="Vườn mì">Vườn mì</option>
            <option value="Ruộng lúa">Ruộng lúa</option>
            <option value="Vườn cam">Vườn cam</option>
          </select>
          <select className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500">
            <option>Loại giao dịch</option>
            <option>Chi phí</option>
            <option>Thu hoạch</option>
          </select>
          <select className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500">
            <option>Tháng 05/2026</option>
            <option>Tháng 04/2026</option>
            <option>Tháng 03/2026</option>
            <option>Tháng 02/2026</option>
            <option>Tháng 01/2026</option>
            <option>Tháng 12/2025</option>
          </select>
          <select className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500">
            <option>Tất cả trạng thái</option>
            <option>Đã thanh toán</option>
            <option>Chờ thanh toán</option>
          </select>
          <div className="flex gap-2 ml-auto">
            <button
              onClick={handleComingSoon}
              className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-sm font-bold transition-colors"
            >
              <Plus size={15} /> Ghi chi phí
            </button>
            <button
              onClick={handleComingSoon}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm"
            >
              <Plus size={15} /> Ghi thu hoạch
            </button>
          </div>
        </div>
      </div>

      {/* ── Tables row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Cost table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <SectionTitle title="Chi phí gần đây" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Hạng mục</th>
                  <th className="text-left px-3 py-3">Khu</th>
                  <th className="text-right px-3 py-3">Số tiền</th>
                  <th className="text-center px-3 py-3">Ngày</th>
                  <th className="text-center px-3 py-3">T.Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCosts.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-semibold text-slate-800">{c.name}</td>
                    <td className="px-3 py-3 text-slate-600">{c.area}</td>
                    <td className="px-3 py-3 text-right font-bold text-red-600">{c.amount.toLocaleString()} đ</td>
                    <td className="px-3 py-3 text-center text-slate-500">{c.date}</td>
                    <td className="px-3 py-3 text-center">
                      {c.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 size={11} /> Đã TT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          <Clock size={11} /> Chờ TT
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-red-50 border-t border-red-100 text-sm font-bold text-red-700 text-right">
            Tổng chi phí hiển thị: 10.300.000 đ
          </div>
        </div>

        {/* Harvest table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <SectionTitle title="Thu hoạch gần đây" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Khu</th>
                  <th className="text-left px-3 py-3">Cây</th>
                  <th className="text-right px-3 py-3">KL (kg)</th>
                  <th className="text-right px-3 py-3">Đơn giá</th>
                  <th className="text-right px-3 py-3">Doanh thu</th>
                  <th className="text-center px-3 py-3">Ngày</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHarvests.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-semibold text-slate-800">{h.area}</td>
                    <td className="px-3 py-3 text-slate-600">{h.crop}</td>
                    <td className="px-3 py-3 text-right text-slate-700">{h.qty.toLocaleString()}</td>
                    <td className="px-3 py-3 text-right text-slate-600">{h.price.toLocaleString()}/kg</td>
                    <td className="px-3 py-3 text-right font-bold text-emerald-700">{h.total.toLocaleString()} đ</td>
                    <td className="px-3 py-3 text-center text-slate-500">{h.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-emerald-50 border-t border-emerald-100 text-sm font-bold text-emerald-700 text-right">
            Tổng doanh thu hiển thị: 189.000.000 đ
          </div>
        </div>
      </div>

      {/* ── Chart ────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <SectionTitle title="Biểu đồ chi phí & doanh thu theo tháng" sub="So sánh chi phí đã bỏ ra và doanh thu thu về trong 6 tháng gần nhất." />
        <div className="flex gap-4 mb-5 text-xs font-bold">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Chi phí</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Doanh thu</span>
        </div>
        <div className="flex items-end gap-4 h-48 overflow-x-auto pb-2">
          {DEMO_CHART.map((d) => {
            const costPct = Math.round((d.cost / maxChartVal) * 100);
            const revPct  = Math.round((d.revenue / maxChartVal) * 100);
            return (
              <div key={d.month} className="flex-1 min-w-16 flex flex-col items-center gap-1">
                <div className="flex items-end gap-1 h-36 w-full justify-center">
                  <div
                    className="w-5 bg-red-400 rounded-t-sm transition-all"
                    style={{ height: `${costPct}%` }}
                    title={`Chi phí: ${d.cost.toLocaleString()} đ`}
                  />
                  <div
                    className="w-5 bg-emerald-500 rounded-t-sm transition-all"
                    style={{ height: `${revPct}%` }}
                    title={`Doanh thu: ${d.revenue.toLocaleString()} đ`}
                  />
                </div>
                <span className="text-xs text-slate-500 font-medium whitespace-nowrap">{d.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Area Efficiency ──────────────────────────────────────────────── */}
      <div>
        <SectionTitle
          title="Hiệu quả theo khu canh tác"
          sub="Tổng hợp lợi nhuận và tỷ suất sinh lời theo từng khu."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {AREA_EFFICIENCY.map((a) => (
            <div key={a.name} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                  <Leaf size={16} />
                </div>
                <h3 className="font-extrabold text-slate-900">{a.name}</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Doanh thu</span>
                  <span className="font-bold text-slate-800">{a.revenue.toLocaleString()} đ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Chi phí</span>
                  <span className="font-bold text-red-600">{a.cost.toLocaleString()} đ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lợi nhuận</span>
                  <span className="font-bold text-emerald-700">{a.profit.toLocaleString()} đ</span>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-500 text-xs">Tỷ suất lợi nhuận</span>
                    <span className="font-extrabold text-emerald-600 text-base">{a.rate}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all"
                      style={{ width: `${a.rate}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Note ─────────────────────────────────────────────────────────── */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-3 text-sm text-blue-700 font-medium flex items-start gap-2">
        <BarChart3 size={16} className="shrink-0 mt-0.5" />
        Ghi chú: Đây là dữ liệu demo. Chức năng ghi chi phí và thu hoạch sẽ được bổ sung ở bước tiếp theo.
      </div>

    </div>
  );
}
