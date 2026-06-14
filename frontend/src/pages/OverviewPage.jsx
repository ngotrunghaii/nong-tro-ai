import React from 'react';
import { Map, Calendar, Wallet, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

import OverviewHero from '../components/overview/OverviewHero';
import OverviewStatCard from '../components/overview/OverviewStatCard';
import OverviewActivityTimeline from '../components/overview/OverviewActivityTimeline';
import OverviewTaskPanel from '../components/overview/OverviewTaskPanel';
import OverviewCropStatus from '../components/overview/OverviewCropStatus';
import OverviewQuickActions from '../components/overview/OverviewQuickActions';

export default function OverviewPage() {
  const { user } = useAuth();
  const userName = user?.fullName || 'Nông dân';

  return (
    <div className="space-y-6">

      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <OverviewHero userName={userName} />

      {/* ── KPI CARDS ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <OverviewStatCard
          title="Khu canh tác"
          value="3 khu"
          subtext="4.3 ha đang theo dõi"
          icon={Map}
          accent="emerald"
        />
        <OverviewStatCard
          title="Mùa vụ hoạt động"
          value="2 mùa vụ"
          subtext="Sầu riêng, Lúa"
          icon={Calendar}
          accent="blue"
        />
        <OverviewStatCard
          title="Chi phí tháng này"
          value="12.5 triệu đ"
          subtext="Mùa vụ đang chạy"
          icon={Wallet}
          accent="amber"
          trend={{ positive: false, text: '+2.5 triệu so với tuần trước' }}
        />
        <OverviewStatCard
          title="Cảnh báo ưu tiên"
          value="1 cảnh báo"
          subtext="Mưa lớn trong 24h tới"
          icon={AlertTriangle}
          accent="red"
        />
      </div>

      {/* ── CONTENT SECTION ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Activity: col 5/12 */}
        <div className="lg:col-span-5">
          <OverviewActivityTimeline />
        </div>

        {/* Task panel: col 4/12 */}
        <div className="lg:col-span-4">
          <OverviewTaskPanel />
        </div>

        {/* Crop status: col 3/12 */}
        <div className="lg:col-span-3">
          <OverviewCropStatus />
        </div>
      </div>

      {/* ── QUICK ACTIONS ────────────────────────────────────────────── */}
      <OverviewQuickActions />

    </div>
  );
}
