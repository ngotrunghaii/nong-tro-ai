import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardService } from '../services/dashboardService';
import apiClient from '../services/apiClient';
import { authStorage } from '../utils/authStorage';
import { 
  User, Mail, Shield, AlertTriangle, Loader2, Map, Wallet, CalendarDays,
  BookOpen, FileText, ChevronRight, Camera, Edit2, Lock, Phone
} from 'lucide-react';
import { formatMoney, longNumberClass } from '../utils/formatUtils';
import { formatHarvestQuantitySummary, summarizeHarvestQuantities } from '../utils/harvestUnits';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUser, sessionRevision } = useAuth();
  const userId = user?._id || user?.id;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statsAttempt, setStatsAttempt] = useState(0);
  const [dashboardData, setDashboardData] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);
  const isMountedRef = useRef(false);
  const submittingRef = useRef(false);
  const requestSequenceRef = useRef(0);
  const readerSequenceRef = useRef(0);
  const displayedSessionRef = useRef(null);
  const statsSequenceRef = useRef(0);

  useLayoutEffect(() => {
    isMountedRef.current = true;
    const requests = requestSequenceRef;
    const readers = readerSequenceRef;
    return () => {
      isMountedRef.current = false;
      requests.current++;
      readers.current++;
    };
  }, []);

  useLayoutEffect(() => {
    const current = { id: userId, token: authStorage.getToken(), revision: authStorage.getRevision() };
    const previous = displayedSessionRef.current;
    if (previous && previous.id === current.id && previous.token === current.token && previous.revision === current.revision) return;
    displayedSessionRef.current = current;
    requestSequenceRef.current++;
    readerSequenceRef.current++;
    submittingRef.current = false;
    setIsSaving(false);
    setFormData({ fullName: user?.fullName || '', phone: user?.phone || '' });
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setDashboardData(null);
    setError(null);
  }, [user, userId, sessionRevision]);

  const startEdit = () => {
    setFormData({
      fullName: user?.fullName || '',
      phone: user?.phone || '',
    });
    setAvatarPreview(null);
    setAvatarFile(null);
    setIsEditing(true);
  };

  useEffect(() => {
    const statsSequences = statsSequenceRef;
    const sequence = ++statsSequences.current;
    const token = authStorage.getToken();
    const revision = authStorage.getRevision();
    const isCurrent = () => isMountedRef.current && statsSequences.current === sequence &&
      token === authStorage.getToken() && revision === authStorage.getRevision();
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await dashboardService.getOverview();
        if (!res?.success || !res.data?.stats) throw new Error('Dashboard response has no statistics');
        if (isCurrent()) setDashboardData(res.data);
      } catch (err) {
        if (isCurrent()) {
          console.error(err);
          setError('Không thể tải thống kê canh tác.');
        }
      } finally {
        if (isCurrent()) setLoading(false);
      }
    };
    fetchStats();
    return () => { statsSequences.current++; };
  }, [userId, sessionRevision, statsAttempt]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPEG, PNG hoặc WebP.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Ảnh không được vượt quá 5 MiB (5.242.880 byte)');
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      const sequence = ++readerSequenceRef.current;
      const token = authStorage.getToken();
      const revision = authStorage.getRevision();
      reader.onloadend = () => {
        if (isMountedRef.current && readerSequenceRef.current === sequence && token === authStorage.getToken() && revision === authStorage.getRevision()) setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    if (isEditing && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    const sequence = ++requestSequenceRef.current;
    const token = authStorage.getToken();
    const revision = authStorage.getRevision();
    const isCurrentSubmit = () => isMountedRef.current && requestSequenceRef.current === sequence &&
      !!token && token === authStorage.getToken() && revision === authStorage.getRevision();
    if (!formData.fullName.trim()) {
      submittingRef.current = false;
      toast.error('Vui lòng nhập họ tên');
      return;
    }
    try {
      setIsSaving(true);
      const data = new FormData();
      data.append('fullName', formData.fullName);
      data.append('phone', formData.phone);
      if (avatarFile) data.append('avatar', avatarFile);
      const response = await apiClient.patch('/auth/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (!isCurrentSubmit()) return;
      const updatedUserData = response?.data?.data?.user;
      if (!response?.data?.success || !updatedUserData || typeof updatedUserData !== 'object') throw new Error('Dữ liệu phản hồi từ máy chủ không hợp lệ.');
      toast.success('Cập nhật hồ sơ thành công');
      updateUser(updatedUserData);
      setIsEditing(false);
      readerSequenceRef.current++;
      setAvatarFile(null);
      setAvatarPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      if (isCurrentSubmit()) {
        console.error(err);
        toast.error(err.response?.data?.message || 'Cập nhật thất bại. Vui lòng thử lại.');
      }
    } finally {
      if (isCurrentSubmit()) {
        setIsSaving(false);
        submittingRef.current = false;
      }
    }
  };

  const cancelEdit = () => {
    readerSequenceRef.current++;
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsEditing(false);
    setFormData({
      fullName: user?.fullName || '',
      phone: user?.phone || '',
    });
    setAvatarPreview(user?.avatar || null);
    setAvatarFile(null);
  };

  const getInitial = (name) => name ? name.charAt(0).toUpperCase() : 'N';
  const stats = dashboardData?.stats;
  const harvestText = stats ? formatHarvestQuantitySummary(summarizeHarvestQuantities(stats.harvestQuantities || [{ unit: 'kg', quantity: stats.totalHarvestQuantity }])) : '';
  const userRoleStr = user?.role === 'admin' ? 'Quản trị viên' : 'Tài khoản nông hộ';
  const userRoleDesc = user?.role === 'admin' ? 'Quản trị viên' : 'Người quản lý nông hộ';
  
  // Format createdAt
  let createdAtStr = 'Chưa có dữ liệu';
  if (user?.createdAt) {
    const dateObj = new Date(user.createdAt);
    if (!isNaN(dateObj)) {
      createdAtStr = dateObj.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }
  }

  const QUICK_ACTIONS = [
    { label: 'Xem khu canh tác', path: '/cultivation-areas', icon: Map, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Ghi nhật ký chăm sóc', path: '/farming-logs', icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Cập nhật chi phí, thu hoạch', path: '/costs-harvests', icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Xem báo cáo hiệu quả', path: '/reports', icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. Header (Hero Card) */}
      <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">Hồ sơ cá nhân</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-100 text-emerald-800">
              {userRoleStr}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-xl">
            Theo dõi thông tin tài khoản và dữ liệu canh tác đang được quản lý trong hệ thống.
          </p>
        </div>
      </div>

      {/* 2. Main Layout (35% - 65%) */}
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
        
        {/* LEFT COLUMN: Account Details (35%) */}
        <div className="w-full lg:w-[35%] space-y-4 sm:space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
            <div className="h-24 bg-slate-100 w-full relative">
              <div className="absolute inset-0 opacity-10 pattern-dots"></div>
            </div>
            
            <div className="px-5 pb-5 relative">
              {isEditing ? (
                <button
                  type="button"
                  aria-label="Đổi ảnh đại diện"
                  onClick={triggerFileInput}
                  className="absolute -top-10 left-5 w-20 h-20 rounded-full bg-white p-1 shadow-sm border border-slate-100 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-700 text-2xl font-bold overflow-hidden relative">
                    {avatarPreview || user?.avatar ? (
                      <img src={avatarPreview || user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      getInitial(user?.fullName)
                    )}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </button>
              ) : (
                <div
                  className="absolute -top-10 left-5 w-20 h-20 rounded-full bg-white p-1 shadow-sm border border-slate-100"
                >
                  <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-700 text-2xl font-bold overflow-hidden relative">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      getInitial(user?.fullName)
                    )}
                  </div>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange} 
              />
              
              <div className="pt-12">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 leading-tight">{user?.fullName || 'Người dùng'}</h2>
                    <p className="text-sm text-emerald-600 font-medium mb-4">{userRoleDesc}</p>
                  </div>
                  {!isEditing && (
                    <button 
                      onClick={startEdit}
                      className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors"
                      title="Chỉnh sửa hồ sơ"
                    >
                      <Edit2 size={16} />
                    </button>
                  )}
                </div>
                
                {isEditing ? (
                  <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-100">
                    <div>
                      <label htmlFor="fullName" className="block text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Họ tên <span className="text-red-500">*</span></label>
                      <input
                        id="fullName"
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Số điện thoại</label>
                      <input
                        id="phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Email (Chỉ xem)</label>
                      <input
                        id="email"
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full p-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500 cursor-not-allowed"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={isSaving}
                        className="flex-1 px-3 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 flex justify-center items-center"
                      >
                        {isSaving ? <Loader2 size={16} className="animate-spin" /> : 'Lưu'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3.5 pt-4 border-t border-slate-100">
                    <div className="flex items-center text-sm">
                      <User className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Họ tên</p>
                        <p className="font-medium text-slate-700">{user?.fullName || 'Chưa cập nhật'}</p>
                      </div>
                    </div>

                    <div className="flex items-center text-sm">
                      <Phone className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Số điện thoại</p>
                        <p className="font-medium text-slate-700">{user?.phone || 'Chưa cập nhật'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <Mail className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Email đăng nhập</p>
                        <p className="font-medium text-slate-700">{user?.email || 'Chưa cập nhật'}</p>
                      </div>
                    </div>

                    <div className="flex items-center text-sm">
                      <Lock className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                      <div className="flex-1 flex justify-between items-center">
                        <div>
                          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Bảo mật</p>
                          <p className="font-medium text-slate-700">Mật khẩu</p>
                        </div>
                        <Link to="/change-password" className="text-xs font-medium text-emerald-600 hover:text-emerald-700 border border-emerald-200 px-2 py-1 rounded">
                          Đổi mật khẩu
                        </Link>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <CalendarDays className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Ngày tham gia</p>
                        <p className="font-medium text-slate-700">{createdAtStr}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <Shield className="w-4 h-4 mr-3 text-emerald-500 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Trạng thái tài khoản</p>
                        <p className="font-medium text-emerald-600">Hoạt động</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Stats, Actions, Notes (65%) */}
        <div className="w-full lg:w-[65%] space-y-5 flex flex-col">
          
          {/* Quick Stats */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-800">Dữ liệu canh tác của tôi</h2>
              <p className="text-sm text-slate-500">Tổng hợp nhanh dữ liệu đang được ghi nhận từ các khu canh tác.</p>
            </div>
            
            {loading || (!error && !stats) ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-slate-400" size={24} />
              </div>
            ) : error ? (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center text-sm">
                <AlertTriangle className="mr-2 shrink-0" size={16} />
                <span className="flex-1">{error}</span>
                <button type="button" onClick={() => { setLoading(true); setError(null); setStatsAttempt(value => value + 1); }} className="ml-3 shrink-0 min-h-[44px] px-4 rounded-lg border border-red-200 bg-white font-bold hover:bg-red-50">Thử lại</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 min-[1440px]:grid-cols-4 gap-3">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng khu canh tác</p>
                  <p className="text-lg font-bold text-slate-800">{stats.totalAreas} khu</p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng chi phí</p>
                  <p className={`${longNumberClass(formatMoney(stats.totalCost), 'text-lg')} font-bold text-slate-800 [overflow-wrap:anywhere]`}>{formatMoney(stats.totalCost)}</p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wide">Tổng thu hoạch</p>
                  <p className={`${longNumberClass(harvestText, 'text-lg')} font-bold text-slate-800 [overflow-wrap:anywhere]`}>
                    {harvestText}
                  </p>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center">
                  <p className={`text-[11px] font-semibold mb-1 uppercase tracking-wide ${stats.estimatedProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>Lợi nhuận tạm tính</p>
                  <p className={`${longNumberClass('+' + formatMoney(stats.estimatedProfit), 'text-lg')} font-bold [overflow-wrap:anywhere] ${stats.estimatedProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {stats.estimatedProfit > 0 ? '+' : ''}{formatMoney(stats.estimatedProfit)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-bold text-slate-800 mb-3">Đi nhanh đến chức năng</h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_ACTIONS.map((action, idx) => (
                <Link 
                  key={idx}
                  to={action.path}
                  className="group flex items-center p-2.5 rounded-xl border border-slate-100 hover:border-slate-300 transition-all duration-200 bg-white hover:bg-slate-50"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 shrink-0 ${action.bg} ${action.color}`}>
                    <action.icon size={16} />
                  </div>
                  <div className="flex-1 font-medium text-slate-700 group-hover:text-slate-900 transition-colors text-sm">
                    {action.label}
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                </Link>
              ))}
            </div>
          </div>

          {/* System Notes */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-sm mt-auto">
            <ul className="space-y-1.5 text-slate-500 text-xs">
              <li className="flex items-start">
                <span className="mr-1.5 mt-0.5">•</span>
                <span>Mỗi tài khoản chỉ xem và quản lý dữ liệu canh tác của chính mình.</span>
              </li>
              <li className="flex items-start">
                <span className="mr-1.5 mt-0.5">•</span>
                <span>Các khóa API và thông tin nhạy cảm được lưu ở phía server, không hiển thị trên giao diện.</span>
              </li>
            </ul>
          </div>
          
        </div>
      </div>
    </div>
  );
}
