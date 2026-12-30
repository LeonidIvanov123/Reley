import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

import { useWebSocket } from '../../../app/providers/useWebSocket';

import type {
    MessageResponse,
    MessageReactionResponse,
    SendMessageRequest,
} from '../../../types/message';

const PAGE_SIZE = 15;
const SCROLL_THRESHOLD = 80;

export function useDialogMessages(dialogId: string | undefined) {
    const { subscribe } = useWebSocket();

    const [messages, setMessages] = useState<MessageResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasMoreOlder, setHasMoreOlder] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const loadingOlderRef = useRef(false);
    const hasMoreOlderRef = useRef(true);

    const pendingScrollRef = useRef<{
        height: number;
        top: number;
    } | null>(null);

    const scrollToBottom = useCallback(
        (behavior: ScrollBehavior = 'smooth') => {
            messagesEndRef.current?.scrollIntoView({ behavior });
        },
        [],
    );

    // Первоначальная загрузка сообщений
    const loadMessages = useCallback(async () => {
        if (!dialogId) {
            return;
        }

        try {
            setLoading(true);
            setError('');

            setHasMoreOlder(true);
            hasMoreOlderRef.current = true;

            loadingOlderRef.current = false;
            pendingScrollRef.current = null;

            const response = await fetch(
                `/api/dialogs/${dialogId}/messages`,
                {
                    credentials: 'include',
                },
            );

            if (!response.ok) {
                throw new Error('Не удалось загрузить сообщения');
            }

            const data: MessageResponse[] = await response.json();

            setMessages(data);

            const hasMore = data.length === PAGE_SIZE;

            setHasMoreOlder(hasMore);
            hasMoreOlderRef.current = hasMore;
        } catch (error) {
            console.error('Ошибка загрузки сообщений:', error);
            setError('Не удалось загрузить сообщения');
        } finally {
            setLoading(false);
        }
    }, [dialogId]);

    useEffect(() => {
        setMessages([]);
        loadMessages();
    }, [loadMessages]);

    // Первоначальная прокрутка вниз
    useEffect(() => {
        if (!loading) {
            scrollToBottom('instant');
        }
    }, [loading, scrollToBottom]);

    // Восстановление позиции после добавления старых сообщений
    useLayoutEffect(() => {
        const pending = pendingScrollRef.current;
        const container = messagesContainerRef.current;

        if (!pending || !container) {
            return;
        }

        const heightDifference = container.scrollHeight - pending.height;

        container.scrollTop = pending.top + heightDifference;

        pendingScrollRef.current = null;
    }, [messages]);

    // Подгрузка старых сообщений
    const loadOlderMessages = useCallback(async () => {
        if (
            !dialogId ||
            loadingOlderRef.current ||
            !hasMoreOlderRef.current ||
            messages.length === 0
        ) {
            return;
        }

        const container = messagesContainerRef.current;

        if (!container) {
            return;
        }

        const oldestMessageId = messages[0].id;

        loadingOlderRef.current = true;
        setLoadingOlder(true);

        pendingScrollRef.current = {
            height: container.scrollHeight,
            top: container.scrollTop,
        };

        try {
            const response = await fetch(
                `/api/dialogs/${dialogId}/messages?beforeId=${oldestMessageId}`,
                {
                    credentials: 'include',
                },
            );

            if (!response.ok) {
                throw new Error('Не удалось загрузить старые сообщения');
            }

            const olderMessages: MessageResponse[] = await response.json();

            if (olderMessages.length === 0) {
                pendingScrollRef.current = null;
                hasMoreOlderRef.current = false;
                setHasMoreOlder(false);
                return;
            }

            setMessages((previous) => {
                const existingIds = new Set(
                    previous.map((message) => message.id),
                );

                const uniqueMessages = olderMessages.filter(
                    (message) => !existingIds.has(message.id),
                );

                return [...uniqueMessages, ...previous];
            });

            if (olderMessages.length < PAGE_SIZE) {
                hasMoreOlderRef.current = false;
                setHasMoreOlder(false);
            }
        } catch (error) {
            pendingScrollRef.current = null;
            console.error('Ошибка загрузки старых сообщений:', error);
        } finally {
            loadingOlderRef.current = false;
            setLoadingOlder(false);
        }
    }, [dialogId, messages]);

    // Обработка прокрутки списка
    const handleMessagesScroll = useCallback(() => {
        const container = messagesContainerRef.current;

        if (!container || loading) {
            return;
        }

        if (container.scrollTop <= SCROLL_THRESHOLD) {
            loadOlderMessages();
        }
    }, [loading, loadOlderMessages]);

    // Обновление реакций конкретного сообщения
    const updateMessageReactions = useCallback(
        (messageId: number, reactions: MessageReactionResponse[]) => {
            setMessages((previous) =>
                previous.map((message) =>
                    message.id === messageId
                        ? { ...message, reactions }
                        : message,
                ),
            );
        },
        [],
    );

    // WebSocket
    useEffect(() => {
        if (!dialogId) {
            return;
        }

        const unsubscribe = subscribe((rawMessage) => {
            const event = rawMessage as {
                type?: string;
                dialogId?: number;
                payload?: MessageResponse & {
                    messageId?: number;
                    reactions?: MessageReactionResponse[];
                };
            };

            if (event.dialogId !== Number(dialogId) || !event.payload) {
                return;
            }

            if (event.type === 'NEW_MESSAGE') {
                const newMessage = event.payload as MessageResponse;
                const container = messagesContainerRef.current;

                const isNearBottom = container
                    ? container.scrollHeight -
                        container.scrollTop -
                        container.clientHeight < 120
                    : true;

                setMessages((previous) => {
                    if (
                        previous.some(
                            (message) => message.id === newMessage.id,
                        )
                    ) {
                        return previous;
                    }

                    return [...previous, newMessage];
                });

                if (isNearBottom) {
                    requestAnimationFrame(() => scrollToBottom());
                }
            }

            if (event.type === 'MESSAGE_REACTION_CHANGED') {
                const { messageId, reactions } = event.payload;

                if (messageId === undefined || !reactions) {
                    return;
                }

                updateMessageReactions(messageId, reactions);
            }
        });

        return unsubscribe;
    }, [dialogId, subscribe, scrollToBottom, updateMessageReactions]);

    // Отправка сообщения
    const sendMessage = useCallback(
    async (content: string): Promise<boolean> => {
        const trimmedContent = content.trim();

        if (!dialogId || !trimmedContent || sending) {
            return false;
        }

        const request: SendMessageRequest = {
            content: trimmedContent,
            attachmentIds: [],
            replyToMessageId: null,
        };

        try {
            setSending(true);
            setError('');

            const response = await fetch(
                `/api/dialogs/${dialogId}/messages`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(request),
                },
            );

            if (!response.ok) {
                throw new Error('Не удалось отправить сообщение');
            }

            const data: MessageResponse = await response.json();

            setMessages((previous) => {
                if (previous.some((message) => message.id === data.id)) {
                    return previous;
                }

                return [...previous, data];
            });

            textareaRef.current?.focus();

            requestAnimationFrame(() => scrollToBottom());

            return true;
        } catch (error) {
            console.error('Ошибка отправки сообщения:', error);
            setError('Не удалось отправить сообщение');
            return false;
        } finally {
            setSending(false);
        }
    },
    [dialogId, sending, scrollToBottom],
    );

    return {
        messages,
        loading,
        loadingOlder,
        hasMoreOlder,
        sending,
        error,
        setError,
        loadMessages,
        sendMessage,
        handleMessagesScroll,
        updateMessageReactions,
        scrollToBottom,
        messagesContainerRef,
        messagesEndRef,
        textareaRef,
    };
}