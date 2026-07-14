import { Routes, Route } from 'react-router-dom'
import HealthCheckPage from './pages/HealthCheckPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import MainLayout from './layouts/MainLayout'
import OverviewPage from './pages/OverviewPage'
import CultivationAreaListPage from './pages/CultivationAreaListPage'
import CultivationAreaCreatePage from './pages/CultivationAreaCreatePage'
import CultivationAreaDetailPage from './pages/CultivationAreaDetailPage'
import CultivationAreaEditPage from './pages/CultivationAreaEditPage'
import CostsHarvestsPage from './pages/CostsHarvestsPage'
import FarmingLogsPage from './pages/FarmingLogsPage'
import WeatherPage from './pages/WeatherPage'
import AIDiagnosisPage from './pages/AIDiagnosisPage'
import ReportsPage from './pages/ReportsPage'
import HelpPage from './pages/HelpPage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminCultivationAreas from './pages/admin/AdminCultivationAreas'
import AdminLayout from './layouts/AdminLayout'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HealthCheckPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="cultivation-areas" element={<AdminCultivationAreas />} />
          <Route path="activities" element={<div className="p-8 font-medium text-slate-500 text-center">Chức năng quản lý hoạt động đang được phát triển...</div>} />
        </Route>
        
        {/* App Routes with Layout */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/cultivation-areas" element={<CultivationAreaListPage />} />
          <Route path="/cultivation-areas/create" element={<CultivationAreaCreatePage />} />
          <Route path="/cultivation-areas/:id" element={<CultivationAreaDetailPage />} />
          <Route path="/cultivation-areas/:id/edit" element={<CultivationAreaEditPage />} />
          <Route path="/costs-harvests" element={<CostsHarvestsPage />} />
          <Route path="/farming-logs" element={<FarmingLogsPage />} />
          <Route path="/weather" element={<WeatherPage />} />
          <Route path="/ai-diagnosis" element={<AIDiagnosisPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
