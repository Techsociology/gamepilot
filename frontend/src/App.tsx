import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ShopProvider } from './context/ShopContext'
import { ThemeProvider } from './context/ThemeContext'
import { Layout } from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Setup from './pages/Setup'
import Welcome from './pages/Welcome'
import CustomerDashboard from './pages/CustomerDashboard'
import NewRequest from './pages/NewRequest'
import RequestDetail from './pages/RequestDetail'
import ShopDashboard from './pages/ShopDashboard'
import ShopReports from './pages/ShopReports'
import ShopSettings from './pages/ShopSettings'
import GamesCatalog from './pages/GamesCatalog'
import './styles/theme.css'

function ProtectedShop({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (!user || user.role !== 'shop_owner') return <Navigate to="/login" />
  return <>{children}</>
}

function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'shop_owner') return <Navigate to="/shop" replace />
  return <CustomerDashboard />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ShopProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/welcome" element={<ProtectedShop><Welcome /></ProtectedShop>} />
              <Route path="/new-request" element={<RequireLogin><NewRequest /></RequireLogin>} />
              <Route path="/request/:id" element={<RequireLogin><RequestDetail /></RequireLogin>} />
              <Route path="/shop" element={<ProtectedShop><ShopDashboard /></ProtectedShop>} />
              <Route path="/shop/settings" element={<Navigate to="/shop/settings/general" />} />
              <Route path="/shop/settings/:tab" element={<ProtectedShop><ShopSettings /></ProtectedShop>} />
              <Route path="/shop/reports" element={<ProtectedShop><ShopReports /></ProtectedShop>} />
              <Route path="/shop/games" element={<ProtectedShop><GamesCatalog /></ProtectedShop>} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        </BrowserRouter>
        </ShopProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
