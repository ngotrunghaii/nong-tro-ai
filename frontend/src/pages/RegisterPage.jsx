import React, { useState, useEffect, useRef } from 'react';
import { Leaf, UserPlus, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';

export default function RegisterPage() {
  const navigate = useNavigate();
  const timeoutRef = useRef(null);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  const [status, setStatus] = useState('idle'); // 'idle', 'loading', 'success', 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Basic frontend validation
    if (!formData.fullName || !formData.email || !formData.password) {
      setStatus('error');
      setErrorMsg('Vui lòng điền đầy đủ họ tên, email và mật khẩu.');
      return;
    }
    if (formData.password.length < 6) {
      setStatus('error');
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    if (status === 'success') return; // Prevent multiple submissions
    if (status === 'loading') return;

    setStatus('loading');
    try {
      const result = await authService.register(formData);
      if (result.success) {
        setStatus('success');
        setSuccessMsg(result.message || 'Đăng ký tài khoản thành công!');
        // Keep name, email, phone, but clear password
        setFormData(prev => ({ ...prev, password: '' }));

        // Navigate to login after 1.5 seconds
        timeoutRef.current = setTimeout(() => {
          navigate('/login', {
            replace: true,
            state: {
              email: formData.email,
              message: 'Đăng ký thành công. Vui lòng đăng nhập.'
            }
          });
        }, 1500);

      } else {
        setStatus('error');
        setErrorMsg('Phản hồi từ server không hợp lệ.');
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
        <div className="flex flex-col items-center mb-6 sm:mb-8 text-center">
          <div style={{ width: 70, height: 70, borderRadius: 18, background: '#ecfdf5', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <img src="/logo-nth-icon.png" alt="Nông Trợ AI" style={{ width: '80%', height: '80%', objectFit: 'contain' }} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">Đăng ký tài khoản</h1>
          <p className="text-slate-500 text-sm">
            Quản lý canh tác, chi phí và mùa vụ dễ dàng hơn cùng Nông Trợ AI.
          </p>
        </div>

        {/* Notifications */}
        {status === 'error' && (
          <div className="mb-6 flex p-3 rounded-md bg-red-50 text-red-600 border border-red-100 items-start">
            <AlertCircle size={20} className="mr-3 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{errorMsg}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="mb-6 flex p-3 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 items-start">
            <CheckCircle size={20} className="mr-3 shrink-0 mt-0.5" />
            <div className="flex flex-col">
              <p className="text-sm font-medium">{successMsg}</p>
              <p className="text-xs text-emerald-600 mt-1">Bạn đã có thể sử dụng tài khoản này. Chức năng đăng nhập sẽ sớm ra mắt.</p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Nhập họ và tên"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
              disabled={status === 'loading'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Nông Trợ AI"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
              disabled={status === 'loading'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Số điện thoại
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="09xx xxx xxx"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
              disabled={status === 'loading'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Tối thiểu 6 ký tự"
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
              <UserPlus size={18} className="mr-2" />
            )}
            {status === 'loading' ? 'Đang xử lý...' : 'Đăng ký'}
          </button>
        </form>
      </div>
    </div>
  );
}
