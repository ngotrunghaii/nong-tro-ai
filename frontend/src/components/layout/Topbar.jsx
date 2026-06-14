import React, { useEffect, useState } from 'react';
import { Menu, LogOut, Bell } from 'lucide-react';

export default function Topbar() {
  const [userName, setUserName] = useState('Nông dân');

  useEffect(() => {
    // Try to get user from localStorage
    const storedUser = localStorage.getItem('nong_tro_ai_user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user.fullName) {
          setUserName(user.fullName);
        }
      } catch (e) {
        console.error('Lỗi khi parse user từ localStorage:', e);
      }
    }
  }, []);

  const getInitial = (name) => {
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 shrink-0">
      {/* Mobile Menu Button (Mock) */}
      <div className="flex items-center md:hidden">
        <button className="text-slate-500 hover:text-slate-700 p-2 rounded-md hover:bg-slate-100 transition-colors">
          <Menu size={20} />
        </button>
        <span className="ml-3 font-bold text-slate-900">Nông Trợ AI</span>
      </div>

      {/* Empty space for desktop to push content to right */}
      <div className="hidden md:block flex-1"></div>

      {/* Right Side Tools */}
      <div className="flex items-center space-x-4">
        {/* Notification Button */}
        <button className="relative text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
        </button>

        {/* User Profile */}
        <div className="flex items-center pl-4 border-l border-slate-200">
          <div className="flex flex-col items-end mr-3 hidden sm:flex">
            <span className="text-sm font-medium text-slate-900">{userName}</span>
            <span className="text-xs text-slate-500">Tài khoản Farmer</span>
          </div>
          
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm cursor-pointer hover:bg-emerald-700 transition-colors">
            {getInitial(userName)}
          </div>

          <button 
            className="ml-4 text-slate-400 hover:text-red-600 p-2 rounded-md hover:bg-red-50 transition-colors"
            title="Đăng xuất"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
