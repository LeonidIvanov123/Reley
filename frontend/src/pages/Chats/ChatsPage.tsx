import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api/axios';
import type {
    HomeResponse,
    DialogListItem,
    TelegramDialog,
    SearchResponse,
} from '../../types/home';
import './ChatsPage.css';
import { useWebSocket } from '../../app/providers/useWebSocket';
import type {
    DialogUpdatedEvent,
    WebSocketEvent,
} from '../../services/websocket/events';

type Tab = 'chats' | 'telegram';

function getDialogName(dialog: DialogListItem): string {
    if (dialog.dialogName) {
        return dialog.dialogName;
    }

    return dialog.otherParty?.name || dialog.otherParty?.email || 'Пользователь';
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDate(value: string | null): string {
    if (!value) return '';

    const date = new Date(value);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
    });
}

function getBase64Avatar(dialog: DialogListItem): string | null {
    const avatar = dialog.otherParty?.avatar?.trim();

    if (!avatar) {
        return null;
    }

    if (avatar.startsWith('data:')) {
        return avatar;
    }

    const contentType =
        dialog.otherParty?.avatarContentType || 'image/jpeg';

    return `data:${contentType};base64,${avatar.replace(/\s/g, '')}`;
}

function DialogAvatar({ dialog }: { dialog: DialogListItem }) {
    const base64Avatar = getBase64Avatar(dialog);

    const [imageSrc, setImageSrc] = useState<string | null>(base64Avatar);
    const [imageLoaded, setImageLoaded] = useState(false);

    const name = getDialogName(dialog);

    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | null = null;

        if (base64Avatar) {
            setImageSrc(base64Avatar);
            return;
        }

        if (dialog.otherParty !== null) {
            setImageSrc(null);
            return;
        }

        setImageSrc(null);

        async function loadAvatar() {
            try {
                const response = await fetch(
                    `/api/dialogs/${dialog.id}/avatar`,
                    { credentials: 'include' },
                );

                if (!response.ok || response.status === 204) {
                    return;
                }

                const blob = await response.blob();

                if (cancelled || blob.size === 0) {
                    return;
                }

                objectUrl = URL.createObjectURL(blob);
                setImageSrc(objectUrl);
            } catch {
                if (!cancelled) {
                    setImageSrc(null);
                }
            }
        }

        void loadAvatar();

        return () => {
            cancelled = true;

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [dialog.id, dialog.otherParty, base64Avatar]);

    return (
        <div className={`dialog-avatar ${dialog.groupChat ? 'group' : ''}`}>
            {!imageLoaded && (
                <div className="dialog-avatar-fallback">
                    {dialog.groupChat ? '👥' : getInitials(name)}
                </div>
            )}

            {imageSrc && (
                <img
                    src={imageSrc}
                    alt=""
                    className="dialog-avatar-image"
                    style={{
                        display: imageLoaded ? 'block' : 'none',
                    }}
                    onLoad={() => setImageLoaded(true)}
                    onError={() => {
                        setImageLoaded(false);
                        setImageSrc(null);
                    }}
                />
            )}
        </div>
    );
}

