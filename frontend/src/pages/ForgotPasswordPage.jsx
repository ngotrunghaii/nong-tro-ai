import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, Loader2, KeyRound, Phone } from 'lucide-react';

const RESEND_SECONDS = 60;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { sessionRevision } = useAuth();
  const [method, setMethod] = useState('email'); // 'email' or 'phone'
  
  // Email state
  const [email, setEmail] = useState('');
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  
  // Phone state
  const [phone, setPhone] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(false);
  const phoneSubmittingRef = useRef(false);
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

  useEffect(() => {
    if (!resendIn) return undefined;
    const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  useLayoutEffect(() => {
    const attempt = attemptRef.current;
    if (attempt && (attempt.sessionToken !== authStorage.getToken() ||
        attempt.revision !== authStorage.getRevision())) {
      generationRef.current++;
      attemptRef.current = null;
      phoneSubmittingRef.current = false;
      setPhone(''); setOtp(''); setNewPassword(''); setConfirmPassword(''); setIsOtpSent(false);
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
        setResendIn(RESEND_SECONDS);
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

  const handleResendEmail = (e) => {
    if (loading || resendIn) return;
    emailSuccessRef.current = false;
    emailSubmittingRef.current = false;
    handleEmailSubmit(e);
  };
  const useOtherEmail = () => {
    generationRef.current++;
    attemptRef.current = null;
    emailSuccessRef.current = false;
    emailSubmittingRef.current = false;
    setLoading(false);
    setIsEmailSent(false);
  };

  const beginPhoneAttempt = () => {
    if (phoneSubmittingRef.current) return null;
    phoneSubmittingRef.current = true;
    const attempt = { sessionToken: authStorage.getToken(), revision: authStorage.getRevision(), generation: ++generationRef.current };
    attemptRef.current = attempt;
    return attempt;
  };
  const isCurrentPhone = attempt => mountedRef.current && generationRef.current === attempt.generation &&
    attempt.sessionToken === authStorage.getToken() && attempt.revision === authStorage.getRevision();
  const finishPhoneAttempt = attempt => {
    if (!isCurrentPhone(attempt)) return;
    phoneSubmittingRef.current = false;
    setLoading(false);
    // Retain the last scope so a later session change clears the OTP panel too.
  };
  const changeMethod = next => {
    generationRef.current++;
    attemptRef.current = null;
    phoneSubmittingRef.current = false;
    emailSubmittingRef.current = false; emailSuccessRef.current = false;
    setLoading(false); setIsOtpSent(false); setOtp(''); setNewPassword(''); setConfirmPassword('');
    setMethod(next);
  };
  const handleSendOtp = async e => {
    e.preventDefault();
    const attempt = beginPhoneAttempt();
    if (!attempt) return;
    if (!phone.trim()) { toast.error('Vui l\u00f2ng nh\u1eadp s\u1ed1 \u0111i\u1ec7n tho\u1ea1i'); finishPhoneAttempt(attempt); return; }
    try {
      setLoading(true);
      const res = await authService.forgotPasswordPhone(phone);
      if (!isCurrentPhone(attempt)) return;
      if (res.success) { setIsOtpSent(true); toast.success('N\u1ebfu s\u1ed1 \u0111i\u1ec7n tho\u1ea1i t\u1ed3n t\u1ea1i, m\u00e3 kh\u00f4i ph\u1ee5c s\u1ebd \u0111\u01b0\u1ee3c g\u1eedi.'); }
    } catch (err) { if (isCurrentPhone(attempt)) toast.error(err.message || 'C\u00f3 l\u1ed7i x\u1ea3y ra. Vui l\u00f2ng th\u1eed l\u1ea1i sau.'); }
    finally { finishPhoneAttempt(attempt); }
  };
  const handleResetPasswordPhone = async e => {
    e.preventDefault();
    const attempt = beginPhoneAttempt();
    if (!attempt) return;
    if (!/^\d{6}$/.test(otp) || newPassword.length < 6 || new TextEncoder().encode(newPassword).length > 72 || newPassword !== confirmPassword) {
      toast.error('Ki\u1ec3m tra OTP 6 ch\u1eef s\u1ed1, m\u1eadt kh\u1ea9u t\u1eeb 6 k\u00fd t\u1ef1/t\u1ed1i \u0111a 72 byte v\u00e0 x\u00e1c nh\u1eadn kh\u1edbp.');
      finishPhoneAttempt(attempt); return;
    }
    try {
      setLoading(true);
      const res = await authService.resetPasswordPhone({ phone, otp, password: newPassword });
      if (!isCurrentPhone(attempt)) return;
      if (res.success) { toast.success('\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u th\u00e0nh c\u00f4ng. Vui l\u00f2ng \u0111\u0103ng nh\u1eadp l\u1ea1i.'); navigate('/login'); }
    } catch (err) { if (isCurrentPhone(attempt)) toast.error(err.message || 'C\u00f3 l\u1ed7i x\u1ea3y ra. Vui l\u00f2ng th\u1eed l\u1ea1i sau.'); }
    finally { finishPhoneAttempt(attempt); }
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
              onClick={() => changeMethod('email')}
              className={`px-4 py-2 text-sm font-medium rounded-md flex items-center ${method === 'email' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'}`}
            >
              <Mail className="w-4 h-4 mr-2" />
              Email
            </button>
            <button
              onClick={() => changeMethod('phone')}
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
                  Nếu <strong className="break-all">{email}</strong> khớp với một tài khoản, liên kết đặt lại mật khẩu sẽ được gửi đến hộp thư này trong vài phút.
                  Liên kết có hiệu lực 15 phút. Hãy kiểm tra cả thư rác.
                </p>
                <p className="text-sm text-slate-500">Khi gửi lại, chỉ liên kết trong email mới nhất dùng được.</p>
                <div className="pt-4 space-y-3">
                  <button
                    type="button"
                    onClick={handleResendEmail}
                    disabled={loading || resendIn > 0}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Đang gửi...' : resendIn > 0 ? `Gửi lại email sau ${resendIn} giây` : 'Gửi lại email'}
                  </button>
                  <button
                    type="button"
                    onClick={useOtherEmail}
                    className="w-full py-2.5 text-sm font-medium text-emerald-600 hover:text-emerald-500"
                  >
                    Dùng email khác
                  </button>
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
                    {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden="true" />Đang gửi...</> : 'Gửi liên kết khôi phục'}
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
                    Nếu số điện thoại khớp với tài khoản đủ điều kiện, mã sẽ được gửi đến <strong>{phone}</strong>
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
