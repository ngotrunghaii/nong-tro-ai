import React from 'react';
import { Map, Calendar, Wallet, AlertTriangle, CloudRain, Bug, Plus } from 'lucide-react';
import StatCard from '../components/dashboard/StatCard';

export default function DashboardPage() {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan canh tác</h1>
          <p className="text-slate-500 text-sm mt-1">Theo dõi hoạt động và chi phí các mùa vụ đang diễn ra.</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors shadow-sm">
            <Plus size={16} className="mr-2" />
            Ghi nhật ký mới
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard 
          title="Khu canh tác" 
          value="2" 
          subtitle="Tổng diện tích: 1.5 ha"
          icon={Map} 
        />
        <StatCard 
          title="Mùa vụ đang theo dõi" 
          value="2" 
          subtitle="Sầu riêng, Lúa"
          icon={Calendar} 
          colorClass="text-blue-600"
          bgClass="bg-blue-100"
        />
        <StatCard 
          title="Tổng chi phí hiện tại" 
          value="12.500.000 ₫" 
          subtitle="Tính trên các mùa vụ đang chạy"
          icon={Wallet} 
          colorClass="text-amber-600"
          bgClass="bg-amber-100"
        />
        <StatCard 
          title="Cảnh báo cần chú ý" 
          value="1" 
          subtitle="Mới cập nhật hôm nay"
          icon={AlertTriangle} 
          colorClass="text-red-600"
          bgClass="bg-red-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Nhật ký gần đây */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-800">Nhật ký gần đây</h2>
            <button className="text-emerald-600 text-sm font-medium hover:text-emerald-700">Xem tất cả</button>
          </div>
          <div className="divide-y divide-slate-100">
            {/* Mock Item 1 */}
            <div className="p-4 hover:bg-slate-50 transition-colors flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <CloudRain size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">Tưới nước vườn sầu riêng</p>
                <p className="text-xs text-slate-500 mt-1">Mùa vụ: Mùa sầu riêng 2026 • Chi phí: 0 ₫</p>
              </div>
              <div className="text-xs text-slate-400 whitespace-nowrap">
                Hôm nay, 08:30
              </div>
            </div>
            
            {/* Mock Item 2 */}
            <div className="p-4 hover:bg-slate-50 transition-colors flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Wallet size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">Mua phân bón NPK</p>
                <p className="text-xs text-slate-500 mt-1">Mùa vụ: Vụ lúa Đông Xuân • Chi phí: 2.500.000 ₫</p>
              </div>
              <div className="text-xs text-slate-400 whitespace-nowrap">
                Hôm qua
              </div>
            </div>

            {/* Mock Item 3 */}
            <div className="p-4 hover:bg-slate-50 transition-colors flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Bug size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">Phát hiện sâu đục thân</p>
                <p className="text-xs text-slate-500 mt-1">Mùa vụ: Vụ lúa Đông Xuân • Đã lưu chẩn đoán AI</p>
              </div>
              <div className="text-xs text-slate-400 whitespace-nowrap">
                12/06/2026
              </div>
            </div>
          </div>
        </div>

        {/* Cảnh báo */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-800">Cảnh báo thời tiết</h2>
          </div>
          <div className="p-4 flex-1">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-amber-800">Cảnh báo mưa lớn</h4>
                  <p className="text-xs text-amber-700 mt-1">
                    Dự báo chiều nay có mưa lớn (&gt;50mm). Hạn chế phun thuốc và kiểm tra hệ thống thoát nước vườn sầu riêng.
                  </p>
                </div>
              </div>
            </div>

            {/* Empty state cho cảnh báo khác */}
            <div className="flex flex-col items-center justify-center p-6 text-center h-32 border-2 border-dashed border-slate-100 rounded-lg">
              <p className="text-sm text-slate-400">Không có cảnh báo sâu bệnh mới nào.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
