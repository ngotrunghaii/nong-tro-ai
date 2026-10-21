import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Map, BookOpen, Wallet, LayoutGrid } from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Tổng quan', path: '/overview', icon: LayoutDashboard },
  { name: 'Khu canh tác', path: '/cultivation-areas', icon: Map },
  { name: 'Nhật ký', path: '/farming-logs', icon: BookOpen },
  { name: 'Chi phí', path: '/costs-harvests', icon: Wallet },
];

export default function BottomNav() {
  const location = useLocation();

  // Kiểm tra xem route hiện tại có thuộc nhóm 4 mục chính không
  const isMainTabActive = (path) => {
    return location.pathname === path || (path !== '/overview' && location.pathname.startsWith(path + '/'));
  };

  // Kiểm tra xem có đang ở trang thuộc More Menu không
  const isMoreMenuActive = ['/functions', '/weather', '/diagnosis', '/reports', '/drafts', '/help'].some(isMainTabActive);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] md:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Thanh điều hướng dưới cùng"
    >
      <div className="flex items-stretch justify-around h-[58px] px-1">
        {NAV_ITEMS.map((item) => {
          const isActive = isMainTabActive(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 transition-all min-h-[44px] select-none ${
                isActive
                  ? 'text-emerald-700 font-bold'
                  : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <div
                className={`flex items-center justify-center w-10 h-7 rounded-full transition-all ${
                  isActive ? 'bg-emerald-100 text-emerald-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] sm:text-[11px] leading-tight tracking-tight mt-0.5 whitespace-nowrap">
                {item.name}
              </span>
            </Link>
          );
        })}

        {/* Các chức năng bổ sung */}
        <Link
          to="/functions"
          className={`flex-1 flex flex-col items-center justify-center py-1 px-1 transition-all min-h-[44px] select-none cursor-pointer ${
            isMoreMenuActive
              ? 'text-emerald-700 font-bold'
              : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
          aria-current={isMoreMenuActive ? 'page' : undefined}
        >
          <div
            className={`flex items-center justify-center w-10 h-7 rounded-full transition-all ${
              isMoreMenuActive ? 'bg-emerald-100 text-emerald-700 shadow-xs' : 'text-slate-500'
            }`}
          >
            <LayoutGrid size={19} strokeWidth={isMoreMenuActive ? 2.5 : 2} />
          </div>
          <span className="text-[10px] sm:text-[11px] leading-tight tracking-tight mt-0.5 truncate max-w-[68px]">
            Chức năng
          </span>
        </Link>
      </div>
    </nav>
  );
}
