import {
    useCallback,
    useEffect,
    useState,
} from 'react';
import { useNavigate } from 'react-router-dom';

import api from '../../services/api/axios';

import './SessionsPage.css';

interface SessionResponse {
    sessionId: string;
    userId: number;
    userName: string | null;
    userEmail: string | null;
    userAgent: string | null;
    ipAddress: string | null;
    lastUsedAt: string | null;
}

type SessionsMode = 'admin' | 'user';

interface UserSessions {
    userId: number;
    userName: string | null;
    userEmail: string | null;
    sessions: SessionResponse[];
}

function formatDate(value: string | null) {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getDeviceName(userAgent: string | null) {
    if (!userAgent) {
        return 'Неизвестное устройство';
    }

    if (/Android/i.test(userAgent)) {
        return 'Android';
    }

    if (/iPhone|iPad|iPod/i.test(userAgent)) {
        return 'iOS';
    }

    if (/Windows/i.test(userAgent)) {
        return 'Windows';
    }

    if (/Macintosh|Mac OS/i.test(userAgent)) {
        return 'macOS';
    }

    if (/Linux/i.test(userAgent)) {
        return 'Linux';
    }

    return 'Неизвестное устройство';
}

function getBrowserName(userAgent: string | null) {
    if (!userAgent) {
        return '';
    }

    if (/Edg\//i.test(userAgent)) {
        return 'Edge';
    }

    if (/OPR\//i.test(userAgent)) {
        return 'Opera';
    }

    if (/Chrome\//i.test(userAgent)) {
        return 'Chrome';
    }

    if (/Firefox\//i.test(userAgent)) {
        return 'Firefox';
    }

    if (
        /Safari\//i.test(userAgent) &&
        !/Chrome\//i.test(userAgent)
    ) {
        return 'Safari';
    }

    return '';
}

function getSessionsWord(count: number) {
    const mod10 = count % 10;
    const mod100 = count % 100;

    if (
        mod10 === 1 &&
        mod100 !== 11
    ) {
        return 'сессия';
    }

    if (
        mod10 >= 2 &&
        mod10 <= 4 &&
        (mod100 < 10 || mod100 >= 20)
    ) {
        return 'сессии';
    }

    return 'сессий';
}

function groupSessionsByUser(
    sessions: SessionResponse[],
): UserSessions[] {
    const users = new Map<number, UserSessions>();

    sessions.forEach((session) => {
        let user = users.get(session.userId);

        if (!user) {
            user = {
                userId: session.userId,
                userName: session.userName,
                userEmail: session.userEmail,
                sessions: [],
            };

            users.set(session.userId, user);
        }

        user.sessions.push(session);
    });

    return Array.from(users.values());
}

export default function SessionsPage() {
    const navigate = useNavigate();

    const [sessions, setSessions] = useState<
        SessionResponse[]
    >([]);

    const [mode, setMode] =
        useState<SessionsMode>('user');

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState('');

    const [revokingSessionId, setRevokingSessionId] =
        useState<string | null>(null);

    const [revokingUserId, setRevokingUserId] =
        useState<number | null>(null);

    const loadSessions = useCallback(
        async () => {
            setLoading(true);
            setError('');

            try {
                const adminResponse =
                    await api.get<boolean>(
                        '/auth/is-super-admin',
                    );

                const isSuperAdmin =
                    adminResponse.data === true;

                if (isSuperAdmin) {
                    const response =
                        await api.get<
                            SessionResponse[]
                        >(
                            '/admin/sessions',
                        );

                    setMode('admin');
                    setSessions(response.data);
                } else {
                    const response =
                        await api.get<
                            SessionResponse[]
                        >(
                            '/sessions',
                        );

                    setMode('user');
                    setSessions(response.data);
                }
            } catch (loadError) {
                console.error(
                    'Не удалось загрузить сессии:',
                    loadError,
                );

                setError(
                    'Не удалось загрузить список сессий',
                );
            } finally {
                setLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        void loadSessions();
    }, [loadSessions]);

    const revokeSession = async (
        sessionId: string,
    ) => {
        if (
            !window.confirm(
                'Завершить эту сессию?',
            )
        ) {
            return;
        }

        try {
            setRevokingSessionId(sessionId);
            setError('');

            const url =
                mode === 'admin'
                    ? `/admin/sessions/${sessionId}`
                    : `/sessions/${sessionId}`;

            await api.delete(url);

            setSessions((current) =>
                current.filter(
                    (session) =>
                        session.sessionId !==
                        sessionId,
                ),
            );
        } catch (revokeError) {
            console.error(
                'Ошибка завершения сессии:',
                revokeError,
            );

            setError(
                'Не удалось завершить сессию',
            );
        } finally {
            setRevokingSessionId(null);
        }
    };

    const revokeAllUserSessions = async (
        userId: number,
    ) => {
        if (mode !== 'admin') {
            return;
        }

        if (
            !window.confirm(
                'Завершить все активные сессии этого пользователя?',
            )
        ) {
            return;
        }

        try {
            setRevokingUserId(userId);
            setError('');

            await api.delete(
                `/admin/sessions/user/${userId}`,
            );

            setSessions((current) =>
                current.filter(
                    (session) =>
                        session.userId !== userId,
                ),
            );
        } catch (revokeError) {
            console.error(
                'Ошибка завершения всех сессий пользователя:',
                revokeError,
            );

            setError(
                'Не удалось завершить все сессии пользователя',
            );
        } finally {
            setRevokingUserId(null);
        }
    };

    const groupedSessions =
        mode === 'admin'
            ? groupSessionsByUser(sessions)
            : [];

    return (
        <div className="sessions-page">
            <div className="sessions-page-container">
                <header className="sessions-header-page">
                    <div className="sessions-header-left">
                        <button
                            type="button"
                            className="sessions-back-button"
                            title="Назад"
                            onClick={() =>
                                navigate(-1)
                            }
                        >
                            ←
                        </button>

                        <div>
                            <h1 className="sessions-title-page">
                                {mode === 'admin'
                                    ? 'Активные сессии пользователей'
                                    : 'Мои сессии'}
                            </h1>

                            <div className="sessions-subtitle">
                                {mode === 'admin'
                                    ? 'Управление активными подключениями пользователей'
                                    : 'Управление вашими активными подключениями'}
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="sessions-refresh-button"
                        disabled={loading}
                        onClick={() =>
                            void loadSessions()
                        }
                    >
                        {loading
                            ? 'Загрузка...'
                            : 'Обновить'}
                    </button>
                </header>

                <div className="sessions-card">
                    <div className="sessions-card-header">
                        <div className="sessions-card-title">
                            Сессии
                        </div>

                        <div className="sessions-count">
                            {loading
                                ? 'Загрузка...'
                                : `${sessions.length} ${getSessionsWord(
                                      sessions.length,
                                  )}`}
                        </div>
                    </div>

                    {error && (
                        <div className="sessions-error">
                            {error}
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        sessions.length === 0 && (
                            <div className="sessions-empty">
                                Активных сессий нет
                            </div>
                        )}

                    {!loading &&
                        !error &&
                        sessions.length > 0 && (
                            <div className="sessions-list">
                                {mode === 'admin'
                                    ? groupedSessions.map(
                                          (user) => (
                                              <div
                                                  key={
                                                      user.userId
                                                  }
                                                  className="session-user-group"
                                              >
                                                  <div className="session-user-group-header">
                                                      <div className="session-user-info">
                                                          <div className="session-user-name">
                                                              {user.userName?.trim() ||
                                                                  'Без имени'}
                                                          </div>

                                                          <div className="session-user-email">
                                                              {user.userEmail ||
                                                                  ''}
                                                          </div>
                                                      </div>

                                                      <button
                                                          type="button"
                                                          className="session-revoke-all-button"
                                                          disabled={
                                                              revokingUserId ===
                                                              user.userId
                                                          }
                                                          onClick={() =>
                                                              void revokeAllUserSessions(
                                                                  user.userId,
                                                              )
                                                          }
                                                      >
                                                          {revokingUserId ===
                                                          user.userId
                                                              ? 'Завершение...'
                                                              : 'Завершить все сессии пользователя'}
                                                      </button>
                                                  </div>

                                                  {user.sessions.map(
                                                      (
                                                          session,
                                                      ) => (
                                                          <SessionRow
                                                              key={
                                                                  session.sessionId
                                                              }
                                                              session={
                                                                  session
                                                              }
                                                              revoking={
                                                                  revokingSessionId ===
                                                                  session.sessionId
                                                              }
                                                              onRevoke={
                                                                  revokeSession
                                                              }
                                                          />
                                                      ),
                                                  )}
                                              </div>
                                          ),
                                      )
                                    : sessions.map(
                                          (
                                              session,
                                          ) => (
                                              <SessionRow
                                                  key={
                                                      session.sessionId
                                                  }
                                                  session={
                                                      session
                                                  }
                                                  revoking={
                                                      revokingSessionId ===
                                                      session.sessionId
                                                  }
                                                  onRevoke={
                                                      revokeSession
                                                  }
                                              />
                                          ),
                                      )}
                            </div>
                        )}
                </div>
            </div>
        </div>
    );
}

interface SessionRowProps {
    session: SessionResponse;
    revoking: boolean;
    onRevoke: (
        sessionId: string,
    ) => Promise<void>;
}

function SessionRow({
    session,
    revoking,
    onRevoke,
}: SessionRowProps) {
    const device = getDeviceName(
        session.userAgent,
    );

    const browser = getBrowserName(
        session.userAgent,
    );

    const deviceName = browser
        ? `${browser} · ${device}`
        : device;

    return (
        <div className="session-row">
            <div className="session-row-user">
                <div className="session-row-user-name">
                    {deviceName}
                </div>
            </div>

            <div className="session-row-device">
                <div className="session-device">
                    {session.userAgent ||
                        'Неизвестный браузер'}
                </div>

                <div className="session-ip">
                    IP: {session.ipAddress || '—'}
                </div>
            </div>

            <div className="session-row-time">
                <div className="session-time-label">
                    Последняя активность
                </div>

                <div>
                    {formatDate(
                        session.lastUsedAt,
                    )}
                </div>
            </div>

            <div className="session-row-action">
                <button
                    type="button"
                    className="session-revoke-button"
                    disabled={revoking}
                    onClick={() =>
                        void onRevoke(
                            session.sessionId,
                        )
                    }
                >
                    {revoking
                        ? 'Завершение...'
                        : 'Завершить'}
                </button>
            </div>
        </div>
    );
}