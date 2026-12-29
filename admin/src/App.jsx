import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/auth.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { AiAssistantPage } from './pages/AiAssistantPage.jsx';
import { ManageAppsPage } from './pages/ManageAppsPage.jsx';

function AdminRoutes() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-[var(--text-muted)]">
        Verifying session...
      </div>
    );
  }

  const isAuthorized = Boolean(user && ['admin', 'moderator'].includes(user.role));
  if (!isAuthorized) {
    return <LoginPage />;
  }

  return (
    <AdminLayout user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/ai-assistant" element={<AiAssistantPage />} />
        <Route path="/applications" element={<ManageAppsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AdminRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
