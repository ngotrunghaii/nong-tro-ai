import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import NotificationBell from '../components/layout/NotificationBell';
import { Menu, UserCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user } = useAuth();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-800 font-sans">
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 md:hidden backdrop-blur-sm"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <AdminSidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
        {/* Topbar for Admin */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 z-10 shrink-0 shadow-sm">
          <div className="flex items-center">
            <button
              onClick={toggleSidebar}
              aria-label="Mở menu quản trị"
              aria-expanded={isSidebarOpen}
              className="md:hidden mr-4 p-2 -ml-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-bold text-slate-800 hidden md:block">Nông Trợ AI - Quản trị hệ thống</h1>
          </div>
          
          <div className="flex items-center gap-2 min-w-0">
            <NotificationBell />
            <div className="flex items-center gap-3 min-w-0 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
              <UserCircle size={20} className="text-emerald-600 shrink-0" />
              <span className="text-sm font-semibold text-slate-700 truncate max-w-[45vw]">{user?.fullName || 'Quản trị viên'}</span>
            </div>
          </div>
        </header>
        
        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
