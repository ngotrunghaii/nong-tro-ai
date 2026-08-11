import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { getWeatherOverview } from '../services/weatherService';
import { Map, Calendar, Wallet, AlertTriangle, Loader2 } from 'lucide-react';

import OverviewHero from '../components/overview/OverviewHero';
import OverviewStatCard from '../components/overview/OverviewStatCard';
import OverviewActivityTimeline from '../components/overview/OverviewActivityTimeline';
import OverviewTaskPanel from '../components/overview/OverviewTaskPanel';
import OverviewCropStatus from '../components/overview/OverviewCropStatus';
import OverviewQuickActions from '../components/overview/OverviewQuickActions';

import OverviewRecentDiagnosis from '../components/overview/OverviewRecentDiagnosis';
import { formatMoney, formatQuantity } from '../utils/formatUtils';

export default function OverviewPage() {
  const { user } = useAuth();
  const userName = user?.fullName || 'Nông dân';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [dashRes, weatherRes] = await Promise.allSettled([
        dashboardService.getOverview(),
        getWeatherOverview().catch(e => null)
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.success) {
        setDashboardData(dashRes.value.data || {});
      } else {
        throw new Error('Không thể tải dữ liệu tổng quan');
      }

      if (weatherRes.status === 'fulfilled' && weatherRes.value?.success) {
        setWeatherData(weatherRes.value.data);
      } else {
        setWeatherData(null);
      }
    } catch (err) {
      console.error("Load dashboard failed:", err);
      setError(err.message || 'Có lỗi xảy ra khi tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-500">
          <Loader2 className="animate-spin mb-4" size={32} />
          <p>Đang tải dữ liệu tổng quan...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
        <AlertTriangle className="text-red-500 mb-4" size={48} />
        <h2 className="text-lg font-bold text-slate-800 mb-2">Lỗi tải dữ liệu</h2>
        <p className="text-slate-600 mb-6">{error}</p>
        <button onClick={fetchData} className="px-4 py-2 bg-emerald-600 text-white rounded-lg">Thử lại</button>
      </div>
    );
  }

  const stats = dashboardData?.stats || { totalAreas: 0, totalCost: 0, totalHarvest: 0, totalHarvestQuantity: 0, estimatedProfit: 0 };
  const recentAreas = dashboardData?.recentAreas || [];
  const recentActivities = dashboardData?.recentActivities || [];
  const attentionItems = dashboardData?.attentionItems || [];
  const recentDiagnoses = dashboardData?.recentDiagnoses || [];

  return (
    <div className="space-y-5 bg-slate-50 min-h-screen pb-20 md:pb-0">
      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <OverviewHero userName={userName} weatherData={weatherData} stats={stats} attentionItems={attentionItems} />

      {/* ── KPI CARDS ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-4">
        <OverviewStatCard
          title="Tổng khu canh tác"
          value={`${stats.totalAreas} khu`}
          subtext="Đang theo dõi"
          icon={Map}
          accent="emerald"
        />
        <OverviewStatCard
          title="Tổng chi phí"
          value={formatMoney(stats.totalCost)}
          subtext="Cho tất cả khu"
          icon={Wallet}
          accent="amber"
        />
        <OverviewStatCard
          title="Tổng thu hoạch"
          value={stats.totalHarvestQuantity >= 1000 ? formatQuantity(stats.totalHarvestQuantity / 1000, 'tấn') : formatQuantity(stats.totalHarvestQuantity, 'kg')}
          subtext={`Doanh thu: ${formatMoney(stats.totalHarvest)}`}
          icon={Calendar}
          accent="blue"
        />
        <OverviewStatCard
          title="Lợi nhuận tạm tính"
          value={`${stats.estimatedProfit > 0 ? '+' : ''}${formatMoney(stats.estimatedProfit)}`}
          subtext="Tính tới hiện tại"
          icon={AlertTriangle}
          accent={stats.estimatedProfit >= 0 ? "emerald" : "red"}
        />
      </div>

      {/* ── CONTENT SECTION ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Activity: col 5/12 */}
        <div className="lg:col-span-5">
          <OverviewActivityTimeline activities={recentActivities} />
        </div>

        {/* Task panel: col 4/12 */}
        <div className="lg:col-span-4">
          <OverviewTaskPanel tasks={attentionItems} />
        </div>

        {/* Crop status: col 3/12 */}
        <div className="lg:col-span-3">
          <OverviewCropStatus areas={recentAreas} />
        </div>
      </div>

      {/* ── RECENT DIAGNOSES ─────────────────────────────────────────── */}
      {recentDiagnoses && recentDiagnoses.length > 0 && (
        <OverviewRecentDiagnosis diagnoses={recentDiagnoses} />
      )}

      {/* ── QUICK ACTIONS ────────────────────────────────────────────── */}
      <OverviewQuickActions />

    </div>
  );
}
