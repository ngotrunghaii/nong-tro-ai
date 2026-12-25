import React, { useState, useEffect } from 'react';
import { Leaf, Activity, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { healthService } from '../services/healthService';

export default function HealthCheckPage() {
  const [status, setStatus] = useState('loading'); // 'loading', 'success', 'error'
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const checkBackendHealth = async () => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const result = await healthService.checkHealth();
      if (result.success) {
        setData(result.data);
        setStatus('success');
      } else {
        setStatus('error');
        setErrorMsg('Phản hồi từ máy chủ không hợp lệ.');
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg(error.message || 'Không thể kết nối đến máy chủ.');
    }
  };

  useEffect(() => {
    checkBackendHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-slate-800">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-slate-100 p-8">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
            <Leaf size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Nông Trợ AI</h1>
          <p className="text-slate-500 text-sm">
            Hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng.
          </p>
        </div>

        {/* Status Card */}
        <div className="bg-slate-50 rounded-lg p-6 mb-8 border border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Activity size={16} /> Trạng thái kết nối
          </h2>
          
          <div className="flex flex-col gap-3">
            {status === 'loading' && (
              <div className="flex items-center text-slate-500">
                <RefreshCw size={20} className="animate-spin mr-3 text-emerald-500" />
                <span>Đang kiểm tra kết nối...</span>
              </div>
            )}

            {status === 'success' && (
              <div className="flex items-center text-emerald-600 bg-emerald-50 p-3 rounded-md border border-emerald-100">
                <CheckCircle size={20} className="mr-3 shrink-0" />
                <div>
                  <p className="font-medium">Kết nối thành công</p>
                  {data?.timestamp && (
                    <p className="text-xs text-emerald-500 mt-1">Cập nhật: {new Date(data.timestamp).toLocaleString('vi-VN')}</p>
                  )}
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="flex flex-col text-red-600 bg-red-50 p-3 rounded-md border border-red-100">
                <div className="flex items-center">
                  <AlertCircle size={20} className="mr-3 shrink-0" />
                  <span className="font-medium">Kết nối thất bại</span>
                </div>
                <p className="text-sm text-red-500 mt-2 ml-8">{errorMsg}</p>
                <p className="text-xs text-slate-500 mt-2 ml-8">Vui lòng kiểm tra mạng rồi bấm “Kiểm tra lại”. Nếu vẫn không được, hệ thống có thể đang bảo trì.</p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <button 
          onClick={checkBackendHealth}
          disabled={status === 'loading'}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {status === 'loading' ? (
            <RefreshCw size={18} className="animate-spin mr-2" />
          ) : (
            <RefreshCw size={18} className="mr-2" />
          )}
          Kiểm tra lại
        </button>
        <Link to="/" className="mt-3 flex min-h-[44px] items-center justify-center text-sm font-semibold text-emerald-700 hover:underline">Về trang chính</Link>
      </div>
    </div>
  );
}
