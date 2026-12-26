import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import PwaUpdatePrompt from './components/pwa/PwaUpdatePrompt';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import RootRedirect from './routes/RootRedirect';

// Public & Auth Pages (Lazy)
const HealthCheckPage = lazy(() => import('./pages/HealthCheckPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage'));

const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Farmer App Pages (Lazy)
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const CultivationAreaListPage = lazy(() => import('./pages/CultivationAreaListPage'));
const CultivationAreaCreatePage = lazy(() => import('./pages/CultivationAreaCreatePage'));
const CultivationAreaDetailPage = lazy(() => import('./pages/CultivationAreaDetailPage'));
const CultivationAreaEditPage = lazy(() => import('./pages/CultivationAreaEditPage'));
const CostsHarvestsPage = lazy(() => import('./pages/CostsHarvestsPage'));
const FarmingLogsPage = lazy(() => import('./pages/FarmingLogsPage'));
const WeatherPage = lazy(() => import('./pages/WeatherPage'));
const Diagnosis = lazy(() => import('./pages/Diagnosis'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const DraftsPage = lazy(() => import('./pages/DraftsPage'));
const FunctionsPage = lazy(() => import('./pages/FunctionsPage'));

// Admin Pages (Lazy)
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCultivationAreas = lazy(() => import('./pages/admin/AdminCultivationAreas'));
const AdminActivities = lazy(() => import('./pages/admin/AdminActivities'));
const AdminFeedback = lazy(() => import('./pages/admin/AdminFeedback'));

function PageLoadingFallback() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-6 text-slate-500">
      <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3"></div>
      <p className="text-xs sm:text-sm font-semibold text-slate-500">Đang tải...</p>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <PwaUpdatePrompt />
      <Toaster position="top-right" />
      <Suspense fallback={<PageLoadingFallback />}>
        <Routes>
          {/* Route gốc: chuyển hướng theo trạng thái đăng nhập */}
          <Route path="/" element={<RootRedirect />} />

          {/* Trang kiểm tra kết nối — chuyển sang /status */}
          <Route path="/status" element={<HealthCheckPage />} />

          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="cultivation-areas" element={<AdminCultivationAreas />} />
            <Route path="activities" element={<AdminActivities />} />
            <Route path="feedback" element={<AdminFeedback />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* App Routes with Layout */}
          <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            {/* /dashboard là alias của /overview */}
            <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<OverviewPage />} />
            <Route path="/functions" element={<FunctionsPage />} />
            <Route path="/cultivation-areas" element={<CultivationAreaListPage />} />
            <Route path="/cultivation-areas/create" element={<CultivationAreaCreatePage />} />
            <Route path="/cultivation-areas/:id" element={<CultivationAreaDetailPage />} />
            <Route path="/cultivation-areas/:id/edit" element={<CultivationAreaEditPage />} />
            <Route path="/costs-harvests" element={<CostsHarvestsPage />} />
            <Route path="/farming-logs" element={<FarmingLogsPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/diagnosis" element={<Diagnosis />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/drafts" element={<DraftsPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

export default App;
