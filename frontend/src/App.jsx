import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import HealthCheckPage from './pages/HealthCheckPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import MainLayout from './layouts/MainLayout'
import OverviewPage from './pages/OverviewPage'
import CultivationAreaListPage from './pages/CultivationAreaListPage'
import CultivationAreaCreatePage from './pages/CultivationAreaCreatePage'
import CultivationAreaDetailPage from './pages/CultivationAreaDetailPage'
import CultivationAreaEditPage from './pages/CultivationAreaEditPage'
import CostsHarvestsPage from './pages/CostsHarvestsPage'
import FarmingLogsPage from './pages/FarmingLogsPage'
import WeatherPage from './pages/WeatherPage'
import Diagnosis from './pages/Diagnosis'
import ReportsPage from './pages/ReportsPage'
import HelpPage from './pages/HelpPage'
import ProfilePage from './pages/ProfilePage'
import DraftsPage from './pages/DraftsPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminCultivationAreas from './pages/admin/AdminCultivationAreas'
import AdminActivities from './pages/admin/AdminActivities'
import AdminFeedback from './pages/admin/AdminFeedback'
import AdminLayout from './layouts/AdminLayout'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'
import RootRedirect from './routes/RootRedirect'

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <Routes>
        {/* Route gốc: chuyển hướng theo trạng thái đăng nhập */}
        <Route path="/" element={<RootRedirect />} />

        {/* Trang kiểm tra kết nối — chuyển sang /status */}
        <Route path="/status" element={<HealthCheckPage />} />

        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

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
        </Route>

        {/* App Routes with Layout */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          {/* /dashboard là alias của /overview */}
          <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<OverviewPage />} />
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
      </Routes>
    </AuthProvider>
  )
}

export default App
