import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { TenantsPage } from './pages/TenantsPage'
import { TenantDetailPage } from './pages/TenantDetailPage'
import { ApiKeysPage } from './pages/ApiKeysPage'
import { LLMProvidersPage } from './pages/LLMProvidersPage'
import { AIUsagePage } from './pages/AIUsagePage'

export default function App() {
  const { isAuthenticated, login, logout } = useAuth()

  if (isAuthenticated === null) return null // loading

  return (
    <BrowserRouter>
      {!isAuthenticated ? (
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={login} />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      ) : (
        <Layout onLogout={logout}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/tenants" element={<TenantsPage />} />
            <Route path="/tenants/:id" element={<TenantDetailPage />} />
            <Route path="/keys" element={<ApiKeysPage />} />
            <Route path="/llm-providers" element={<LLMProvidersPage />} />
            <Route path="/ai-usage" element={<AIUsagePage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Layout>
      )}
    </BrowserRouter>
  )
}
