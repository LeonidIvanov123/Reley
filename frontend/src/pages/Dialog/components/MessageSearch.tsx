import {
    useEffect,
    useRef,
    useState,
} from 'react';

import type { MessageResponse } from '../../../types/message';

interface MessageSearchProps {
    dialogId: string;
    onSelectMessage: (messageId: number) => void;
    onClose: () => void;
}

function formatSearchTime(date: string) {
    return new Date(date).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function highlightText(
    text: string,
    query: string,
) {
    if (!query.trim()) {
        return text;
    }

    const escapedQuery = query.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&',
    );

    const parts = text.split(
        new RegExp(`(${escapedQuery})`, 'gi'),
    );

    return parts.map((part, index) =>
        part.toLowerCase() === query.trim().toLowerCase() ? (
            <mark key={index}>{part}</mark>
        ) : (
            part
        ),
    );
}

export default function MessageSearch({
    dialogId,
    onSelectMessage,
    onClose,
}: MessageSearchProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<MessageResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    useEffect(() => {
        const trimmedQuery = query.trim();

        if (trimmedQuery.length < 2) {
            setResults([]);
            setLoading(false);
            setError('');
            return;
        }

        const controller = new AbortController();

        const timeoutId = window.setTimeout(async () => {
            try {
                setLoading(true);
                setError('');

                const response = await fetch(
                    `/api/dialogs/${dialogId}/messages/search?q=${encodeURIComponent(
                        trimmedQuery,
                    )}&limit=50&offset=0`,
                    {
                        credentials: 'include',
                        signal: controller.signal,
                    },
                );

                if (!response.ok) {
                    throw new Error(
                        'Не удалось выполнить поиск',
                    );
                }

                const data: MessageResponse[] =
                    await response.json();

                setResults(data);
            } catch (error) {
                if (
                    error instanceof DOMException &&
                    error.name === 'AbortError'
                ) {
                    return;
                }

                console.error(
                    'Ошибка поиска сообщений:',
                    error,
                );

                setResults([]);
                setError('Не удалось выполнить поиск');
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 300);

        return () => {
            window.clearTimeout(timeoutId);
            controller.abort();
        };
    }, [dialogId, query]);

    return (
        <div className="dialog-message-search">
            <div className="dialog-message-search-input">
                <span>🔍</span>

                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(event) =>
                        setQuery(event.target.value)
                    }
                    placeholder="Поиск по сообщениям..."
                />

                {query && (
                    <button
                        type="button"
                        className="dialog-message-search-clear"
                        onClick={() => setQuery('')}
                        title="Очистить"
                    >
                        ×
                    </button>
                )}

                <button
                    type="button"
                    className="dialog-message-search-close"
                    onClick={onClose}
                    title="Закрыть поиск"
                >
                    ×
                </button>
            </div>

            <div className="dialog-message-search-results">
                {loading && (
                    <div className="dialog-message-search-state">
                        Поиск...
                    </div>
                )}

                {!loading &&
                    !error &&
                    query.trim().length > 0 &&
                    query.trim().length < 2 && (
                        <div className="dialog-message-search-state">
                            Введите минимум 2 символа
                        </div>
                    )}

                {!loading &&
                    !error &&
                    query.trim().length >= 2 &&
                    results.length === 0 && (
                        <div className="dialog-message-search-state">
                            Ничего не найдено
                        </div>
                    )}

                {error && (
                    <div className="dialog-message-search-error">
                        {error}
                    </div>
                )}

                {!loading &&
                    results.map((message) => (
                        <button
                            type="button"
                            className="dialog-message-search-result"
                            key={message.id}
                            onClick={() =>
                                onSelectMessage(message.id)
                            }
                        >
                            <div className="dialog-message-search-result-header">
                                <span>
                                    {message.senderName ||
                                        message.senderEmail ||
                                        'Участник'}
                                </span>

                                <time>
                                    {formatSearchTime(
                                        message.createdAt,
                                    )}
                                </time>
                            </div>

                            <div className="dialog-message-search-result-content">
                                {message.deletedAt
                                    ? 'Сообщение удалено'
                                    : highlightText(
                                          message.content,
                                          query,
                                      )}
                            </div>

                            {message.attachments?.length > 0 && (
                                <div className="dialog-message-search-result-attachments">
                                    📎{' '}
                                    {message.attachments.length === 1
                                        ? message.attachments[0]
                                              .fileName
                                        : `Вложений: ${message.attachments.length}`}
                                </div>
                            )}
                        </button>
                    ))}
            </div>
        </div>
    );
}