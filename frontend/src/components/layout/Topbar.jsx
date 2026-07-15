import React, { useState, useEffect, useRef } from 'react';
import { Menu, LogOut, Bell, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const SEARCH_OPTIONS = [
  { keywords: ['tổng quan', 'dashboard', 'overview'], path: '/overview', label: 'Tổng quan' },
  { keywords: ['khu', 'khu canh tác', 'vườn', 'ruộng', 'rẫy', 'cultivation'], path: '/cultivation-areas', label: 'Khu canh tác' },
  { keywords: ['chi phí', 'thu hoạch', 'tiền', 'doanh thu', 'cost', 'harvest'], path: '/costs-harvests', label: 'Chi phí & Thu hoạch' },
  { keywords: ['nhật ký', 'chăm sóc', 'tưới', 'bón phân', 'làm cỏ', 'log', 'farming'], path: '/farming-logs', label: 'Nhật ký canh tác' },
  { keywords: ['thời tiết', 'mưa', 'nhiệt độ', 'độ ẩm', 'weather'], path: '/weather', label: 'Thời tiết' },
  { keywords: ['chẩn đoán', 'ai', 'bệnh cây', 'ảnh', 'diagnosis'], path: '/diagnosis', label: 'Chẩn đoán AI' },
  { keywords: ['báo cáo', 'lợi nhuận', 'pdf', 'report'], path: '/reports', label: 'Báo cáo' },
  { keywords: ['hồ sơ', 'tài khoản', 'profile'], path: '/profile', label: 'Hồ sơ cá nhân' },
  { keywords: ['hướng dẫn', 'trợ giúp', 'help', 'guide'], path: '/help', label: 'Hướng dẫn sử dụng' },
];

export default function Topbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);

  const userName = user?.fullName || 'Nông dân';
  const userRole = user?.role === 'admin' ? 'Quản trị viên' : 'Nông hộ';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const getInitial = (name) => name.charAt(0).toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowDropdown(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowDropdown(false);
        searchRef.current?.querySelector('input')?.blur();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const filteredOptions = SEARCH_OPTIONS.filter(opt =>
    opt.keywords.some(k => k.includes(searchTerm.toLowerCase()))
  );

  const handleSelectOption = (path) => {
    navigate(path);
    setSearchTerm('');
    setShowDropdown(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && filteredOptions.length > 0) {
      handleSelectOption(filteredOptions[0].path);
    }
  };

  return (
    <header
      className="bg-white border-b shrink-0 sticky top-0 z-20 flex items-center justify-between"
      style={{ height: 72, paddingLeft: 16, paddingRight: 16, borderColor: '#e5e7eb' }}
    >
      {/* Mobile brand */}
      <div className="flex items-center md:hidden">
        <button 
          onClick={onToggleSidebar}
          className="text-slate-500 hover:text-emerald-600 rounded-md hover:bg-emerald-50 transition-colors flex items-center justify-center"
          style={{ minWidth: 44, minHeight: 44 }}
        >
          <Menu size={24} />
        </button>
        <span className="ml-2 font-bold text-slate-900 whitespace-nowrap text-lg">Nông Trợ AI</span>
      </div>

      {/* Search Bar */}
      <div
        ref={searchRef}
        className="hidden md:flex items-center relative"
        style={{ width: 500, maxWidth: '100%' }}
      >
        <div
          className="flex items-center w-full gap-2 border transition-all"
          style={{
            height: 44,
            borderRadius: 14,
            backgroundColor: '#f8fafc',
            borderColor: '#e2e8f0',
            paddingLeft: 14,
            paddingRight: 10,
          }}
          onFocus={() => setShowDropdown(true)}
        >
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Tìm kiếm nhanh..."
            className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400 font-medium"
            style={{ outline: 'none', boxShadow: 'none' }}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={handleKeyDown}
          />
          <kbd
            className="hidden sm:inline-flex items-center font-mono shrink-0"
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#94a3b8',
              background: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '3px 8px',
              whiteSpace: 'nowrap',
            }}
          >
            Ctrl + K
          </kbd>
        </div>

        {/* Dropdown */}
        {showDropdown && searchTerm.length > 0 && (
          <div
            className="absolute bg-white overflow-hidden z-50"
            style={{
              top: '100%',
              left: 0,
              width: '100%',
              marginTop: 6,
              border: '1px solid #f1f5f9',
              borderRadius: 14,
              boxShadow: '0 8px 24px rgba(0,0,0,0.07)',
            }}
          >
            {filteredOptions.length > 0 ? (
              <ul style={{ paddingTop: 6, paddingBottom: 6 }}>
                {filteredOptions.map((opt, idx) => (
                  <li
                    key={idx}
                    className="cursor-pointer transition-colors hover:bg-emerald-50 hover:text-emerald-700 text-slate-700"
                    style={{ padding: '9px 16px', fontSize: 14, fontWeight: 500 }}
                    onClick={() => handleSelectOption(opt.path)}
                  >
                    {opt.label}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ padding: '16px', fontSize: 14, color: '#94a3b8', textAlign: 'center' }}>
                Không tìm thấy mục phù hợp
              </div>
            )}
          </div>
        )}
      </div>

      {/* Spacer mobile */}
      <div className="flex-1 md:hidden" />

      {/* Right: Notification + User */}
      <div className="flex items-center" style={{ gap: 8 }}>

        {/* Notification */}
        <div className="relative group">
          <button
            className="flex items-center justify-center text-slate-400 hover:text-emerald-600 transition-colors hover:bg-slate-50"
            style={{ width: 40, height: 40, borderRadius: 10 }}
            title="Thông báo"
          >
            <Bell size={19} />
          </button>

          <div
            className="absolute bg-white opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50"
            style={{
              top: '100%',
              right: 0,
              marginTop: 8,
              width: 248,
              border: '1px solid #f1f5f9',
              borderRadius: 14,
              boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
            }}
          >
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #f8fafc' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>Thông báo</span>
            </div>
            <div style={{ padding: '20px 16px', textAlign: 'center' }}>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Hiện chưa có thông báo mới.</span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 28, background: '#e2e8f0', margin: '0 4px' }} />

        {/* User card — click → /profile */}
        <div
          className="flex items-center cursor-pointer transition-colors hover:bg-slate-50"
          style={{ borderRadius: 12, padding: '5px 8px 5px 6px', gap: 10 }}
          onClick={() => navigate('/profile')}
        >
          {/* Avatar */}
          <div
            className="flex items-center justify-center text-white font-semibold shrink-0"
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: '#059669',
              fontSize: 15,
            }}
          >
            {getInitial(userName)}
          </div>

          {/* Name + role */}
          <div className="hidden sm:flex flex-col" style={{ lineHeight: 1 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
              {userName}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#10b981',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginTop: 4,
              }}
            >
              {userRole}
            </span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors hover:bg-red-50"
          style={{ width: 38, height: 38, borderRadius: 10 }}
          title="Đăng xuất"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}
