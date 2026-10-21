import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import BottomNav from '../components/layout/BottomNav';
import FloatingChatbot from '../components/chatbot/FloatingChatbot';
import NetworkStatusBanner from '../components/pwa/NetworkStatusBanner';
import useVisualViewport from '../hooks/useVisualViewport';

export default function MainLayout() {
  useVisualViewport();

  return (
    <div className="farmer-layout flex h-dvh bg-slate-50 overflow-hidden text-slate-800 relative w-full">

      <div className="hidden md:flex shrink-0"><Sidebar /></div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full h-full overflow-hidden">
        <NetworkStatusBanner />
        <Topbar />

        {/* Scrollable Content with Safe Area Bottom padding */}
        <main id="main-content" className="farmer-content flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 md:p-5 lg:p-6 xl:p-8 relative min-w-0 w-full">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Floating Chatbot Assistant */}
      <FloatingChatbot />
    </div>
  );
}
