import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Map, 
  Calendar, 
  BookOpen, 
  Wallet, 
  CloudSun, 
  Camera, 
  Wheat, 
  FileText,
  Leaf,
  HelpCircle
} from 'lucide-react';

const MENU_ITEMS = [
  { name: 'Tổng quan', path: '/overview', icon: LayoutDashboard },
  { name: 'Khu canh tác', path: '/cultivation-areas', icon: Map },
  { name: 'Chi phí & Thu hoạch', path: '/costs-harvests', icon: Wallet },
  { name: 'Nhật ký canh tác', path: '/farming-logs', icon: BookOpen },
  { name: 'Thời tiết', path: '/weather', icon: CloudSun },
  { name: 'Chẩn đoán AI', path: '/ai-diagnosis', icon: Camera },
  { name: 'Báo cáo', path: '/reports', icon: FileText },
  { name: 'Hướng dẫn', path: '/help', icon: HelpCircle },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden md:flex shrink-0">
      {/* Logo Area */}
      <div className="h-16 flex items-center px-6 border-b border-slate-100">
        <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mr-3">
          <Leaf size={18} />
        </div>
        <span className="text-lg font-bold text-slate-900 tracking-tight">Nông Trợ AI</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {MENU_ITEMS.map((item) => {
          const isActive =
            item.path !== '#' &&
            (location.pathname === item.path ||
              location.pathname.startsWith(item.path + '/'));
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-emerald-50 text-emerald-800 shadow-sm border border-emerald-100' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Icon 
                size={18} 
                className={`mr-3 transition-colors ${isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-500'}`} 
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      
      {/* Footer Area (Optional) */}
      <div className="p-4 border-t border-slate-100">
        <div className="bg-emerald-50 rounded-lg p-3 text-xs text-emerald-800 border border-emerald-100">
          <p className="font-semibold mb-1">Mùa vụ tốt lành!</p>
          <p className="text-emerald-600/80">Phiên bản 1.0.0</p>
        </div>
      </div>
    </aside>
  );
}
