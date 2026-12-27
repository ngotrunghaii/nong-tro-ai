import { useState, useEffect } from 'react';
import { LogIn, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../contexts/AuthContext';
import GoogleSignIn from '../components/auth/GoogleSignIn';
import InstallAppButton from '../components/pwa/InstallAppButton';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, sessionNotice } = useAuth();
  
  const [formData, setFormData] = useState({
    email: location.state?.email || '',
    password: '',
  });

  const [status, setStatus] = useState(location.state?.message ? 'success' : 'idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [successMsg, setSuccessMsg] = useState(location.state?.message || '');

  // Clear location state so message doesn't persist on refresh
  useEffect(() => {
    if (location.state?.email || location.state?.message) {
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Basic frontend validation
    if (!formData.email || !formData.password) {
      setStatus('error');
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setStatus('loading');
    try {
      const result = await authService.login(formData);
      if (result.success) {
        setStatus('success');
        setSuccessMsg(result.message || 'Đăng nhập thành công!');
        
        // Save token and user info via Context
        login(result.data.user, result.data.token);

        // Redirect to appropriate dashboard after a short delay
        setTimeout(() => {
          if (result.data.user.role === 'admin') {
            navigate('/admin', { replace: true });
          } else {
            navigate('/overview', { replace: true });
          }
        }, 1000);
      } else {
        setStatus('error');
        setErrorMsg('Đăng nhập thất bại.');
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-slate-800">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-slate-100 p-5 sm:p-8">
        {/* Header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div style={{ width: 70, height: 70, borderRadius: 18, background: '#ecfdf5', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <img src="/logo-nth-icon.png" alt="Nông Trợ AI" style={{ width: '80%', height: '80%', objectFit: 'contain' }} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">Đăng nhập Nông Trợ AI</h1>
          <p className="text-slate-500 text-sm">
            Quản lý canh tác, chi phí và mùa vụ dễ dàng hơn.
          </p>
        </div>

        {/* Notifications */}
        {sessionNotice && (
          <div role="alert" className="mb-6 p-3 rounded-md bg-red-50 text-red-600 border border-red-100">
            <p className="text-sm font-medium">{sessionNotice}</p>
          </div>
        )}
        {status === 'error' && (
          <div className="mb-6 flex p-3 rounded-md bg-red-50 text-red-600 border border-red-100 items-start">
            <AlertCircle size={20} className="mr-3 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{errorMsg}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="mb-6 flex p-3 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 items-start">
            <CheckCircle size={20} className="mr-3 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{successMsg}</p>
          </div>
        )}

        <GoogleSignIn disabled={status === 'loading'} onLinkingChange={setLinkingGoogle} />

        {/* Form */}
        <form hidden={linkingGoogle} onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="farmer@example.com"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
              disabled={status === 'loading'}
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-slate-700">
                Mật khẩu <span className="text-red-500">*</span>
              </label>
              <Link to="/forgot-password" className="text-sm font-medium text-emerald-600 hover:text-emerald-500 transition-colors">
                Quên mật khẩu?
              </Link>
            </div>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
              disabled={status === 'loading'}
            />
          </div>

          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed min-h-[48px]"
          >
            {status === 'loading' ? (
              <Loader2 size={18} className="animate-spin mr-2" />
            ) : (
              <LogIn size={18} className="mr-2" />
            )}
            {status === 'loading' ? 'Đang xử lý...' : 'Đăng nhập'}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 text-center text-sm text-slate-600">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-emerald-600 hover:text-emerald-500 transition-colors">
            Đăng ký ngay
          </Link>
        </div>

        <InstallAppButton className="mt-4" />

        {/* A new tab keeps what has been typed in the form. */}
        <p className="mt-2 text-center text-sm">
          <Link to="/privacy-policy" target="_blank" className="inline-flex items-center min-h-[44px] text-slate-500 underline hover:text-emerald-600 transition-colors">
            Chính sách quyền riêng tư
          </Link>
        </p>
      </div>
    </div>
  );
}
