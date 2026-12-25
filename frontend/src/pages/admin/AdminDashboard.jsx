import { useEffect, useState, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import { Users, UserCheck, UserX, Map, Activity, Wallet, Tractor } from 'lucide-react';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const scope = useLedgerRequestScope('admin-dashboard');
  const [viewSession, setViewSession] = useState(scope.key);
  if (viewSession !== scope.key) { setViewSession(scope.key); setStats(null); setLoading(true); setError(null); }
  const fetchStats = useCallback(() => {
    const ticket = scope.begin('stats');
    return adminService.getDashboardStats().then(res => {
      if (!scope.current(ticket)) return;
      if (!res.success || !res.data?.users || !Array.isArray(res.data.recentUsers)) throw new Error('Invalid admin dashboard');
      setStats(res.data); setError(null);
    }).catch(() => { if (scope.current(ticket)) setError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c t\u1ed5ng quan qu\u1ea3n tr\u1ecb.');
    }).finally(() => { if (scope.current(ticket)) setLoading(false); });
  }, [scope]);
  useEffect(() => { void fetchStats(); }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-500">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm font-medium">Đang tải dữ liệu tổng quan...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg flex items-center">
        <span className="font-semibold">{error}</span><button type="button" onClick={() => { setLoading(true); void fetchStats(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button>
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    { title: 'Tổng người dùng', value: stats.users.total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Đang hoạt động', value: stats.users.active, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { title: 'Bị khóa', value: stats.users.locked, icon: UserX, color: 'text-red-600', bg: 'bg-red-100' },
    { title: 'Khu canh tác', value: stats.cultivationAreas, icon: Map, color: 'text-orange-600', bg: 'bg-orange-100' },
    { title: 'Nhật ký canh tác', value: stats.farmingLogs, icon: Activity, color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Khoản chi phí', value: stats.expenses, icon: Wallet, color: 'text-rose-600', bg: 'bg-rose-100' },
    { title: 'Đợt thu hoạch', value: stats.harvests, icon: Tractor, color: 'text-amber-600', bg: 'bg-amber-100' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Tổng quan quản trị</h2>
        <p className="text-slate-500 mt-1">Theo dõi các chỉ số hoạt động của hệ thống Nông Trợ AI.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 flex items-center hover:shadow-md transition-shadow duration-200">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${card.bg}`}>
                <Icon size={24} className={card.color} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{card.value.toLocaleString('vi-VN')}</h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">Người dùng đăng ký gần đây</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Họ tên</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Vai trò</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4">Ngày đăng ký</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentUsers.map(user => (
                <tr key={user._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-700">{user.fullName}</td>
                  <td className="px-6 py-4 text-slate-500">{user.email}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                      {user.role === 'admin' ? 'Quản trị viên' : 'Nông dân'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {user.isActive !== false ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        Hoạt động
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                        Bị khóa
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                </tr>
              ))}
              {stats.recentUsers.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                    Chưa có dữ liệu người dùng
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