function ChatsPage() {
    const navigate = useNavigate();
    const { subscribe } = useWebSocket();

    const [home, setHome] = useState<HomeResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<Tab>('chats');
    const [search, setSearch] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
    const [searching, setSearching] = useState(false);

    const [telegramDialogs, setTelegramDialogs] = useState<TelegramDialog[]>([]);
    const [telegramLoading, setTelegramLoading] = useState(false);

    const [createMenuOpen, setCreateMenuOpen] = useState(false);
    const [createGroupName, setCreateGroupName] = useState('');
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [creatingGroup, setCreatingGroup] = useState(false);

    const loadHome = useCallback(async () => {
        try {
            setError(null);

            const response = await api.get<HomeResponse>('/home');

            setHome(response.data);
        } catch {
            setError('Не удалось загрузить список диалогов.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadHome();
    }, [loadHome]);

    useEffect(() => {
        const unsubscribe = subscribe((message: unknown) => {
            if (
                typeof message !== 'object' ||
                message === null ||
                !('type' in message)
            ) {
                return;
            }

            const event = message as WebSocketEvent;

            if (event.type !== 'DIALOG_UPDATED') {
                return;
            }

            const dialogUpdate =
                event.payload as DialogUpdatedEvent;

            setHome(currentHome => {
                if (!currentHome) {
                    return currentHome;
                }

                const dialogs = currentHome.dialogs ?? [];

                const dialogExists = dialogs.some(
                    dialog => dialog.id === dialogUpdate.dialogId,
                );

                if (!dialogExists) {
                    return currentHome;
                }

                const updatedDialogs = dialogs
                    .map(dialog => {
                        if (dialog.id !== dialogUpdate.dialogId) {
                            return dialog;
                        }

                        return {
                            ...dialog,
                            dialogName: dialogUpdate.dialogName,
                            groupChat: dialogUpdate.groupChat,
                            lastMessagePreview:
                                dialogUpdate.lastMessagePreview,
                            unreadCount:
                                dialogUpdate.unreadCount,
                            lastMessageAt:
                                dialogUpdate.lastMessageAt,
                        };
                    })
                    .sort((a, b) => {
                        const aTime = a.lastMessageAt
                            ? new Date(a.lastMessageAt).getTime()
                            : 0;

                        const bTime = b.lastMessageAt
                            ? new Date(b.lastMessageAt).getTime()
                            : 0;

                        return bTime - aTime;
                    });

                return {
                    ...currentHome,
                    dialogs: updatedDialogs,
                };
            });
        });

        return unsubscribe;
    }, [subscribe]);

    useEffect(() => {
        const query = search.trim();

        if (!query) {
            setSearchResults(null);
            setSearching(false);
            return;
        }

        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            try {
                setSearching(true);

                const response = await fetch(
                    `/api/search?q=${encodeURIComponent(query)}`,
                    {
                        credentials: 'include',
                        signal: controller.signal,
                    },
                );

                if (!response.ok) {
                    throw new Error('Search failed');
                }

                const data: SearchResponse = await response.json();

                setSearchResults(data);
            } catch (e) {
                if (e instanceof Error && e.name === 'AbortError') {
                    return;
                }

                setSearchResults(null);
            } finally {
                if (!controller.signal.aborted) {
                    setSearching(false);
                }
            }
        }, 300);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [search]);

    useEffect(() => {
        if (activeTab !== 'telegram' || !home?.telegramConnected) {
            return;
        }

        let cancelled = false;

        async function loadTelegramDialogs() {
            try {
                setTelegramLoading(true);

                const response = await fetch('/api/tg/dialogs', {
                    credentials: 'include',
                });

                if (!response.ok) {
                    throw new Error('Telegram dialogs loading failed');
                }

                const data: TelegramDialog[] = await response.json();

                if (!cancelled) {
                    setTelegramDialogs(data);
                }
            } catch {
                if (!cancelled) {
                    setTelegramDialogs([]);
                }
            } finally {
                if (!cancelled) {
                    setTelegramLoading(false);
                }
            }
        }

        void loadTelegramDialogs();

        return () => {
            cancelled = true;
        };
    }, [activeTab, home?.telegramConnected]);

    const openDialog = (dialogId: number) => {
        navigate(`/dialogs/${dialogId}`);
    };

    const openUserChat = async (userId: number) => {
        try {
            const response = await api.post<number>(
                `/dialogs/open/${userId}`,
            );

            setSearch('');
            setSearchResults(null);

            navigate(`/dialogs/${response.data}`);
        } catch {
            setError('Не удалось открыть диалог.');
        }
    };

    const openSearchDialog = (dialogId: number) => {
        setSearch('');
        setSearchResults(null);
        openDialog(dialogId);
    };

    const createGroup = async () => {
        const name = createGroupName.trim();

        if (!name) return;

        try {
            setCreatingGroup(true);

            const response = await api.post<number>(
                '/dialogs/groups',
                { name },
            );

            setShowCreateGroup(false);
            setCreateGroupName('');
            setCreateMenuOpen(false);

            navigate(`/dialogs/${response.data}`);
        } catch {
            setError('Не удалось создать группу.');
        } finally {
            setCreatingGroup(false);
        }
    };

    if (loading) {
        return (
            <div className="chats-page">
                <div className="chats-container">
                    <div className="chats-card">
                        <div className="chats-loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        );
    }

    if (error && !home) {
        return (
            <div className="chats-page">
                <div className="chats-container">
                    <div className="chats-card">
                        <div className="chats-error">{error}</div>

                        <button
                            className="primary-button"
                            onClick={() => {
                                setLoading(true);
                                void loadHome();
                            }}
                        >
                            Повторить
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!home) return null;

    const dialogs = home.dialogs ?? [];

    const hasSearch = search.trim().length > 0;
    const searchUsers = searchResults?.users ?? [];
    const searchDialogs = searchResults?.dialogs ?? [];
    const searchMessages = searchResults?.messages ?? [];

    return (
        <div className="chats-page">
            <div className="chats-container">
                <div className="chats-card">
                    <header className="chats-header">
                        <div className="chats-brand">
                            <div className="chats-logo">
                                Reley Messenger

                                <span className="chats-version">
                                    {home.appVersion}
                                </span>
                            </div>
                        </div>

                        <div className="chats-header-right">
                            <div className="chats-user-info">
                                Вы вошли как:{' '}
                                <strong>{home.user.email}</strong>
                            </div>

                            {home.pendingRegistrationRequestsCount > 0 && (
                                <a
                                    href="/admin/registration-requests"
                                    className="registration-requests"
                                >
                                    Заявки:{' '}
                                    {home.pendingRegistrationRequestsCount}
                                </a>
                            )}

                            <button
                                className="profile-button"
                                onClick={() => navigate('/profile')}
                            >
                                Профиль
                            </button>
                        </div>
                    </header>

                    <div className="chats-title-row">
                        <h1>Диалоги</h1>

                        <div className="create-menu-wrapper">
                            <button
                                className="create-dialog-button"
                                onClick={() =>
                                    setCreateMenuOpen(value => !value)
                                }
                                title="Создать"
                            >
                                +
                            </button>

                            {createMenuOpen && (
                                <>
                                    <div
                                        className="create-menu-overlay"
                                        onClick={() =>
                                            setCreateMenuOpen(false)
                                        }
                                    />

                                    <div className="create-menu">
                                        <button
                                            onClick={() => {
                                                setCreateMenuOpen(false);
                                                navigate('/dialogs/new');
                                            }}
                                        >
                                            Новый диалог
                                        </button>

                                        <button
                                            onClick={() => {
                                                setCreateMenuOpen(false);
                                                setShowCreateGroup(true);
                                            }}
                                        >
                                            Создать группу
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="chats-search">
                        <span className="search-icon">⌕</span>

                        <input
                            type="text"
                            placeholder="Поиск"
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                        />

                        {search && (
                            <button
                                className="search-clear"
                                onClick={() => setSearch('')}
                            >
                                ×
                            </button>
                        )}
                    </div>

                    {error && (
                        <div className="chats-inline-error">
                            {error}

                            <button onClick={() => setError(null)}>
                                ×
                            </button>
                        </div>
                    )}

                    {showCreateGroup && (
                        <div className="create-group-panel">
                            <h3>Создать группу</h3>

                            <input
                                type="text"
                                placeholder="Название группы"
                                value={createGroupName}
                                onChange={event =>
                                    setCreateGroupName(event.target.value)
                                }
                                maxLength={100}
                                onKeyDown={event => {
                                    if (event.key === 'Enter') {
                                        void createGroup();
                                    }
                                }}
                            />

                            <div className="create-group-actions">
                                <button
                                    className="secondary-button"
                                    onClick={() => {
                                        setShowCreateGroup(false);
                                        setCreateGroupName('');
                                    }}
                                >
                                    Отмена
                                </button>

                                <button
                                    className="primary-button"
                                    disabled={
                                        !createGroupName.trim() ||
                                        creatingGroup
                                    }
                                    onClick={() => void createGroup()}
                                >
                                    {creatingGroup
                                        ? 'Создание...'
                                        : 'Создать'}
                                </button>
                            </div>
                        </div>
                    )}

                    {!hasSearch && (
                        <div className="chats-tabs">
                            <button
                                className={
                                    activeTab === 'chats'
                                        ? 'active'
                                        : ''
                                }
                                onClick={() => setActiveTab('chats')}
                            >
                                Мои чаты
                            </button>

                            {home.telegramConnected && (
                                <button
                                    className={
                                        activeTab === 'telegram'
                                            ? 'active'
                                            : ''
                                    }
                                    onClick={() =>
                                        setActiveTab('telegram')
                                    }
                                >
                                    Telegram чаты
                                </button>
                            )}
                        </div>
                    )}

                    {hasSearch ? (
                        <div className="search-results">
                            {searching && (
                                <div className="chats-loading">
                                    Поиск...
                                </div>
                            )}

                            {!searching && searchResults && (
                                <>
                                    {searchUsers.length > 0 && (
                                        <section className="search-section">
                                            <h3>Пользователи</h3>

                                            {searchUsers.map(user => (
                                                <button
                                                    className="search-result"
                                                    key={user.userId}
                                                    onClick={() =>
                                                        void openUserChat(
                                                            user.userId,
                                                        )
                                                    }
                                                >
                                                    <div className="search-avatar">
                                                        {getInitials(
                                                            user.name ||
                                                                user.email ||
                                                                '?',
                                                        )}
                                                    </div>

                                                    <div className="search-result-info">
                                                        <span>
                                                            {user.name ||
                                                                user.email}
                                                        </span>

                                                        {user.name &&
                                                            user.email && (
                                                                <small>
                                                                    {
                                                                        user.email
                                                                    }
                                                                </small>
                                                            )}
                                                    </div>

                                                    {user.isBot && (
                                                        <span className="bot-label">
                                                            Бот
                                                        </span>
                                                    )}
                                                </button>
                                            ))}
                                        </section>
                                    )}

                                    {searchDialogs.length > 0 && (
                                        <section className="search-section">
                                            <h3>Диалоги</h3>

                                            {searchDialogs.map(dialog => (
                                                <button
                                                    className="search-result"
                                                    key={dialog.dialogId}
                                                    onClick={() =>
                                                        openSearchDialog(
                                                            dialog.dialogId,
                                                        )
                                                    }
                                                >
                                                    <div className="search-avatar">
                                                        {dialog.groupChat
                                                            ? '👥'
                                                            : '💬'}
                                                    </div>

                                                    <div className="search-result-info">
                                                        <span>
                                                            {dialog.dialogName ||
                                                                'Диалог'}
                                                        </span>
                                                    </div>
                                                </button>
                                            ))}
                                        </section>
                                    )}

                                    {searchMessages.length > 0 && (
                                        <section className="search-section">
                                            <h3>Сообщения</h3>

                                            {searchMessages.map(
                                                (message, index) => (
                                                    <button
                                                        className="search-result search-message"
                                                        key={`${message.dialogId}-${index}`}
                                                        onClick={() =>
                                                            openSearchDialog(
                                                                message.dialogId,
                                                            )
                                                        }
                                                    >
                                                        <div className="search-result-info">
                                                            <span>
                                                                {message.dialogName ||
                                                                    'Диалог'}
                                                            </span>

                                                            <small>
                                                                {message.senderName ||
                                                                    message.senderEmail}
                                                            </small>

                                                            <p>
                                                                {
                                                                    message.content
                                                                }
                                                            </p>
                                                        </div>
                                                    </button>
                                                ),
                                            )}
                                        </section>
                                    )}

                                    {!searchUsers.length &&
                                        !searchDialogs.length &&
                                        !searchMessages.length && (
                                            <div className="chats-empty">
                                                Ничего не найдено
                                            </div>
                                        )}
                                </>
                            )}
                        </div>
                    ) : activeTab === 'chats' ? (
                        <div className="dialogs-list">
                            {dialogs.length === 0 ? (
                                <div className="chats-empty">
                                    У вас пока нет диалогов
                                </div>
                            ) : (
                                dialogs.map(dialog => (
                                    <button
                                        className="dialog-item"
                                        key={dialog.id}
                                        onClick={() =>
                                            openDialog(dialog.id)
                                        }
                                    >
                                        <DialogAvatar dialog={dialog} />

                                        <div className="dialog-info">
                                            <div className="dialog-top-row">
                                                <span className="dialog-name">
                                                    {getDialogName(dialog)}
                                                </span>

                                                <span className="dialog-date">
                                                    {formatDate(
                                                        dialog.lastMessageAt,
                                                    )}
                                                </span>
                                            </div>

                                            <div className="dialog-bottom-row">
                                                <span className="dialog-preview">
                                                    {dialog.lastMessagePreview ||
                                                        'Нет сообщений'}
                                                </span>

                                                {dialog.unreadCount > 0 && (
                                                    <span className="unread-count">
                                                        {dialog.unreadCount >
                                                        99
                                                            ? '99+'
                                                            : dialog.unreadCount}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    ) : (
                        <div className="dialogs-list">
                            {telegramLoading ? (
                                <div className="chats-loading">
                                    Загрузка Telegram-диалогов...
                                </div>
                            ) : telegramDialogs.length === 0 ? (
                                <div className="chats-empty">
                                    Telegram-диалогов нет
                                </div>
                            ) : (
                                telegramDialogs.map(dialog => (
                                    <a
                                        className="dialog-item telegram-dialog-item"
                                        key={String(dialog.chatId)}
                                        href={`/telegram/dialogs/${dialog.chatId}`}
                                    >
                                        <div className="dialog-avatar telegram-avatar">
                                            {dialog.type === 'PRIVATE'
                                                ? '👤'
                                                : '👥'}
                                        </div>

                                        <div className="dialog-info">
                                            <div className="dialog-top-row">
                                                <span className="dialog-name">
                                                    {dialog.title ||
                                                        'Telegram'}
                                                </span>

                                                <span className="dialog-date">
                                                    {formatDate(
                                                        dialog.lastMessageAt,
                                                    )}
                                                </span>
                                            </div>

                                            <div className="dialog-bottom-row">
                                                <span className="dialog-preview">
                                                    {dialog.lastMessage ||
                                                        'Нет сообщений'}
                                                </span>
                                            </div>
                                        </div>
                                    </a>
                                ))
                            )}
                        </div>
                    )}

                    <footer className="chats-footer">
                        <div>Reley Messenger</div>
                        <div>backend · {home.appVersion}</div>
                        <div>
                            frontend · {import.meta.env.VITE_APP_VERSION}
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    );
}

export default ChatsPage;