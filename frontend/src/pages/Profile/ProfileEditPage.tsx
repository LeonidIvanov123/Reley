import {
    ChangeEvent,
    FormEvent,
    useEffect,
    useState,
} from 'react';
import { useNavigate } from 'react-router-dom';

import api from '../../services/api/axios';

import './ProfileEditPage.css';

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

interface UpdateProfileRequest {
    email: string;
    name: string;
    phone: string;
    hiddenFromDirectory: boolean;
    username: string;
    lastSeenAt: string | null;
    emailNotificationMinutes: number | null;
}

export default function ProfileEditPage() {
    const navigate = useNavigate();

    const [profile, setProfile] =
        useState<ProfileResponse | null>(null);

    const [username, setUsername] =
        useState('');

    const [name, setName] =
        useState('');

    const [phone, setPhone] =
        useState('');

    const [hiddenFromDirectory, setHiddenFromDirectory] =
        useState(false);

    const [emailNotificationMinutes, setEmailNotificationMinutes] =
        useState('');

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [avatarLoading, setAvatarLoading] =
        useState(false);

    const [error, setError] =
        useState('');

    const [success, setSuccess] =
        useState('');

    useEffect(() => {
        let cancelled = false;

        const loadProfile = async () => {
            try {
                setLoading(true);
                setError('');

                const response =
                    await api.get<ProfileResponse>(
                        '/profile',
                    );

                if (cancelled) {
                    return;
                }

                const data = response.data;

                setProfile(data);
                setUsername(data.username ?? '');
                setName(data.name ?? '');
                setPhone(data.phone ?? '');
                setHiddenFromDirectory(
                    data.hiddenFromDirectory,
                );
                setEmailNotificationMinutes(
                    data.emailNotificationMinutes ===
                        null
                        ? ''
                        : String(
                              data.emailNotificationMinutes,
                          ),
                );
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
    }, []);

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError('');
            setSuccess('');

            const request: UpdateProfileRequest = {
                email: profile.email,
                name: name.trim(),
                phone: phone.trim(),
                hiddenFromDirectory,
                username: username.trim(),
                lastSeenAt: profile.lastSeenAt,
                emailNotificationMinutes:
                    emailNotificationMinutes === ''
                        ? null
                        : Number(emailNotificationMinutes),
            };

            await api.put(
                '/profile',
                request,
            );

            setSuccess(
                'Профиль успешно сохранён.',
            );

            const response =
                await api.get<ProfileResponse>(
                    '/profile',
                );

            setProfile(response.data);

            setUsername(
                response.data.username ?? '',
            );

            setName(
                response.data.name ?? '',
            );

            setPhone(
                response.data.phone ?? '',
            );

            setHiddenFromDirectory(
                response.data.hiddenFromDirectory,
            );

            setEmailNotificationMinutes(
                response.data.emailNotificationMinutes ===
                    null
                    ? ''
                    : String(
                          response.data
                              .emailNotificationMinutes,
                      ),
            );
        } catch (error) {
            console.error(
                'Ошибка сохранения профиля:',
                error,
            );

            setError(
                'Не удалось сохранить изменения.',
            );
        } finally {
            setSaving(false);
        }
    };

    const handleAvatarChange = async (
        event: ChangeEvent<HTMLInputElement>,
    ) => {
        const file =
            event.target.files?.[0];

        if (!file) {
            return;
        }

        if (
            ![
                'image/jpeg',
                'image/png',
                'image/webp',
            ].includes(file.type)
        ) {
            setError(
                'Можно загрузить только JPG, PNG или WebP.',
            );

            event.target.value = '';
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError(
                'Размер изображения не должен превышать 2 МБ.',
            );

            event.target.value = '';
            return;
        }

        try {
            setAvatarLoading(true);
            setError('');
            setSuccess('');

            const formData = new FormData();

            formData.append(
                'avatar',
                file,
            );

            await api.post(
                '/profile/avatar',
                formData,
                {
                    headers: {
                        'Content-Type':
                            'multipart/form-data',
                    },
                },
            );

            const response =
                await api.get<ProfileResponse>(
                    '/profile',
                );

            setProfile(response.data);

            setSuccess(
                'Аватар успешно обновлён.',
            );
        } catch (error) {
            console.error(
                'Ошибка загрузки аватара:',
                error,
            );

            setError(
                'Не удалось загрузить аватар.',
            );
        } finally {
            setAvatarLoading(false);
            event.target.value = '';
        }
    };

    const handleDeleteAvatar = async () => {
        if (
            !window.confirm(
                'Удалить аватар?',
            )
        ) {
            return;
        }

        try {
            setAvatarLoading(true);
            setError('');
            setSuccess('');

            await api.delete(
                '/profile/avatar',
            );

            const response =
                await api.get<ProfileResponse>(
                    '/profile',
                );

            setProfile(response.data);

            setSuccess(
                'Аватар удалён.',
            );
        } catch (error) {
            console.error(
                'Ошибка удаления аватара:',
                error,
            );

            setError(
                'Не удалось удалить аватар.',
            );
        } finally {
            setAvatarLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="profile-edit-page">
                <div className="profile-edit-container">
                    <div className="profile-edit-loading">
                        Загрузка профиля...
                    </div>
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="profile-edit-page">
                <div className="profile-edit-container">
                    <div className="profile-edit-error">
                        {error ||
                            'Не удалось загрузить профиль'}
                    </div>

                    <button
                        type="button"
                        className="profile-edit-button profile-edit-button-secondary"
                        onClick={() =>
                            navigate('/profile')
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
        <div className="profile-edit-page">
            <div className="profile-edit-container">

                <header className="profile-edit-header">
                    <h1>
                        Редактирование профиля
                    </h1>

                    <button
                        type="button"
                        className="profile-edit-back-link"
                        onClick={() =>
                            navigate('/profile')
                        }
                    >
                        ← Назад
                    </button>
                </header>

                {error && (
                    <div className="profile-edit-message profile-edit-message-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="profile-edit-message profile-edit-message-success">
                        {success}
                    </div>
                )}

                <div className="profile-edit-card">

                    <p className="profile-edit-subtitle">
                        Обновите информацию о себе.
                    </p>

                    <div className="profile-edit-avatar-section">

                        <div className="profile-edit-avatar">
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

                        <div className="profile-edit-avatar-actions">

                            <label
                                htmlFor="avatar"
                                className={`profile-edit-button profile-edit-button-secondary ${
                                    avatarLoading
                                        ? 'disabled'
                                        : ''
                                }`}
                            >
                                {avatarLoading
                                    ? 'Загрузка...'
                                    : 'Выбрать изображение'}
                            </label>

                            <input
                                type="file"
                                id="avatar"
                                className="profile-edit-avatar-file-input"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={
                                    avatarLoading
                                }
                                onChange={
                                    handleAvatarChange
                                }
                            />

                            {profile.avatar && (
                                <button
                                    type="button"
                                    className="profile-edit-button profile-edit-button-danger"
                                    disabled={
                                        avatarLoading
                                    }
                                    onClick={
                                        handleDeleteAvatar
                                    }
                                >
                                    Удалить аватар
                                </button>
                            )}

                            <div className="profile-edit-hint">
                                JPG, PNG или WebP.
                                Максимальный размер
                                — 2 МБ.
                            </div>
                        </div>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                    >

                        <div className="profile-edit-form-group">
                            <label htmlFor="email">
                                Email
                            </label>

                            <input
                                type="email"
                                id="email"
                                value={profile.email}
                                readOnly
                            />

                            <div className="profile-edit-hint">
                                Email используется
                                для входа и не может
                                быть изменён здесь.
                            </div>
                        </div>

                        <div className="profile-edit-form-group">
                            <label htmlFor="username">
                                Username
                            </label>

                            <div className="profile-edit-username-wrapper">
                                <span className="profile-edit-username-prefix">
                                    @
                                </span>

                                <input
                                    type="text"
                                    id="username"
                                    className="profile-edit-username-input"
                                    value={username}
                                    onChange={(event) =>
                                        setUsername(
                                            event.target
                                                .value,
                                        )
                                    }
                                    maxLength={32}
                                    autoComplete="username"
                                    placeholder="username"
                                />
                            </div>

                            <div className="profile-edit-hint">
                                Уникальное имя
                                пользователя. В
                                профиле будет
                                отображаться как
                                @username. Можно
                                оставить пустым.
                            </div>
                        </div>

                        <div className="profile-edit-form-group">
                            <label htmlFor="name">
                                Имя
                            </label>

                            <input
                                type="text"
                                id="name"
                                value={name}
                                onChange={(event) =>
                                    setName(
                                        event.target
                                            .value,
                                    )
                                }
                                maxLength={100}
                                placeholder="Введите ваше имя"
                            />
                        </div>

                        <div className="profile-edit-form-group">
                            <label htmlFor="phone">
                                Телефон
                            </label>

                            <input
                                type="tel"
                                id="phone"
                                value={phone}
                                onChange={(event) =>
                                    setPhone(
                                        event.target
                                            .value,
                                    )
                                }
                                maxLength={30}
                                placeholder="+7 900 000-00-00"
                            />
                        </div>

                        <div className="profile-edit-form-group">
                            <label htmlFor="emailNotificationMinutes">
                                Уведомления о новых сообщениях
                                по email
                            </label>

                            <select
                                id="emailNotificationMinutes"
                                value={
                                    emailNotificationMinutes
                                }
                                onChange={(event) =>
                                    setEmailNotificationMinutes(
                                        event.target
                                            .value,
                                    )
                                }
                            >
                                <option value="">
                                    Отключены
                                </option>

                                <option value="1">
                                    Через 1 минуту
                                </option>

                                <option value="5">
                                    Через 5 минут
                                </option>

                                <option value="10">
                                    Через 10 минут
                                </option>

                                <option value="30">
                                    Через 30 минут
                                </option>

                                <option value="60">
                                    Через 60 минут
                                </option>
                            </select>

                            <div className="profile-edit-hint">
                                Если есть
                                непрочитанные
                                сообщения,
                                уведомление будет
                                отправлено через
                                выбранное количество
                                минут.
                            </div>
                        </div>

                        <div className="profile-edit-checkbox-group">
                            <input
                                type="checkbox"
                                id="hiddenFromDirectory"
                                checked={
                                    hiddenFromDirectory
                                }
                                onChange={(event) =>
                                    setHiddenFromDirectory(
                                        event.target
                                            .checked,
                                    )
                                }
                            />

                            <label htmlFor="hiddenFromDirectory">
                                Скрыть меня из списка
                                пользователей

                                <span className="profile-edit-checkbox-description">
                                    Другие пользователи
                                    не будут видеть
                                    вас в списке при
                                    создании нового
                                    диалога. При этом
                                    создать диалог с
                                    вами по email
                                    по-прежнему можно.
                                </span>
                            </label>
                        </div>

                        <div className="profile-edit-actions">

                            <button
                                type="submit"
                                className="profile-edit-button profile-edit-button-primary"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Сохранение...'
                                    : 'Сохранить изменения'}
                            </button>

                            <button
                                type="button"
                                className="profile-edit-button profile-edit-button-secondary"
                                onClick={() =>
                                    navigate(
                                        '/profile',
                                    )
                                }
                            >
                                Отмена
                            </button>

                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}