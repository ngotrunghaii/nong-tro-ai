import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import { useAuth } from '../contexts/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { getWeatherOverview } from '../services/weatherService';
import { Map, ShoppingBasket, Wallet, TrendingUp, Info, AlertTriangle, Loader2 } from 'lucide-react';

import OverviewHero from '../components/overview/OverviewHero';
import OverviewStatCard from '../components/overview/OverviewStatCard';
import OverviewActivityTimeline from '../components/overview/OverviewActivityTimeline';
import OverviewTaskPanel from '../components/overview/OverviewTaskPanel';
import OverviewCropStatus from '../components/overview/OverviewCropStatus';
import OverviewQuickActions from '../components/overview/OverviewQuickActions';
import OverviewRecentDiagnosis from '../components/overview/OverviewRecentDiagnosis';
import AssistantLauncher from '../components/layout/AssistantLauncher';
import { formatLedgerMoney as formatMoney, formatHarvestQuantitySummary, summarizeHarvestQuantities, LEDGER_ROUNDING_NOTE } from '../utils/harvestUnits';

export default function OverviewPageRoute() {
 const { sessionRevision } = useAuth();
 return <OverviewPage key={sessionRevision} />;
}

function OverviewPage() {
  const { openAssistant } = useOutletContext();
  const { user } = useAuth();
  const scope = useLedgerRequestScope();
  const userName = user?.fullName || 'Nông dân';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);

  const fetchData = useCallback(() => {
    const request = scope.begin('overview');
    return Promise.allSettled([dashboardService.getOverview(), getWeatherOverview().catch(() => null)])
      .then(([dashRes, weatherRes]) => {
        if (!scope.current(request)) return;
        if (dashRes.status !== 'fulfilled' || !dashRes.value?.success) throw new Error('Kh?ng th? t?i d? li?u t?ng quan');
        setDashboardData(dashRes.value.data || {});
        setWeatherData(weatherRes.status === 'fulfilled' && weatherRes.value?.success ? weatherRes.value.data : null);
      }).catch(err => {
        if (scope.current(request)) setError(err.message || 'Kh?ng th? t?i t?ng quan.');
      }).finally(() => { if (scope.current(request)) setLoading(false); });
  }, [scope]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div>
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-500">
          <Loader2 className="animate-spin mb-3 text-emerald-600" size={32} />
          <p className="text-sm font-medium">Đang tải dữ liệu tổng quan...</p>
        </div>
      </div>
      <AssistantLauncher onOpen={openAssistant} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex flex-col items-center justify-center text-center">
        <AlertTriangle className="text-rose-500 mb-3" size={40} />
        <h2 className="text-base sm:text-lg font-bold text-slate-800 mb-1">Lỗi tải dữ liệu</h2>
        <p className="text-slate-600 text-sm mb-4 max-w-md">{error}</p>
        <button
          onClick={() => { setLoading(true); setError(null); fetchData(); }}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors min-h-[44px]"
        >
          Thử lại
        </button>
        <div className="mt-4 w-full max-w-md"><AssistantLauncher onOpen={openAssistant} /></div>
      </div>
    );
  }

  const stats = dashboardData?.stats || { totalAreas: 0, totalCost: 0, totalHarvest: 0, totalHarvestQuantity: 0, estimatedProfit: 0 };
  const recentAreas = dashboardData?.recentAreas || [];
  const recentActivities = dashboardData?.recentActivities || [];
  const attentionItems = dashboardData?.attentionItems || [];
  const recentDiagnoses = dashboardData?.recentDiagnoses || [];

  return (
    <div className="space-y-3 sm:space-y-6 w-full max-w-full">
      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <OverviewHero userName={userName} weatherData={weatherData} stats={stats} attentionItems={attentionItems} />
      <details className="overview-info text-xs text-slate-600">
        <summary aria-label="Thông tin thống kê: tất cả khu đang theo dõi" className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-1">
          <span className="text-[13px] font-semibold">Tất cả khu đang theo dõi</span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center text-slate-500" title="Thông tin thống kê"><Info size={19} aria-hidden="true" /></span>
        </summary>
        <p className="rounded-xl border border-slate-200 bg-white p-3 leading-relaxed">Tất cả khu đang theo dõi. {LEDGER_ROUNDING_NOTE}</p>
      </details>

      {/* ── KPI STAT CARDS (2-COL GRID ON MOBILE) ────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4">
        <OverviewStatCard
          title="Khu canh tác"
          value={`${stats.totalAreas} khu`}
          subtext="Đang theo dõi"
          icon={Map}
          accent="emerald"
        />
        <OverviewStatCard
          title="Tổng chi phí"
          value={formatMoney(stats.totalCost)}
          subtext="Tất cả mùa vụ"
          icon={Wallet}
          accent="amber"
        />
        <OverviewStatCard
          title="Tổng thu hoạch"
          value={formatHarvestQuantitySummary(summarizeHarvestQuantities(stats.harvestQuantities || [{unit: 'kg', quantity: stats.totalHarvestQuantity}]))}
          subtext={`Thu: ${formatMoney(stats.totalHarvest)}`}
          icon={ShoppingBasket}
          accent="blue"
        />
        <OverviewStatCard
          title="Lợi nhuận tạm tính"
          value={`${stats.estimatedProfit > 0 ? '+' : ''}${formatMoney(stats.estimatedProfit)}`}
          subtext="Tạm tính đến nay"
          icon={TrendingUp}
          accent={stats.estimatedProfit >= 0 ? "emerald" : "red"}
        />
      </div>

      <AssistantLauncher onOpen={openAssistant} />

      {/* ── QUICK ACTIONS ────────────────────────────────────────────── */}
      <OverviewQuickActions />

      {/* ── CONTENT SECTION ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Task panel / Việc cần làm: col 4/12 */}
        <div className="lg:col-span-4 order-1 lg:order-2">
          <OverviewTaskPanel tasks={attentionItems} />
        </div>

        {/* Crop status: col 4/12 on lg */}
        <div className="lg:col-span-3 order-2 lg:order-3">
          <OverviewCropStatus areas={recentAreas} />
        </div>

        {/* Activity timeline: col 5/12 */}
        <div className="lg:col-span-5 order-3 lg:order-1">
          <OverviewActivityTimeline activities={recentActivities} />
        </div>
      </div>

      {/* ── RECENT DIAGNOSES ─────────────────────────────────────────── */}
      {recentDiagnoses && recentDiagnoses.length > 0 && (
        <OverviewRecentDiagnosis diagnoses={recentDiagnoses} />
      )}
    </div>
  );
}
