import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Map, 
  Activity, 
  ArrowLeft,
  LogOut,
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const MENU_ITEMS = [
  { name: 'Tổng quan', path: '/admin', icon: LayoutDashboard },
  { name: 'Quản lý người dùng', path: '/admin/users', icon: Users },
  { name: 'Khu canh tác', path: '/admin/cultivation-areas', icon: Map },
  { name: 'Hoạt động hệ thống', path: '/admin/activities', icon: Activity },
  { name: 'Phản hồi người dùng', path: '/admin/feedback', icon: MessageSquare },
];

export default function AdminSidebar({ isOpen, onClose }) {
  const location = useLocation();
  const { logout } = useAuth();

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 border-r border-slate-800 flex flex-col transform transition-transform duration-300 md:translate-x-0 md:static ${isOpen ? 'translate-x-0' : '-translate-x-full max-md:invisible'}`}>
      {/* Logo Area */}
      <Link to="/admin" onClick={() => { if(window.innerWidth < 768 && onClose) onClose(); }} className="h-16 flex items-center px-5 border-b border-slate-800 shrink-0 gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
          <span className="text-emerald-500 font-bold text-xl">A</span>
        </div>
        <div className="flex flex-col justify-center min-w-0">
          <span className="text-base font-bold text-white tracking-tight">Trang quản trị</span>
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">Nông Trợ AI</span>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {MENU_ITEMS.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path + '/'));
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              to={item.path}
              onClick={() => { if(window.innerWidth < 768 && onClose) onClose(); }}
              className={`group flex items-center transition-all duration-150 px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive 
                  ? 'bg-emerald-500/10 text-emerald-400' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon 
                size={18} 
                className={`mr-3 transition-colors ${isActive ? 'text-emerald-500' : 'text-slate-500 group-hover:text-slate-300'}`}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      
      {/* Footer Area */}
      <div className="p-3 border-t border-slate-800 space-y-1">
        <Link
          to="/overview"
          className="flex items-center px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <ArrowLeft size={18} className="mr-3 text-slate-500" />
          Về trang người dùng
        </Link>
        <button
          onClick={logout}
          className="w-full flex items-center px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
        >
          <LogOut size={18} className="mr-3 text-slate-500" />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
