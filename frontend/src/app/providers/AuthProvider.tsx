import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';

import axios from 'axios';
import api from '../../services/api/axios';

export interface Profile {
    id: number;
    email: string;
    name: string;
    phone: string | null;
    username: string | null;
    lastSeenAt: string | null;
    avatar: string | null;
    avatarContentType: string | null;
    online: boolean;
    ownProfile: boolean;
    hiddenFromDirectory: boolean;
    createdAt: string | null;
    emailNotificationMinutes: number | null;
}

interface AuthContextType {
    profile: Profile | null;
    loading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext =
    createContext<AuthContextType | null>(null);

export function AuthProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [profile, setProfile] =
        useState<Profile | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const refreshProfile = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response =
                await api.get<Profile>(
                    '/profile',
                );

            setProfile(response.data);
        } catch (err) {
            setProfile(null);

            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                // Пользователь не авторизован.
            } else {
                setError(
                    'Не удалось подключиться к серверу.',
                );

                throw err;
            }
        } finally {
            setLoading(false);
        }
    }, []);

    const login = useCallback(
        async (
            email: string,
            password: string,
        ) => {
            setError(null);

            await api.post(
                '/auth/login',
                {
                    email,
                    password,
                },
            );

            // Backend установил HttpOnly cookies.
            // Получаем профиль уже с новой авторизацией.
            const response =
                await api.get<Profile>(
                    '/profile',
                );

            setProfile(response.data);
        },
        [],
    );

    const logout = useCallback(
        async () => {
            setError(null);

            try {
                await api.post(
                    '/auth/logout',
                );
            } finally {
                // Независимо от результата запроса
                // локальное состояние авторизации
                // должно быть очищено.
                setProfile(null);
            }
        },
        [],
    );

    useEffect(() => {
        void refreshProfile().catch(() => {
            // Ошибка подключения отображается через error.
        });
    }, [refreshProfile]);

    return (
        <AuthContext.Provider
            value={{
                profile,
                loading,
                error,
                login,
                logout,
                refreshProfile,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context =
        useContext(AuthContext);

    if (!context) {
        throw new Error(
            'useAuth должен использоваться внутри AuthProvider',
        );
    }

    return context;
}