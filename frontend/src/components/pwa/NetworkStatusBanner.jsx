import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';

export default function NetworkStatusBanner() {
  const isOnline = useNetworkStatus();
  const [showOnlineMsg, setShowOnlineMsg] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowOnlineMsg(false);
    } else if (isOnline && wasOffline) {
      // Just came back online
      setShowOnlineMsg(true);
      const timer = setTimeout(() => {
        setShowOnlineMsg(false);
        setWasOffline(false);
      }, 4000); // Hide after 4 seconds
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (!isOnline) {
    return (
      <div className="bg-rose-50 border-b border-rose-200 text-rose-700 px-4 py-2.5 flex items-center justify-center text-sm font-medium sticky top-0 z-[100] shadow-sm">
        <WifiOff size={16} className="mr-2 shrink-0" />
        <span className="text-center">Bạn đang ngoại tuyến. Một số chức năng cần kết nối Internet sẽ tạm thời không sử dụng được.</span>
      </div>
    );
  }

  if (showOnlineMsg) {
    return (
      <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-700 px-4 py-2 flex items-center justify-center text-sm font-medium sticky top-0 z-[100] shadow-sm animate-fade-out-up">
        <Wifi size={16} className="mr-2 shrink-0" />
        <span className="text-center">Đã kết nối lại Internet.</span>
      </div>
    );
  }

  return null;
}
