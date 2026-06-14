import { Routes, Route } from 'react-router-dom'
import HealthCheckPage from './pages/HealthCheckPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import MainLayout from './layouts/MainLayout'
import OverviewPage from './pages/OverviewPage'
import CultivationAreaListPage from './pages/CultivationAreaListPage'
import CultivationAreaCreatePage from './pages/CultivationAreaCreatePage'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HealthCheckPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* App Routes with Layout */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/cultivation-areas" element={<CultivationAreaListPage />} />
          <Route path="/cultivation-areas/create" element={<CultivationAreaCreatePage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
