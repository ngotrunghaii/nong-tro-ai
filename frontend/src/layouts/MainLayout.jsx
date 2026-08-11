import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import FloatingChatbot from '../components/chatbot/FloatingChatbot';
import NetworkStatusBanner from '../components/pwa/NetworkStatusBanner';
import PwaUpdatePrompt from '../components/pwa/PwaUpdatePrompt';

export default function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-800 relative">
      <PwaUpdatePrompt />
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <NetworkStatusBanner />
        <Topbar onToggleSidebar={toggleSidebar} />
        
        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-5 lg:p-6 xl:p-8 pb-24 md:pb-6 relative">
          <Outlet />
        </main>
      </div>
      
      {/* Chatbot */}
      <FloatingChatbot />
    </div>
  );
}
