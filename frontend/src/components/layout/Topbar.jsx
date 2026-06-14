import React from 'react';
import { Menu, LogOut, Bell, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const userName = user?.fullName || 'Nông dân';
  const userRole = user?.role === 'admin' ? 'Quản trị viên' : 'Tài khoản Farmer';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const getInitial = (name) => {
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 shrink-0 sticky top-0 z-20">
      {/* Mobile Menu Button */}
      <div className="flex items-center md:hidden">
        <button className="text-slate-500 hover:text-emerald-600 p-2 rounded-md hover:bg-emerald-50 transition-colors">
          <Menu size={20} />
        </button>
        <span className="ml-3 font-bold text-slate-900">Nông Trợ AI</span>
      </div>

      {/* Global Search Bar with Ctrl+K hint */}
      <div className="hidden md:flex flex-1 items-center max-w-md bg-slate-100 rounded-xl px-4 py-2 ml-4 border border-slate-200 focus-within:border-emerald-400 focus-within:bg-white transition-all gap-2">
        <Search size={15} className="text-slate-400 shrink-0" />
        <input 
          type="text" 
          placeholder="Tìm kiếm nhanh..." 
          className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400"
        />
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-200 rounded-md border border-slate-300 shrink-0 font-mono">
          Ctrl + K
        </kbd>
      </div>

      <div className="flex-1 md:hidden"></div>

      {/* Right Side Tools */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Notification Button */}
        <button className="relative text-slate-400 hover:text-emerald-600 p-2 rounded-full hover:bg-emerald-50 transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>

        {/* User Profile */}
        <div className="flex items-center pl-3 sm:pl-4 border-l border-slate-200">
          <div className="flex flex-col items-end mr-3 hidden sm:flex">
            <span className="text-sm font-bold text-slate-800">{userName}</span>
            <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-0.5">{userRole}</span>
          </div>
          
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm cursor-pointer hover:bg-emerald-700 transition-colors">
            {getInitial(userName)}
          </div>

          <button 
            onClick={handleLogout}
            className="ml-3 sm:ml-4 flex items-center text-slate-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors border border-transparent hover:border-red-100"
            title="Đăng xuất"
          >
            <LogOut size={18} className="sm:mr-2" />
            <span className="hidden sm:inline text-sm font-medium">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}
