import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { 
  User, 
  Mail, 
  Shield, 
  AlertTriangle, 
  Loader2, 
  Map, 
  Wallet, 
  CalendarDays,
  BookOpen,
  FileText,
  ChevronRight
} from 'lucide-react';
import { formatMoney, formatQuantity } from '../utils/formatUtils';
import { Link } from 'react-router-dom';

export default function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await dashboardService.getOverview();
        if (res && res.success) {
          setDashboardData(res.data);
        }
      } catch (err) {
        console.error("Lỗi tải thống kê cho hồ sơ:", err);
        setError("Không thể tải thống kê canh tác.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const getInitial = (name) => name ? name.charAt(0).toUpperCase() : 'N';
  const stats = dashboardData?.stats || { totalAreas: 0, totalCost: 0, totalHarvest: 0, totalHarvestQuantity: 0, estimatedProfit: 0 };
  const userRoleStr = user?.role === 'admin' ? 'Quản trị viên' : 'Tài khoản nông hộ';
  const userRoleDesc = user?.role === 'admin' ? 'Quản trị viên' : 'Người quản lý nông hộ';
  
  // Format createdAt
  let createdAtStr = 'Chưa có dữ liệu';
  if (user?.createdAt) {
    const dateObj = new Date(user.createdAt);
    if (!isNaN(dateObj)) {
      createdAtStr = dateObj.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }
  }

  const QUICK_ACTIONS = [
    { label: 'Xem khu canh tác', path: '/cultivation-areas', icon: Map, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Ghi nhật ký chăm sóc', path: '/farming-logs', icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Cập nhật chi phí, thu hoạch', path: '/costs-harvests', icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Xem báo cáo hiệu quả', path: '/reports', icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-5 bg-slate-50 min-h-screen p-4 md:p-6 lg:p-8">
      
      {/* 1. Header (Hero Card) */}
      <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">Hồ sơ cá nhân</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">
              {userRoleStr}
            </span>
          </div>
          <p className="text-sm text-slate-500 font-medium max-w-xl">
            Theo dõi thông tin tài khoản và dữ liệu canh tác đang được quản lý trong hệ thống.
          </p>
        </div>
      </div>

      {/* 2. Main Layout (35% - 65%) */}
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* LEFT COLUMN: Account Details (35%) */}
        <div className="w-full lg:w-[35%] space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
            <div className="h-24 bg-slate-100 w-full relative">
              <div className="absolute inset-0 opacity-10 pattern-dots"></div>
            </div>
            
            <div className="px-5 pb-5 relative">
              <div className="absolute -top-10 left-5 w-20 h-20 rounded-full bg-white p-1 shadow-sm border border-slate-100">
                <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-700 text-2xl font-bold">
                  {getInitial(user?.fullName)}
                </div>
              </div>
              
              <div className="pt-12">
                <h2 className="text-lg font-bold text-slate-800 leading-tight">{user?.fullName || 'Người dùng'}</h2>
                <p className="text-sm text-emerald-600 font-medium mb-4">{userRoleDesc}</p>
                
                <div className="space-y-3.5 pt-4 border-t border-slate-100">
                  <div className="flex items-center text-sm">
                    <User className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Họ tên</p>
                      <p className="font-medium text-slate-700">{user?.fullName || 'Chưa cập nhật'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center text-sm">
                    <Mail className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Email đăng nhập</p>
                      <p className="font-medium text-slate-700">{user?.email || 'Chưa cập nhật'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center text-sm">
                    <CalendarDays className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Ngày tham gia</p>
                      <p className="font-medium text-slate-700">{createdAtStr}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center text-sm">
                    <Shield className="w-4 h-4 mr-3 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Trạng thái tài khoản</p>
                      <p className="font-medium text-emerald-600">Hoạt động</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Stats, Actions, Notes (65%) */}
        <div className="w-full lg:w-[65%] space-y-5 flex flex-col">
          
          {/* Quick Stats */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-800">Dữ liệu canh tác của tôi</h2>
              <p className="text-sm text-slate-500">Tổng hợp nhanh dữ liệu đang được ghi nhận từ các khu canh tác.</p>
            </div>
            
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-slate-400" size={24} />
              </div>
            ) : error ? (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center text-sm">
                <AlertTriangle className="mr-2 shrink-0" size={16} />
                {error}
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng khu canh tác</p>
                  <p className="text-lg font-bold text-slate-800">{stats.totalAreas} khu</p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng chi phí</p>
                  <p className="text-lg font-bold text-slate-800 line-clamp-1">{formatMoney(stats.totalCost)}</p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng thu hoạch</p>
                  <p className="text-lg font-bold text-slate-800 line-clamp-1">
                    {stats.totalHarvestQuantity >= 1000 
                      ? formatQuantity(stats.totalHarvestQuantity / 1000, 'tấn') 
                      : formatQuantity(stats.totalHarvestQuantity, 'kg')}
                  </p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className={`text-[11px] font-semibold mb-1 uppercase tracking-wide ${stats.estimatedProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>Lợi nhuận tạm tính</p>
                  <p className={`text-lg font-bold line-clamp-1 ${stats.estimatedProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {stats.estimatedProfit > 0 ? '+' : ''}{formatMoney(stats.estimatedProfit)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-bold text-slate-800 mb-3">Đi nhanh đến chức năng</h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_ACTIONS.map((action, idx) => (
                <Link 
                  key={idx}
                  to={action.path}
                  className="group flex items-center p-2.5 rounded-xl border border-slate-100 hover:border-slate-300 transition-all duration-200 bg-white hover:bg-slate-50"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 shrink-0 ${action.bg} ${action.color}`}>
                    <action.icon size={16} />
                  </div>
                  <div className="flex-1 font-medium text-slate-700 group-hover:text-slate-900 transition-colors text-sm">
                    {action.label}
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                </Link>
              ))}
            </div>
          </div>

          {/* System Notes */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-sm mt-auto">
            <ul className="space-y-1.5 text-slate-500 text-xs">
              <li className="flex items-start">
                <span className="mr-1.5 mt-0.5">•</span>
                <span>Mỗi tài khoản chỉ xem và quản lý dữ liệu canh tác của chính mình.</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1.5 mt-0.5">•</span>
                <span>Dữ liệu demo được dùng để minh họa quy trình vận hành của hệ thống.</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1.5 mt-0.5">•</span>
                <span>Các khóa API và thông tin nhạy cảm được lưu ở phía server, không hiển thị trên giao diện.</span>
              </li>
            </ul>
          </div>
          
        </div>
      </div>
    </div>
  );
}
