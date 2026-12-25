import { useState, useEffect, useRef } from 'react';
import { LogOut, Bell, Search, X, User, KeyRound, Shield } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { foldText } from '../../utils/searchText';

const SEARCH_OPTIONS = [
  { keywords: ['tổng quan', 'dashboard', 'overview'], path: '/overview', label: 'Tổng quan' },
  { keywords: ['khu', 'khu canh tác', 'vườn', 'ruộng', 'rẫy', 'mùa vụ', 'cultivation'], path: '/cultivation-areas', label: 'Khu canh tác' },
  { keywords: ['chi phí', 'thu hoạch', 'tiền', 'doanh thu', 'cost', 'harvest'], path: '/costs-harvests', label: 'Chi phí & Thu hoạch' },
  { keywords: ['nhật ký', 'chăm sóc', 'tưới', 'bón phân', 'làm cỏ', 'log', 'farming'], path: '/farming-logs', label: 'Nhật ký canh tác' },
  { keywords: ['thời tiết', 'mưa', 'nhiệt độ', 'độ ẩm', 'weather'], path: '/weather', label: 'Thời tiết' },
  { keywords: ['chẩn đoán', 'ai', 'bệnh cây', 'ảnh', 'diagnosis'], path: '/diagnosis', label: 'Chẩn đoán AI' },
  { keywords: ['báo cáo', 'lợi nhuận', 'pdf', 'excel', 'report'], path: '/reports', label: 'Báo cáo' },
  { keywords: ['bản nháp', 'nháp', 'chưa lưu', 'draft'], path: '/drafts', label: 'Bản nháp' },
  { keywords: ['hồ sơ', 'tài khoản', 'profile'], path: '/profile', label: 'Hồ sơ cá nhân' },
  { keywords: ['đổi mật khẩu', 'mật khẩu', 'password'], path: '/change-password', label: 'Đổi mật khẩu' },
  { keywords: ['hướng dẫn', 'trợ giúp', 'help', 'guide'], path: '/help', label: 'Hướng dẫn sử dụng' },
  { keywords: ['phản hồi', 'góp ý', 'báo lỗi', 'hỗ trợ', 'feedback'], path: '/help#feedback', label: 'Gửi phản hồi' },
];

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccount, setShowAccount] = useState(false);

  const searchRef = useRef(null);
  const notificationRef = useRef(null);
  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);

  const userName = user?.fullName || 'Nông dân';
  const userRole = user?.role === 'admin' ? 'Quản trị viên' : 'Nông hộ';

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất?')) {
      logout();
      navigate('/login', { replace: true });
    }
  };

  const getInitial = (name) => name.charAt(0).toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) setShowAccount(false);
    };
    const handleShortcut = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      const input = searchRef.current?.querySelector('input');
      // The search box is hidden on small screens; leave the browser shortcut alone there.
      if (!input?.offsetParent) return;
      e.preventDefault();
      // Do not move focus behind an open dialog.
      if (document.querySelector('[aria-modal="true"]')) return;
      input.focus();
      input.select();
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowDropdown(false);
        setShowNotifications(false);
        if (showAccount) accountButtonRef.current?.focus();
        setShowAccount(false);
        searchRef.current?.querySelector('input')?.blur();
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleShortcut);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleShortcut);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showAccount]);

  useEffect(() => {
    if (showAccount) accountRef.current?.querySelector('a')?.focus();
  }, [showAccount]);

  const typed = foldText(searchTerm);
  const filteredOptions = typed
    ? SEARCH_OPTIONS.filter(opt => opt.keywords.some(k => foldText(k).includes(typed)))
    : [];

  const handleSelectOption = (path) => {
    navigate(path);
    setSearchTerm('');
    setShowDropdown(false);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || !filteredOptions.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      setActiveIndex((activeIndex + step + filteredOptions.length) % filteredOptions.length);
    } else if (e.key === 'Enter') {
      handleSelectOption(filteredOptions[activeIndex].path);
    }
  };

  return (
    <header className="bg-white border-b border-slate-200/90 shrink-0 z-30 flex items-center justify-between h-16 md:h-[72px] px-3 sm:px-4 md:px-6 w-full">
      {/* Mobile Brand / Sidebar Toggle */}
      <div className="flex items-center gap-1.5 md:hidden min-w-0">
        <Link to="/overview" className="flex items-center gap-1.5 min-w-0 min-h-11" aria-label="Nông Trợ AI — Tổng quan">
          <img src="/logo-nth-icon.png" alt="Logo" className="w-8 h-8 object-contain shrink-0" />
          <span className="font-extrabold text-slate-900 text-lg tracking-tight truncate">
            Nông Trợ AI
          </span>
        </Link>
      </div>

      {/* Desktop Search Bar */}
      <div
        ref={searchRef}
        className="hidden md:flex items-center relative w-[320px] lg:w-[460px] max-w-full"
      >
        <div
          className="flex items-center w-full gap-2 border border-slate-200 rounded-2xl bg-slate-50 hover:bg-slate-100/70 focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-400/20 px-3.5 h-11 transition-all"
        >
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Tìm kiếm chức năng nhanh..."
            aria-label="Tìm kiếm chức năng"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="function-search-list"
            aria-expanded={Boolean(showDropdown && typed)}
            aria-activedescendant={showDropdown && filteredOptions.length ? `function-search-${activeIndex}` : undefined}
            className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400 font-medium"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setActiveIndex(0);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={handleKeyDown}
          />
          {searchTerm ? (
            <button
              onClick={() => { setSearchTerm(''); setShowDropdown(false); }}
              aria-label="Xóa tìm kiếm"
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center font-mono text-[10px] font-bold text-slate-400 bg-slate-200/70 border border-slate-200 rounded-md px-1.5 py-0.5 whitespace-nowrap">
              Ctrl + K
            </kbd>
          )}
        </div>

        {/* Dropdown Suggestions */}
        {showDropdown && typed && (
          <div className="absolute top-full left-0 w-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50 animate-in fade-in-50 duration-150">
            {filteredOptions.length > 0 ? (
              <ul id="function-search-list" role="listbox" aria-label="Chức năng tìm thấy" className="py-1.5 max-h-[60vh] overflow-y-auto">
                {filteredOptions.map((opt, idx) => (
                  <li
                    key={opt.path}
                    id={`function-search-${idx}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors ${idx === activeIndex ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700'}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelectOption(opt.path)}
                  >
                    {opt.label}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-sm text-slate-400 text-center">
                Không tìm thấy mục phù hợp
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Controls: Notifications & User */}
      <div className="flex items-center gap-1 sm:gap-2">
        {/* Notification Bell (Click/Touch toggle supported) */}
        <div ref={notificationRef} className="relative">
          <button
            onClick={() => { setShowNotifications(prev => !prev); setShowAccount(false); }}
            className={`flex items-center justify-center rounded-xl transition-all min-w-[44px] min-h-[44px] ${
              showNotifications
                ? 'bg-emerald-50 text-emerald-600 ring-2 ring-emerald-400/20'
                : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-100'
            }`}
            title="Thông báo"
            aria-label="Xem thông báo"
            aria-expanded={showNotifications}
            aria-controls="notification-panel"
          >
            <Bell size={19} />
          </button>

          {/* Notification Menu */}
          {showNotifications && (
            <div id="notification-panel" className="fixed top-16 left-3 right-3 md:absolute md:top-full md:left-auto md:right-0 md:mt-2 md:w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-800">Thông báo</span>
                <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">0 mới</span>
              </div>
              <div className="p-6 text-center text-slate-400 text-sm">
                Hiện chưa có thông báo mới.
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-slate-200 mx-0.5 sm:mx-1" />

        {/* User profile button */}
        <div ref={accountRef} className="relative">
        <button
          ref={accountButtonRef}
          onClick={() => { setShowAccount(prev => !prev); setShowNotifications(false); }}
          className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-slate-100 transition-colors min-h-[44px] min-w-[44px]"
          title="Tài khoản"
          aria-label="Mở menu tài khoản"
          aria-expanded={showAccount}
          aria-controls="account-panel"
        >
          <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
            {getInitial(userName)}
          </div>
          <div className="hidden lg:flex flex-col text-left leading-tight">
            <span className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
              {userName}
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide">
              {userRole}
            </span>
          </div>
        </button>
        {showAccount && (
          <div id="account-panel" className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
            <p className="break-words border-b border-slate-100 px-3 py-2 text-sm font-bold text-slate-800">{userName}</p>
            <nav aria-label="Tài khoản" className="text-sm font-medium text-slate-700" onClick={() => setShowAccount(false)}>
              <Link to="/profile" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-emerald-50"><User size={18} />Hồ sơ cá nhân</Link>
              <Link to="/change-password" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-emerald-50"><KeyRound size={18} />Đổi mật khẩu</Link>
              {user?.role === 'admin' && <Link to="/admin" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-emerald-50"><Shield size={18} />Quản trị hệ thống</Link>}
              <button type="button" onClick={handleLogout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-rose-600 hover:bg-rose-50"><LogOut size={18} />Đăng xuất</button>
            </nav>
          </div>
        )}
        </div>

        {/* Desktop Logout Button */}
        <button
          onClick={handleLogout}
          className="hidden md:flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors min-w-[44px] min-h-[44px]"
          title="Đăng xuất"
          aria-label="Đăng xuất"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
