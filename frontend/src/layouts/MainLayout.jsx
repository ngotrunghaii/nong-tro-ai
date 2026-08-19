import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import BottomNav from '../components/layout/BottomNav';
import MobileMoreMenu from '../components/layout/MobileMoreMenu';
import FloatingChatbot from '../components/chatbot/FloatingChatbot';
import NetworkStatusBanner from '../components/pwa/NetworkStatusBanner';
import PwaUpdatePrompt from '../components/pwa/PwaUpdatePrompt';

export default function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);


  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);
  const closeSidebar = () => setIsSidebarOpen(false);

  const openMoreMenu = () => setIsMoreMenuOpen(true);
  const closeMoreMenu = () => setIsMoreMenuOpen(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-800 relative w-full">
      <PwaUpdatePrompt />

      {/* Mobile overlay for desktop sidebar drawer fallback */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar (Desktop + Drawer) */}
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full h-full overflow-hidden">
        <NetworkStatusBanner />
        <Topbar onToggleSidebar={toggleSidebar} />

        {/* Scrollable Content with Safe Area Bottom padding */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-5 lg:p-6 xl:p-8 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6 relative min-w-0 w-full">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav onOpenMoreMenu={openMoreMenu} isMoreOpen={isMoreMenuOpen} />

      {/* Mobile More Sheet */}
      <MobileMoreMenu isOpen={isMoreMenuOpen} onClose={closeMoreMenu} />

      {/* Floating Chatbot Assistant */}
      <FloatingChatbot />
    </div>
  );
}
