import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { AUTH_ERROR_CODES } from '../utils/authErrorCodes';
import toast from 'react-hot-toast';
import { KeyRound, Eye, EyeOff, Loader2, ArrowLeft } from 'lucide-react';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { sessionRevision } = useAuth();
  
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  
  const [showPassword, setShowPassword] = useState({
    new: false,
    confirm: false
  });
  
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [invalidToken, setInvalidToken] = useState(null);
  const mountedRef = useRef(false);
  const submittingRef = useRef(false);
  const completedRef = useRef(false);
  const generationRef = useRef(0);
  const attemptRef = useRef(null);
  const targetRef = useRef(token);

  useEffect(() => {
    mountedRef.current = true;
    const generation = generationRef;
    return () => {
      mountedRef.current = false;
      generation.current++;
    };
  }, []);

  useLayoutEffect(() => {
    targetRef.current = token;
    const attempt = attemptRef.current;
    if (attempt && (attempt.sessionToken !== authStorage.getToken() ||
        attempt.revision !== authStorage.getRevision() || attempt.target !== token)) {
      generationRef.current++;
      attemptRef.current = null;
      submittingRef.current = false;
      completedRef.current = false;
      setIsSuccess(false);
      setLoading(false);
    }
  }, [sessionRevision, token]);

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
    const attempt = { sessionToken: authStorage.getToken(), revision: authStorage.getRevision(), generation: ++generationRef.current, target: token };
    attemptRef.current = attempt;
    const isCurrent = () => mountedRef.current && generationRef.current === attempt.generation &&
      attempt.sessionToken === authStorage.getToken() && attempt.revision === authStorage.getRevision() && attempt.target === targetRef.current;
    const rejectLocally = (message) => {
      toast.error(message);
      submittingRef.current = false;
      attemptRef.current = null;
    };
    if (formData.newPassword !== formData.confirmPassword) {
      rejectLocally('M\u1eadt kh\u1ea9u m\u1edbi v\u00e0 x\u00e1c nh\u1eadn kh\u00f4ng kh\u1edbp');
      return;
    }
    if (formData.newPassword.length < 6) {
      rejectLocally('M\u1eadt kh\u1ea9u m\u1edbi ph\u1ea3i c\u00f3 \u00edt nh\u1ea5t 6 k\u00fd t\u1ef1');
      return;
    }
    if (new TextEncoder().encode(formData.newPassword).length > 72) {
      rejectLocally('M\u1eadt kh\u1ea9u m\u1edbi kh\u00f4ng \u0111\u01b0\u1ee3c v\u01b0\u1ee3t qu\u00e1 72 byte UTF-8');
      return;
    }
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/reset-password/' + token, { newPassword: formData.newPassword, confirmPassword: formData.confirmPassword });
      if (!isCurrent()) return;
      if (res.data.success) {
        completedRef.current = true;
        setIsSuccess(true);
        toast.success('\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u th\u00e0nh c\u00f4ng!');
      }
    } catch (err) {
      if (isCurrent() && err.response?.data?.code === AUTH_ERROR_CODES.RESET_TOKEN_INVALID) setInvalidToken(token);
      if (isCurrent()) toast.error(err.response?.data?.message || 'Li\u00ean k\u1ebft kh\u00f4ng h\u1ee3p l\u1ec7 ho\u1eb7c \u0111\u00e3 h\u1ebft h\u1ea1n.');
    } finally {
      if (isCurrent()) {
        if (!completedRef.current) {
          submittingRef.current = false;
          attemptRef.current = null;
        }
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-emerald-600" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-2xl font-bold text-slate-900 tracking-tight">
          Tạo mật khẩu mới
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600 px-4">
          Vui lòng nhập mật khẩu mới cho tài khoản của bạn.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-2xl sm:px-10 border border-slate-100">
          {isSuccess ? (
            <div className="text-center space-y-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-900">Thành công!</h3>
              <p className="text-sm text-slate-500">
                Mật khẩu của bạn đã được đặt lại thành công. Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
              </p>
              <div className="pt-4">
                <button
                  onClick={() => navigate('/login')}
                  className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none transition-colors"
                >
                  Đăng nhập ngay
                </button>
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              {invalidToken === token && (
                <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Liên kết đã hết hạn, đã được sử dụng hoặc không phải liên kết mới nhất.{' '}
                  <Link to="/forgot-password" className="font-semibold underline">Yêu cầu liên kết mới</Link>
                </div>
              )}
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
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">Xác nhận mật khẩu</label>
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
                  {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden="true" />Đang lưu...</> : 'Lưu mật khẩu mới'}
                </button>
              </div>
            </form>
          )}

          {!isSuccess && (
            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-500"
              >
                <ArrowLeft size={16} className="mr-1" />
                Quay lại Đăng nhập
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
