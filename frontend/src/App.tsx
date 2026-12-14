import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { AppLayout } from '@/components/layout/AppLayout';
import { Home } from '@/pages/Home';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { Dialogs } from '@/pages/Dialogs';
import { DialogCreate } from '@/pages/DialogCreate';
import { DialogDetail } from '@/pages/DialogDetail';
import { UsersPage } from '@/pages/Users';
import { Profile } from '@/pages/Profile';

function AuthRequired({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Загрузка...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function Guest({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Загрузка...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dialogs" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Guest><Login /></Guest>} />
        <Route path="/register" element={<Guest><Register /></Guest>} />
        <Route
          element={
            <AppLayout>
              <AuthRequired>
                <Routes>
                  <Route path="dialogs" element={<Dialogs />} />
                  <Route path="dialogs/create" element={<DialogCreate />} />
                  <Route path="dialogs/:id" element={<DialogDetail />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="profile" element={<Profile />} />
                </Routes>
              </AuthRequired>
            </AppLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
