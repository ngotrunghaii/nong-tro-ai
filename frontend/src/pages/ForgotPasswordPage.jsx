import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, Loader2, KeyRound, Phone } from 'lucide-react';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { sessionRevision } = useAuth();
  const [method, setMethod] = useState('email'); // 'email' or 'phone'
  
  // Email state
  const [email, setEmail] = useState('');
  const [isEmailSent, setIsEmailSent] = useState(false);
  
  // Phone state
  const [phone, setPhone] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(false);
  const emailSubmittingRef = useRef(false);
  const emailSuccessRef = useRef(false);
  const generationRef = useRef(0);
  const attemptRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    const generation = generationRef;
    return () => {
      mountedRef.current = false;
      generation.current++;
    };
  }, []);

  useLayoutEffect(() => {
    const attempt = attemptRef.current;
    if (attempt && (attempt.sessionToken !== authStorage.getToken() ||
        attempt.revision !== authStorage.getRevision())) {
      generationRef.current++;
      attemptRef.current = null;
      emailSubmittingRef.current = false;
      emailSuccessRef.current = false;
      setIsEmailSent(false);
      setLoading(false);
    }
  }, [sessionRevision]);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (emailSubmittingRef.current || emailSuccessRef.current) return;
    emailSubmittingRef.current = true;
    const attempt = { sessionToken: authStorage.getToken(), revision: authStorage.getRevision(), generation: ++generationRef.current };
    attemptRef.current = attempt;
    const isCurrent = () => mountedRef.current && generationRef.current === attempt.generation &&
      attempt.sessionToken === authStorage.getToken() && attempt.revision === authStorage.getRevision();
    if (!email || !email.trim()) {
      toast.error('Vui l\u00f2ng nh\u1eadp email');
      emailSubmittingRef.current = false;
      attemptRef.current = null;
      return;
    }
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/forgot-password', { email });
      if (!isCurrent()) return;
      if (res.data.success) {
        emailSuccessRef.current = true;
        setIsEmailSent(true);
        toast.success('\u0110\u00e3 g\u1eedi y\u00eau c\u1ea7u kh\u00f4i ph\u1ee5c m\u1eadt kh\u1ea9u');
      }
    } catch (err) {
      if (isCurrent()) toast.error(err.response?.data?.message || 'C\u00f3 l\u1ed7i x\u1ea3y ra. Vui l\u00f2ng th\u1eed l\u1ea1i sau.');
    } finally {
      if (isCurrent()) {
        if (!emailSuccessRef.current) {
          emailSubmittingRef.current = false;
          attemptRef.current = null;
        }
        setLoading(false);
      }
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!phone) {
      toast.error('Vui lòng nhập số điện thoại');
      return;
    }

    try {
      setLoading(true);
      const res = await authService.forgotPasswordPhone(phone);
      if (res.success) {
        setIsOtpSent(true);
        toast.success('Nếu số điện thoại tồn tại, mã khôi phục sẽ được gửi.');
      }
    } catch (err) {
      toast.error(err.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordPhone = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error('Vui lòng nhập mã OTP gồm 6 chữ số');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      setLoading(true);
      const res = await authService.resetPasswordPhone({ phone, otp, password: newPassword });
      if (res.success) {
        toast.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.');
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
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
          Khôi phục mật khẩu
        </h2>
        
        {(!isEmailSent && !isOtpSent) && import.meta.env.VITE_ENABLE_SMS_OTP === 'true' && (
          <div className="mt-6 flex justify-center space-x-4">
            <button
              onClick={() => setMethod('email')}
              className={`px-4 py-2 text-sm font-medium rounded-md flex items-center ${method === 'email' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'}`}
            >
              <Mail className="w-4 h-4 mr-2" />
              Email
            </button>
            <button
              onClick={() => setMethod('phone')}
              className={`px-4 py-2 text-sm font-medium rounded-md flex items-center ${method === 'phone' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'}`}
            >
              <Phone className="w-4 h-4 mr-2" />
              Số điện thoại
            </button>
          </div>
        )}
        
        {(!isEmailSent && !isOtpSent) && (
          <p className="mt-4 text-center text-sm text-slate-600 px-4">
            {method === 'email' 
              ? 'Nhập email đã đăng ký của bạn và chúng tôi sẽ gửi liên kết đặt lại mật khẩu.'
              : 'Nhập số điện thoại đã đăng ký để nhận mã xác thực OTP.'}
          </p>
        )}
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-2xl sm:px-10 border border-slate-100">
          
          {/* LUỒNG EMAIL */}
          {method === 'email' && (
            isEmailSent ? (
              <div className="text-center space-y-4">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                  <Mail className="h-6 w-6 text-green-600" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">Kiểm tra email của bạn</h3>
                <p className="text-sm text-slate-500">
                  Chúng tôi đã gửi một liên kết khôi phục mật khẩu đến <strong>{email}</strong>. 
                  Vui lòng kiểm tra hộp thư đến (hoặc thư rác).
                </p>
                <div className="pt-4">
                  <Link
                    to="/login"
                    className="w-full flex justify-center py-2.5 px-4 border border-emerald-600 rounded-lg shadow-sm text-sm font-medium text-emerald-600 bg-white hover:bg-emerald-50 focus:outline-none transition-colors"
                  >
                    Quay lại đăng nhập
                  </Link>
                </div>
              </div>
            ) : (
              <form className="space-y-6" onSubmit={handleEmailSubmit}>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                    Địa chỉ email
                  </label>
                  <div className="mt-1">
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                      placeholder="vidu@email.com"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Gửi liên kết khôi phục'}
                  </button>
                </div>
              </form>
            )
          )}

          {/* LUỒNG SỐ ĐIỆN THOẠI */}
          {method === 'phone' && (
            isOtpSent ? (
              <form className="space-y-6" onSubmit={handleResetPasswordPhone}>
                <div className="text-center mb-6">
                  <h3 className="text-lg font-medium text-slate-900">Nhập mã xác thực</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Mã xác thực đã được gửi đến số <strong>{phone}</strong>
                  </p>
                </div>

                <div>
                  <label htmlFor="otp" className="block text-sm font-medium text-slate-700">
                    Mã OTP (6 số)
                  </label>
                  <div className="mt-1">
                    <input
                      id="otp"
                      type="text"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                      className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm text-center text-lg tracking-widest"
                      placeholder="------"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">
                    Mật khẩu mới
                  </label>
                  <div className="mt-1">
                    <input
                      id="newPassword"
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                      placeholder="Tối thiểu 6 ký tự"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                    Xác nhận mật khẩu
                  </label>
                  <div className="mt-1">
                    <input
                      id="confirmPassword"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                      placeholder="Nhập lại mật khẩu mới"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors mb-4"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Đặt lại mật khẩu'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-emerald-600 rounded-lg shadow-sm text-sm font-medium text-emerald-600 bg-white hover:bg-emerald-50 focus:outline-none transition-colors"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Gửi lại mã OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <form className="space-y-6" onSubmit={handleSendOtp}>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                    Số điện thoại
                  </label>
                  <div className="mt-1">
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="appearance-none block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm"
                      placeholder="0901234567"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Gửi mã OTP'}
                  </button>
                </div>
                
                <p className="text-xs text-center text-slate-500 italic mt-4">
                  * SMS OTP là tính năng tùy chọn và sẽ được bật khi hệ thống hỗ trợ.
                </p>
              </form>
            )
          )}

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-500"
            >
              <ArrowLeft size={16} className="mr-1" />
              Quay lại Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
