import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';

import { AuthProvider, useAuth } from '../providers/AuthProvider';
import { WebSocketProvider } from '../providers/WebSocketProvider';
import ProtectedRoute from './ProtectedRoute';

import LoginPage from '../../pages/Login/LoginPage';
import ChatsPage from '../../pages/Chats/ChatsPage';
import DialogPage from '../../pages/Dialog/DialogPage';
import ProfilePage from '../../pages/Profile/ProfilePage';
import RegisterPage from '../../pages/Registration/RegisterPage';
import VerifyEmailPage from '../../pages/Registration/VerifyEmailPage';
import SetPasswordPage from '../../pages/Registration/SetPasswordPage';
import RegistrationSuccessPage from '../../pages/Registration/RegistrationSuccessPage';
import ProfileEditPage from '../../pages/Profile/ProfileEditPage';
import SessionsPage from '../../pages/Sessions/SessionsPage';

function PublicRoute() {
    const { profile, loading, error } = useAuth();

    if (loading) {
        return <div>Загрузка...</div>;
    }

    if (error) {
        return <div>{error}</div>;
    }

    if (profile) {
        return <Navigate to="/chats" replace />;
    }

    return <LoginPage />;
}

function AppRoutes() {
    return (
        <Routes>
            {/* Публичные страницы */}
            <Route path="/login" element={<PublicRoute />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register/verify" element={<VerifyEmailPage />} />
            <Route path="/register/password" element={<SetPasswordPage />} />
            <Route path="/register/success" element={<RegistrationSuccessPage />} />

            {/* Страницы для авторизованных пользователей */}
            <Route element={<ProtectedRoute />}>
                <Route path="/chats" element={<ChatsPage />} />
                <Route path="/dialogs/:dialogId" element={<DialogPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/edit" element={<ProfileEditPage />} />
                <Route path="/sessions" element={<SessionsPage />} />
            </Route>

            {/* Главная страница */}
            <Route path="/" element={<Navigate to="/chats" replace />} />

            {/* Неизвестный адрес */}
            <Route path="*" element={<Navigate to="/chats" replace />} />
        </Routes>
    );
}

function AppRouter() {
    return (
        <BrowserRouter>
        <AuthProvider>
            <WebSocketProvider>
                <AppRoutes />
            </WebSocketProvider>
        </AuthProvider>
    </BrowserRouter>
    );
}

export default AppRouter;