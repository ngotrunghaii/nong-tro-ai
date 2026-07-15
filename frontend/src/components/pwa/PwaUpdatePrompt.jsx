import React from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download, X } from 'lucide-react';

export default function PwaUpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // SW is registered
    },
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-slate-800 text-white p-4 rounded-2xl shadow-xl z-[150] flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Download size={18} className="text-sky-400" />
          <h3 className="font-bold text-sm">Đã có phiên bản mới của Nông Trợ AI</h3>
        </div>
        <button 
          onClick={close}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex items-center justify-end gap-3 mt-1">
        <button 
          onClick={close}
          className="text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5"
        >
          Để sau
        </button>
        <button 
          onClick={() => updateServiceWorker(true)}
          className="text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white px-4 py-1.5 rounded-lg transition-colors"
        >
          Cập nhật
        </button>
      </div>
    </div>
  );
}
