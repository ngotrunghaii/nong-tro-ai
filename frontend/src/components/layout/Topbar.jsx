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
  { keywords: ['chẩn đoán', 'ai', 'bệnh cây', 'ảnh', 'diagnosis'], path: '/ai-diagnosis', label: 'Chẩn đoán AI' },
  { keywords: ['báo cáo', 'lợi nhuận', 'pdf', 'report'], path: '/reports', label: 'Báo cáo' },
  { keywords: ['hướng dẫn', 'trợ giúp', 'help', 'guide'], path: '/help', label: 'Hướng dẫn sử dụng' }
];

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);

  const userName = user?.fullName || 'Nông dân';
  const userRole = user?.role === 'admin' ? 'Quản trị viên' : 'Tài khoản Farmer';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const getInitial = (name) => {
    return name.charAt(0).toUpperCase();
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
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
    if (e.key === 'Enter') {
      if (filteredOptions.length > 0) {
        handleSelectOption(filteredOptions[0].path);
      }
    }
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
      <div ref={searchRef} className="hidden md:flex flex-1 items-center max-w-md bg-slate-100 rounded-xl px-4 py-2 ml-4 border border-slate-200 focus-within:border-emerald-400 focus-within:bg-white transition-all gap-2 relative">
        <Search size={15} className="text-slate-400 shrink-0" />
        <input 
          type="text" 
          placeholder="Tìm kiếm nhanh..." 
          className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={handleKeyDown}
        />
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-200 rounded-md border border-slate-300 shrink-0 font-mono">
          Ctrl + K
        </kbd>

        {/* Dropdown */}
        {showDropdown && searchTerm.length > 0 && (
          <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
            {filteredOptions.length > 0 ? (
              <ul className="py-1">
                {filteredOptions.map((opt, idx) => (
                  <li 
                    key={idx}
                    className="px-4 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer transition-colors"
                    onClick={() => handleSelectOption(opt.path)}
                  >
                    {opt.label}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-3 text-sm text-slate-500 text-center">
                Không tìm thấy mục phù hợp
              </div>
            )}
          </div>
        )}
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
          <div 
            onClick={() => navigate('/profile')}
            className="flex items-center cursor-pointer hover:bg-slate-50 px-2 py-1 rounded-lg transition-colors"
          >
            <div className="flex flex-col items-end mr-3 hidden sm:flex">
              <span className="text-sm font-bold text-slate-800">{userName}</span>
              <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-0.5">{userRole}</span>
            </div>
            
            <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm cursor-pointer hover:bg-emerald-700 transition-colors">
              {getInitial(userName)}
            </div>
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
