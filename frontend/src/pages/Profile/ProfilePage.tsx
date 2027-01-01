import {
    useEffect,
    useState,
} from 'react';
import {
    useNavigate,
    useParams,
} from 'react-router-dom';

import {
    useAuth,
} from '../../app/providers/AuthProvider';

import api from '../../services/api/axios';

import './ProfilePage.css';

interface ProfileResponse {
    id: number;
    name: string | null;
    email: string;
    username: string | null;
    phone: string | null;
    avatar: string | null;
    avatarContentType: string | null;
    lastSeenAt: string | null;
    createdAt: string | null;
    hiddenFromDirectory: boolean;
    emailNotificationMinutes: number | null;
    online: boolean;
    ownProfile: boolean;
}

export default function ProfilePage() {
    const navigate = useNavigate();
    const { userId } = useParams();

    const { logout } = useAuth();

    const [profile, setProfile] =
        useState<ProfileResponse | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [loggingOut, setLoggingOut] =
        useState(false);

    const [error, setError] =
        useState('');

    useEffect(() => {
        let cancelled = false;

        const loadProfile = async () => {
            try {
                setLoading(true);
                setError('');

                const response = userId
                    ? await api.get<ProfileResponse>(
                          `/users/${userId}`,
                      )
                    : await api.get<ProfileResponse>(
                          '/profile',
                      );

                if (!cancelled) {
                    setProfile(response.data);
                }
            } catch (error) {
                console.error(
                    'Ошибка загрузки профиля:',
                    error,
                );

                if (!cancelled) {
                    setError(
                        'Не удалось загрузить профиль',
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, [userId]);

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            setError('');

            await logout();

            navigate('/login', {
                replace: true,
            });
        } catch (error) {
            console.error(
                'Ошибка выхода:',
                error,
            );

            setError(
                'Не удалось выполнить выход',
            );

            setLoggingOut(false);
        }
    };

    const formatDate = (
        value: string | null,
    ) => {
        if (!value) {
            return 'Неизвестна';
        }

        return new Date(value).toLocaleDateString(
            'ru-RU',
            {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
            },
        );
    };

    const formatLastSeen = (
        value: string | null,
    ) => {
        if (!value) {
            return 'Статус неизвестен';
        }

        return `Был в сети ${new Date(
            value,
        ).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })}`;
    };

    if (loading) {
        return (
            <div className="profile-page">
                <div className="profile-container">
                    <div className="profile-loading">
                        Загрузка профиля...
                    </div>
                </div>
            </div>
        );
    }

    if (error || !profile) {
        return (
            <div className="profile-page">
                <div className="profile-container">
                    <div className="profile-error">
                        {error ||
                            'Профиль не найден'}
                    </div>

                    <button
                        type="button"
                        className="profile-back-button"
                        onClick={() =>
                            navigate(-1)
                        }
                    >
                        ← Назад
                    </button>
                </div>
            </div>
        );
    }

    const displayName =
        profile.name?.trim() ||
        'Пользователь';

    const avatarSrc =
        profile.avatar &&
        profile.avatarContentType
            ? `data:${profile.avatarContentType};base64,${profile.avatar}`
            : null;

    return (
        <div className="profile-page">
            <div className="profile-container">

                <header className="profile-header">
                    <h1>
                        {profile.ownProfile
                            ? 'Мой профиль'
                            : 'Профиль пользователя'}
                    </h1>

                    <div className="profile-header-actions">
                        <button
                            type="button"
                            className="profile-back-button"
                            onClick={() =>
                                navigate(-1)
                            }
                        >
                            ← Назад
                        </button>

                        <button
                            type="button"
                            className="profile-dialogs-link"
                            onClick={() =>
                                navigate('/')
                            }
                        >
                            К диалогам
                        </button>
                    </div>
                </header>

                <div className="profile-card">

                    {profile.ownProfile && (
                        <details className="profile-menu">
                            <summary
                                aria-label="Дополнительные действия"
                                title="Дополнительные действия"
                            >
                                ⋮
                            </summary>

                            <nav className="profile-menu-list">
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            '/bots',
                                        )
                                    }
                                >
                                    Мои боты
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            '/attachments',
                                        )
                                    }
                                >
                                    Мои файлы
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            '/profile/tg',
                                        )
                                    }
                                >
                                    Интеграция с Telegram
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            '/sessions',
                                        )
                                    }
                                >
                                    Активные сессии
                                </button>
                            </nav>
                        </details>
                    )}

                    <div className="profile-avatar">
                        {avatarSrc ? (
                            <img
                                src={avatarSrc}
                                alt={displayName}
                            />
                        ) : (
                            <span>
                                {displayName
                                    .charAt(0)
                                    .toUpperCase()}
                            </span>
                        )}
                    </div>

                    <div className="profile-name">
                        {displayName}
                    </div>

                    {profile.username && (
                        <div className="profile-username">
                            @{profile.username}
                        </div>
                    )}

                    <div className="profile-status">
                        <span
                            className={`profile-status-dot ${
                                profile.online
                                    ? 'online'
                                    : ''
                            }`}
                        />

                        {profile.online ? (
                            <span className="profile-status-online">
                                В сети
                            </span>
                        ) : (
                            <span>
                                {formatLastSeen(
                                    profile.lastSeenAt,
                                )}
                            </span>
                        )}
                    </div>

                    <div className="profile-email">
                        {profile.email}
                    </div>

                    {!profile.ownProfile && (
                        <>
                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Дата регистрации
                                </div>

                                <div className="profile-field-value">
                                    {formatDate(
                                        profile.createdAt,
                                    )}
                                </div>
                            </div>

                            <div className="profile-actions">
                                <button
                                    type="button"
                                    className="profile-button profile-button-primary"
                                    onClick={() =>
                                        navigate(
                                            `/dialogs/with/${profile.id}`,
                                        )
                                    }
                                >
                                    Написать
                                </button>
                            </div>
                        </>
                    )}

                    {profile.ownProfile && (
                        <>
                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Username
                                </div>

                                <div className="profile-field-value profile-username-value">
                                    {profile.username
                                        ? `@${profile.username}`
                                        : 'Не указан'}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Email
                                </div>

                                <div className="profile-field-value">
                                    {profile.email}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Дата регистрации
                                </div>

                                <div className="profile-field-value">
                                    {formatDate(
                                        profile.createdAt,
                                    )}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Имя
                                </div>

                                <div className="profile-field-value">
                                    {profile.name?.trim() ||
                                        'Не указано'}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Телефон
                                </div>

                                <div className="profile-field-value">
                                    {profile.phone?.trim() ||
                                        'Не указан'}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Видимость в списке пользователей
                                </div>

                                <div className="profile-field-value">
                                    {profile.hiddenFromDirectory
                                        ? 'Скрыт'
                                        : 'Виден'}
                                </div>
                            </div>

                            <div className="profile-field">
                                <div className="profile-field-label">
                                    Уведомления о новых сообщениях по email
                                </div>

                                <div className="profile-field-value">
                                    {profile.emailNotificationMinutes ===
                                    null
                                        ? 'Отключены'
                                        : `Через ${profile.emailNotificationMinutes} минут`}
                                </div>
                            </div>

                            <div className="profile-actions">
                                <button
                                    type="button"
                                    className="profile-button profile-button-primary"
                                    onClick={() =>
                                        navigate(
                                            '/profile/edit',
                                        )
                                    }
                                >
                                    Редактировать профиль
                                </button>

                                <button
                                    type="button"
                                    className="profile-button profile-button-danger"
                                    disabled={loggingOut}
                                    onClick={handleLogout}
                                >
                                    {loggingOut
                                        ? 'Выход...'
                                        : 'Выйти'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}