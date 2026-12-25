import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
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
  HelpCircle,
  User,
  Save
} from 'lucide-react';

const MENU_ITEMS = [
  { name: 'Tổng quan', path: '/overview', icon: LayoutDashboard },
  { name: 'Khu canh tác', path: '/cultivation-areas', icon: Map },
  { name: 'Chi phí & Thu hoạch', path: '/costs-harvests', icon: Wallet },
  { name: 'Nhật ký canh tác', path: '/farming-logs', icon: BookOpen },
  { name: 'Bản nháp', path: '/drafts', icon: Save },
  { name: 'Thời tiết', path: '/weather', icon: CloudSun },
  { name: 'Chẩn đoán AI', path: '/diagnosis', icon: Camera },
  { name: 'Báo cáo', path: '/reports', icon: FileText },
  { name: 'Hồ sơ', path: '/profile', icon: User },
  { name: 'Hướng dẫn', path: '/help', icon: HelpCircle },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const { isInstallable, promptInstall } = useInstallPrompt();

  return (
    <aside 
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r flex flex-col transform transition-transform duration-300 md:relative md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`} 
      style={{ borderColor: '#e5e7eb' }}
    >
      {/* Logo Area */}
      <Link to="/overview" aria-label="Nông Trợ AI — Tổng quan" style={{ height: 72, display: 'flex', alignItems: 'center', padding: '0 20px', borderBottom: '1px solid #e5e7eb', flexShrink: 0, gap: 14 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: '#ecfdf5', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <img
            src="/logo-nth-icon.png"
            alt=""
            style={{ width: '84%', height: '84%', objectFit: 'contain' }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>Nông Trợ AI</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2 }}>Quản lý canh tác</span>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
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
              onClick={onClose}
              className="group flex items-center transition-all duration-150"
              style={{
                padding: '11px 14px',
                borderRadius: 10,
                fontSize: 14,
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#047857' : '#475569',
                background: isActive ? '#ecfdf5' : 'transparent',
                border: isActive ? '1px solid #d1fae5' : '1px solid transparent',
              }}
              onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.color = '#0f172a'; }}}
              onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#475569'; }}}
            >
              <Icon 
                size={18} 
                style={{ marginRight: 12, color: isActive ? '#059669' : '#94a3b8', transition: 'color 0.15s' }}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      
      {/* Footer Area */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid #f1f5f9' }}>
        {isInstallable && (
          <button
            onClick={promptInstall}
            className="w-full flex items-center justify-center gap-2 mb-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-3 rounded-lg transition-colors text-sm shadow-sm"
          >
            <CloudSun size={16} />
            Cài đặt ứng dụng
          </button>
        )}
        <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 12px', fontSize: 11, border: '1px solid #f1f5f9' }}>
          <p style={{ fontWeight: 700, color: '#334155', marginBottom: 2 }}>Hệ thống Nông Trợ AI</p>
          <p style={{ color: '#94a3b8', fontWeight: 500 }}>Phiên bản 1.0.0</p>
        </div>
      </div>
    </aside>
  );
}
