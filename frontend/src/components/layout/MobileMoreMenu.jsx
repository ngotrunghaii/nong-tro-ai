import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CloudSun,
  Camera,
  FileText,
  Save,
  User,
  HelpCircle,
  LogOut,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const MORE_MENU_ITEMS = [
  { name: 'Thời tiết', path: '/weather', icon: CloudSun, color: 'text-blue-600', bg: 'bg-blue-50' },
  { name: 'Chẩn đoán AI', path: '/diagnosis', icon: Camera, color: 'text-purple-600', bg: 'bg-purple-50' },
  { name: 'Báo cáo', path: '/reports', icon: FileText, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { name: 'Bản nháp', path: '/drafts', icon: Save, color: 'text-amber-600', bg: 'bg-amber-50' },
  { name: 'Hồ sơ cá nhân', path: '/profile', icon: User, color: 'text-teal-600', bg: 'bg-teal-50' },
  { name: 'Hướng dẫn sử dụng', path: '/help', icon: HelpCircle, color: 'text-indigo-600', bg: 'bg-indigo-50' },
];

export default function MobileMoreMenu({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Khóa cuộn màn hình phía dưới khi Bottom Sheet mở
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogout = () => {
    onClose();
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất tài khoản?')) {
      logout();
      navigate('/login', { replace: true });
    }
  };


  const userName = user?.fullName || 'Nông dân';
  const userRole = user?.role === 'admin' ? 'Quản trị viên' : 'Nông hộ';
  const getInitial = (name) => name.charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Bottom Sheet Modal */}
      <div
        className="relative bg-white rounded-t-3xl shadow-2xl border-t border-slate-100 flex flex-col max-h-[85vh] overflow-hidden z-10 pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom duration-200"
      >
        {/* Drag handle & Header */}
        <div className="pt-3 px-5 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
              {getInitial(userName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-800 truncate">{userName}</p>
              <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wide">{userRole}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors min-h-[44px] min-w-[44px]"
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu Items */}
        <div className="p-4 overflow-y-auto space-y-1.5 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1">
            Tính năng mở rộng
          </p>

          <div className="grid grid-cols-1 gap-1">
            {MORE_MENU_ITEMS.map((item) => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-2xl transition-all min-h-[48px] ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/80 shadow-xs'
                      : 'hover:bg-slate-50 text-slate-700 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.bg} ${item.color} shrink-0`}>
                      <Icon size={18} />
                    </div>
                    <span className="text-sm">{item.name}</span>
                  </div>
                  <ChevronRight size={16} className={isActive ? 'text-emerald-600' : 'text-slate-400'} />
                </Link>
              );
            })}
          </div>

          {/* Logout Section */}
          <div className="pt-2 border-t border-slate-100 mt-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-rose-600 hover:bg-rose-50 font-semibold transition-all min-h-[48px]"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <LogOut size={18} />
                </div>
                <span className="text-sm">Đăng xuất</span>
              </div>
              <ChevronRight size={16} className="text-rose-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
