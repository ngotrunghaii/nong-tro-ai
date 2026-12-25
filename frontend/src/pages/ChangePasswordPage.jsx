import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../services/apiClient';
import { authStorage } from '../utils/authStorage';
import toast from 'react-hot-toast';
import { Lock, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const { user, logout, sessionRevision } = useAuth();
  const withoutPassword = user?.hasPassword === false; // signed up with Google
  
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  });
  
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(false);
  const submittingRef = useRef(false);
  const completedRef = useRef(false);
  const generationRef = useRef(0);
  const attemptRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    const generation = generationRef;
    const timer = timerRef;
    return () => {
      mountedRef.current = false;
      generation.current++;
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, []);

  // AuthContext.login also advances this revision when a token string is reused.
  useEffect(() => {
    const attempt = attemptRef.current;
    if (attempt && (attempt.token !== authStorage.getToken() ||
        attempt.revision !== authStorage.getRevision())) {
      generationRef.current++;
      attemptRef.current = null;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      submittingRef.current = false;
      completedRef.current = false;
      setLoading(false);
    }
  }, [sessionRevision]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleShowPassword = (field) => {
    setShowPassword(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || completedRef.current) return;
    submittingRef.current = true;

    const attempt = {
      token: authStorage.getToken(),
      revision: authStorage.getRevision(),
      generation: ++generationRef.current,
    };
    attemptRef.current = attempt;
    const isCurrent = () => mountedRef.current && generationRef.current === attempt.generation &&
      attempt.token === authStorage.getToken() &&
      attempt.revision === authStorage.getRevision();
    const rejectLocally = (message) => {
      toast.error(message);
      submittingRef.current = false;
      attemptRef.current = null;
    };
    
    if (formData.newPassword !== formData.confirmPassword) {
      rejectLocally('Mật khẩu mới và xác nhận không khớp');
      return;
    }

    if (formData.newPassword.length < 6) {
      rejectLocally('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    if (new TextEncoder().encode(formData.newPassword).length > 72) {
      rejectLocally('Mật khẩu mới không được vượt quá 72 byte UTF-8');
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.patch('/auth/change-password', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword
      });

      if (!isCurrent()) return;
      if (res.data.success) {
        completedRef.current = true;
        toast.success('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          if (!isCurrent()) return;
          logout();
          navigate('/login');
        }, 2000);
      } else {
        toast.error('Đổi mật khẩu thất bại');
      }
    } catch (err) {
      if (isCurrent()) toast.error(err.response?.data?.message || 'Đổi mật khẩu thất bại');
    } finally {
      if (isCurrent()) {
        if (!completedRef.current) {
          submittingRef.current = false;
          attemptRef.current = null;
        }
        if (!completedRef.current) setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
            <Lock className="w-6 h-6 text-emerald-600" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-2xl font-bold text-slate-900 tracking-tight">
          Đổi mật khẩu
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Tạo mật khẩu mới an toàn cho tài khoản của bạn
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-2xl sm:px-10 border border-slate-100">
          {withoutPassword && (
            <div role="status" className="text-sm text-slate-700 space-y-4">
              <p>Tài khoản này đăng nhập bằng Google nên chưa có mật khẩu. Bạn có thể tạo mật khẩu qua email <strong className="break-words">{user.email}</strong>.</p>
              <Link to="/forgot-password" className="w-full flex justify-center items-center min-h-[44px] px-4 rounded-lg font-medium text-white bg-emerald-600 hover:bg-emerald-700">Tạo mật khẩu qua email</Link>
            </div>
          )}
          <form hidden={withoutPassword} className="space-y-5" onSubmit={handleSubmit}>
            
            {/* Current Password */}
            <div>
              <label htmlFor="currentPassword" className="block text-sm font-medium text-slate-700">Mật khẩu hiện tại</label>
              <div className="mt-1 relative">
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showPassword.current ? 'text' : 'password'}
                  required
                  value={formData.currentPassword}
                  onChange={handleChange}
                  className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                  placeholder="Nhập mật khẩu hiện tại"
                />
                <button
                  type="button"
                  aria-label={showPassword.current ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  onClick={() => toggleShowPassword('current')}
                >
                  {showPassword.current ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">Mật khẩu mới</label>
              <div className="mt-1 relative">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showPassword.new ? 'text' : 'password'}
                  required
                  value={formData.newPassword}
                  onChange={handleChange}
                  className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                  placeholder="Ít nhất 6 ký tự, tối đa 72 byte UTF-8"
                />
                <button
                  type="button"
                  aria-label={showPassword.new ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  onClick={() => toggleShowPassword('new')}
                >
                  {showPassword.new ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">Xác nhận mật khẩu mới</label>
              <div className="mt-1 relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword.confirm ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                  placeholder="Nhập lại mật khẩu mới"
                />
                <button
                  type="button"
                  aria-label={showPassword.confirm ? 'Ẩn xác nhận mật khẩu mới' : 'Hiện xác nhận mật khẩu mới'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  onClick={() => toggleShowPassword('confirm')}
                >
                  {showPassword.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Đổi mật khẩu'}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/profile')}
              className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-500"
            >
              <ArrowLeft size={16} className="mr-1" />
              Quay lại Hồ sơ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
