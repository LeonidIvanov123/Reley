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

type NewMessagePayload = Pick<
    MessageResponse,
    | 'id'
    | 'dialogId'
    | 'senderId'
    | 'senderName'
    | 'senderEmail'
    | 'content'
    | 'createdAt'
> & {
    attachments?: MessageResponse['attachments'];
    replyTo?: MessageResponse['replyTo'] | null;
};

interface WebSocketEvent {
    type?: string;
    dialogId?: number;
    payload?: unknown;
}

interface MessageReactionCountPayload {
    reaction: string;
    count: number;
}

interface MessageReactionChangedPayload {
    messageId?: number;
    reactions?: MessageReactionCountPayload[];
}

function normalizeNewMessage(
    payload: NewMessagePayload,
): MessageResponse {
    const replyTo = payload.replyTo ?? null;

    return {
        id: payload.id,
        dialogId: payload.dialogId,
        senderId: payload.senderId,
        senderName: payload.senderName,
        senderEmail: payload.senderEmail,
        content: payload.content,
        createdAt: payload.createdAt,

        editedAt: null,
        deletedAt: null,
        readByOther: false,

        reactions: [],
        attachments: payload.attachments ?? [],

        replyToMessageId: replyTo?.id ?? null,
        replyTo,

        forwardedFromMessageId: null,
        forwardedFromMessageResponse: null,
    };
}

export function useDialogMessages(
    dialogId: string | undefined,
) {
    const { subscribe } = useWebSocket();

    const [messages, setMessages] = useState<
        MessageResponse[]
    >([]);

    const [loading, setLoading] = useState(true);
    const [loadingOlder, setLoadingOlder] =
        useState(false);
    const [loadingNewer, setLoadingNewer] =
        useState(false);

    const [hasMoreOlder, setHasMoreOlder] =
        useState(true);
    const [hasMoreNewer, setHasMoreNewer] =
        useState(false);

    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    const [highlightedMessageId, setHighlightedMessageId] =
        useState<number | null>(null);

    const messagesContainerRef =
        useRef<HTMLDivElement>(null);

    const messagesEndRef =
        useRef<HTMLDivElement>(null);

    const textareaRef =
        useRef<HTMLTextAreaElement>(null);

    const audioContextRef =
        useRef<AudioContext | null>(null);

    const playedSoundMessageIdsRef =
        useRef<Set<number>>(new Set());

    const loadingOlderRef =
        useRef(false);

    const loadingNewerRef =
        useRef(false);

    const hasMoreOlderRef =
        useRef(true);

    const hasMoreNewerRef =
        useRef(false);

    const loadRequestIdRef =
        useRef(0);

    const pendingScrollRef = useRef<{
        height: number;
        top: number;
    } | null>(null);

    const pendingMessageScrollRef =
        useRef<number | null>(null);

    const initialScrollPendingRef =
        useRef(false);

    const highlightTimeoutRef =
        useRef<number | null>(null);

    const scrollToBottom = useCallback(
        (behavior: ScrollBehavior = 'smooth') => {
            messagesEndRef.current?.scrollIntoView({
                behavior,
                block: 'end',
            });
        },
        [],
    );

    useEffect(() => {
        const unlockAudio = () => {
            if (!audioContextRef.current) {
                audioContextRef.current =
                    new AudioContext();
            }

            const context =
                audioContextRef.current;

            if (context.state === 'suspended') {
                void context.resume().catch((error) => {
                    console.warn(
                        'Не удалось активировать звук:',
                        error,
                    );
                });
            }
        };

        window.addEventListener(
            'pointerdown',
            unlockAudio,
        );

        window.addEventListener(
            'keydown',
            unlockAudio,
        );

        return () => {
            window.removeEventListener(
                'pointerdown',
                unlockAudio,
            );

            window.removeEventListener(
                'keydown',
                unlockAudio,
            );
        };
    }, []);

    const playMessageSound = useCallback(() => {
        const context =
            audioContextRef.current;

        if (
            !context ||
            context.state !== 'running'
        ) {
            return;
        }

        const oscillator =
            context.createOscillator();

        const gain =
            context.createGain();

        const now =
            context.currentTime;

        oscillator.type = 'triangle';

        oscillator.frequency.setValueAtTime(
            1200,
            now,
        );

        gain.gain.setValueAtTime(
            0.0001,
            now,
        );

        gain.gain.exponentialRampToValueAtTime(
            0.07,
            now + 0.003,
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + 0.05,
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.05);
    }, []);

    const loadMessages = useCallback(async () => {
        if (!dialogId) {
            setLoading(false);
            return;
        }

        const requestId =
            ++loadRequestIdRef.current;

        try {
            setLoading(true);
            setError('');

            setHasMoreOlder(true);
            hasMoreOlderRef.current = true;

            setHasMoreNewer(false);
            hasMoreNewerRef.current = false;

            loadingOlderRef.current = false;
            loadingNewerRef.current = false;

            pendingScrollRef.current = null;
            pendingMessageScrollRef.current = null;

            initialScrollPendingRef.current = true;

            const response = await fetch(
                `/api/dialogs/${dialogId}/messages`,
                {
                    credentials: 'include',
                },
            );

            if (!response.ok) {
                throw new Error(
                    'Не удалось загрузить сообщения',
                );
            }

            const data: MessageResponse[] =
                await response.json();

            if (
                requestId !==
                loadRequestIdRef.current
            ) {
                return;
            }

            setMessages((previous) => {
                const messagesMap =
                    new Map<
                        number,
                        MessageResponse
                    >();

                data.forEach((message) => {
                    messagesMap.set(
                        message.id,
                        message,
                    );
                });

                previous.forEach((message) => {
                    if (
                        !messagesMap.has(
                            message.id,
                        )
                    ) {
                        messagesMap.set(
                            message.id,
                            message,
                        );
                    }
                });

                return Array.from(
                    messagesMap.values(),
                ).sort(
                    (a, b) => a.id - b.id,
                );
            });

            const hasMore =
                data.length === PAGE_SIZE;

            setHasMoreOlder(hasMore);
            hasMoreOlderRef.current = hasMore;
        } catch (error) {
            if (
                requestId ===
                loadRequestIdRef.current
            ) {
                console.error(
                    'Ошибка загрузки сообщений:',
                    error,
                );

                setError(
                    'Не удалось загрузить сообщения',
                );
            }
        } finally {
            if (
                requestId ===
                loadRequestIdRef.current
            ) {
                setLoading(false);
            }
        }
    }, [dialogId]);

    useEffect(() => {
        setMessages([]);
        setError('');
        setHighlightedMessageId(null);

        setHasMoreOlder(true);
        hasMoreOlderRef.current = true;

        setHasMoreNewer(false);
        hasMoreNewerRef.current = false;

        loadingOlderRef.current = false;
        loadingNewerRef.current = false;

        pendingScrollRef.current = null;
        pendingMessageScrollRef.current = null;

        initialScrollPendingRef.current = false;

        loadMessages();

        return () => {
            loadRequestIdRef.current++;
        };
    }, [loadMessages]);

    /*
     * Первичная загрузка.
     *
     * Не используем scrollIntoView() здесь, потому что
     * при наличии большого списка браузер может оставить
     * контейнер примерно в середине. Явно устанавливаем
     * scrollTop в scrollHeight после того, как DOM уже
     * получил новые сообщения.
     */
    useLayoutEffect(() => {
        if (
            !initialScrollPendingRef.current ||
            loading ||
            messages.length === 0
        ) {
            return;
        }

        if (
            pendingMessageScrollRef.current !==
            null
        ) {
            return;
        }

        const container =
            messagesContainerRef.current;

        if (!container) {
            return;
        }

        container.scrollTop =
            container.scrollHeight;

        initialScrollPendingRef.current = false;
    }, [loading, messages]);

    /*
     * Восстановление позиции после загрузки старых
     * сообщений сверху.
     */
    useLayoutEffect(() => {
        const pending =
            pendingScrollRef.current;

        const container =
            messagesContainerRef.current;

        if (!pending || !container) {
            return;
        }

        const heightDifference =
            container.scrollHeight -
            pending.height;

        container.scrollTop =
            pending.top + heightDifference;

        pendingScrollRef.current = null;
    }, [messages]);

    /*
     * Переход к найденному сообщению.
     *
     * pendingMessageScrollRef устанавливается ДО
     * setMessages(), поэтому этот effect понимает,
     * что сейчас нужно центрировать конкретное сообщение,
     * а не прокручивать чат вниз.
     */
    useLayoutEffect(() => {
        const messageId =
            pendingMessageScrollRef.current;

        const container =
            messagesContainerRef.current;

        if (
            messageId === null ||
            !container
        ) {
            return;
        }

        const element =
            container.querySelector(
                `[data-message-id="${messageId}"]`,
            );

        if (!(element instanceof HTMLElement)) {
            return;
        }

        pendingMessageScrollRef.current = null;
        initialScrollPendingRef.current = false;

        element.scrollIntoView({
            behavior: 'auto',
            block: 'center',
        });

        setHighlightedMessageId(messageId);

        if (
            highlightTimeoutRef.current !==
            null
        ) {
            window.clearTimeout(
                highlightTimeoutRef.current,
            );
        }

        highlightTimeoutRef.current =
            window.setTimeout(() => {
                setHighlightedMessageId(null);
            }, 2500);
    }, [messages]);

    const loadOlderMessages =
        useCallback(async () => {
            if (
                !dialogId ||
                loadingOlderRef.current ||
                !hasMoreOlderRef.current ||
                messages.length === 0
            ) {
                return;
            }

            const container =
                messagesContainerRef.current;

            if (!container) {
                return;
            }

            const oldestMessageId =
                messages[0].id;

            loadingOlderRef.current = true;
            setLoadingOlder(true);

            pendingScrollRef.current = {
                height:
                    container.scrollHeight,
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
                    throw new Error(
                        'Не удалось загрузить старые сообщения',
                    );
                }

                const olderMessages: MessageResponse[] =
                    await response.json();

                if (
                    olderMessages.length === 0
                ) {
                    pendingScrollRef.current =
                        null;

                    hasMoreOlderRef.current =
                        false;

                    setHasMoreOlder(false);

                    return;
                }

                setMessages((previous) => {
                    const existingIds =
                        new Set(
                            previous.map(
                                (message) =>
                                    message.id,
                            ),
                        );

                    const uniqueMessages =
                        olderMessages.filter(
                            (message) =>
                                !existingIds.has(
                                    message.id,
                                ),
                        );

                    return [
                        ...uniqueMessages,
                        ...previous,
                    ].sort(
                        (a, b) => a.id - b.id,
                    );
                });

                if (
                    olderMessages.length <
                    PAGE_SIZE
                ) {
                    hasMoreOlderRef.current =
                        false;

                    setHasMoreOlder(false);
                }
            } catch (error) {
                pendingScrollRef.current =
                    null;

                console.error(
                    'Ошибка загрузки старых сообщений:',
                    error,
                );
            } finally {
                loadingOlderRef.current =
                    false;

                setLoadingOlder(false);
            }
        }, [dialogId, messages]);

    const loadNewerMessages =
        useCallback(async () => {
            if (
                !dialogId ||
                loadingNewerRef.current ||
                !hasMoreNewerRef.current ||
                messages.length === 0
            ) {
                return;
            }

            const newestMessageId =
                messages[messages.length - 1].id;

            loadingNewerRef.current = true;
            setLoadingNewer(true);

            try {
                const response = await fetch(
                    `/api/dialogs/${dialogId}/messages/after?afterId=${newestMessageId}`,
                    {
                        credentials: 'include',
                    },
                );

                if (!response.ok) {
                    throw new Error(
                        'Не удалось загрузить новые сообщения',
                    );
                }

                const newerMessages: MessageResponse[] =
                    await response.json();

                if (
                    newerMessages.length === 0
                ) {
                    hasMoreNewerRef.current =
                        false;

                    setHasMoreNewer(false);

                    return;
                }

                setMessages((previous) => {
                    const existingIds =
                        new Set(
                            previous.map(
                                (message) =>
                                    message.id,
                            ),
                        );

                    const uniqueMessages =
                        newerMessages.filter(
                            (message) =>
                                !existingIds.has(
                                    message.id,
                                ),
                        );

                    return [
                        ...previous,
                        ...uniqueMessages,
                    ].sort(
                        (a, b) => a.id - b.id,
                    );
                });

                if (
                    newerMessages.length <
                    PAGE_SIZE
                ) {
                    hasMoreNewerRef.current =
                        false;

                    setHasMoreNewer(false);
                }
            } catch (error) {
                console.error(
                    'Ошибка загрузки новых сообщений:',
                    error,
                );
            } finally {
                loadingNewerRef.current =
                    false;

                setLoadingNewer(false);
            }
        }, [dialogId, messages]);

    const handleMessagesScroll =
        useCallback(() => {
            const container =
                messagesContainerRef.current;

            if (!container || loading) {
                return;
            }

            if (
                container.scrollTop <=
                SCROLL_THRESHOLD
            ) {
                loadOlderMessages();
            }

            const distanceToBottom =
                container.scrollHeight -
                container.scrollTop -
                container.clientHeight;

            if (
                distanceToBottom <=
                SCROLL_THRESHOLD
            ) {
                loadNewerMessages();
            }
        }, [
            loading,
            loadOlderMessages,
            loadNewerMessages,
        ]);

    const openMessage = useCallback(
        async (messageId: number) => {
            if (!dialogId) {
                return;
            }

            try {
                setError('');

                const response =
                    await fetch(
                        `/api/dialogs/${dialogId}/messages/around/${messageId}?before=10&after=10`,
                        {
                            credentials: 'include',
                        },
                    );

                if (!response.ok) {
                    throw new Error(
                        'Не удалось загрузить сообщение',
                    );
                }

                const aroundMessages: MessageResponse[] =
                    await response.json();

                /*
                 * Очень важно установить это ДО setMessages().
                 * Тогда useLayoutEffect после обновления DOM
                 * центрирует найденное сообщение.
                 */
                pendingMessageScrollRef.current =
                    messageId;

                initialScrollPendingRef.current =
                    false;

                setMessages(aroundMessages);

                setHasMoreOlder(true);
                hasMoreOlderRef.current = true;

                setHasMoreNewer(true);
                hasMoreNewerRef.current = true;

                loadingOlderRef.current = false;
                loadingNewerRef.current = false;
            } catch (error) {
                console.error(
                    'Ошибка перехода к сообщению:',
                    error,
                );

                setError(
                    'Не удалось открыть сообщение',
                );
            }
        },
        [dialogId],
    );

    useEffect(() => {
        return () => {
            if (
                highlightTimeoutRef.current !==
                null
            ) {
                window.clearTimeout(
                    highlightTimeoutRef.current,
                );
            }
        };
    }, []);

    const updateMessageReactions =
        useCallback(
            (
                messageId: number,
                reactions: MessageReactionResponse[],
            ) => {
                setMessages((previous) =>
                    previous.map(
                        (message) =>
                            message.id ===
                            messageId
                                ? {
                                      ...message,
                                      reactions,
                                  }
                                : message,
                    ),
                );
            },
            [],
        );

    useEffect(() => {
        if (!dialogId) {
            return;
        }

        const unsubscribe =
            subscribe((rawMessage) => {
                const event =
                    rawMessage as WebSocketEvent;

                if (
                    Number(event.dialogId) !==
                        Number(dialogId) ||
                    !event.payload
                ) {
                    return;
                }

                if (
                    event.type ===
                    'NEW_MESSAGE'
                ) {
                    const payload =
                        event.payload as NewMessagePayload;

                    const newMessage =
                        normalizeNewMessage(
                            payload,
                        );

                    if (
                        !playedSoundMessageIdsRef.current.has(
                            newMessage.id,
                        )
                    ) {
                        playedSoundMessageIdsRef.current.add(
                            newMessage.id,
                        );

                        playMessageSound();

                        if (
                            playedSoundMessageIdsRef
                                .current.size > 200
                        ) {
                            const firstId =
                                playedSoundMessageIdsRef
                                    .current.values()
                                    .next()
                                    .value;

                            if (
                                firstId !==
                                undefined
                            ) {
                                playedSoundMessageIdsRef.current.delete(
                                    firstId,
                                );
                            }
                        }
                    }

                    const container =
                        messagesContainerRef.current;

                    const isNearBottom =
                        container
                            ? container.scrollHeight -
                                  container.scrollTop -
                                  container.clientHeight <
                              120
                            : true;

                    setMessages(
                        (previous) => {
                            if (
                                previous.some(
                                    (message) =>
                                        message.id ===
                                        newMessage.id,
                                )
                            ) {
                                return previous;
                            }

                            return [
                                ...previous,
                                newMessage,
                            ].sort(
                                (a, b) =>
                                    a.id - b.id,
                            );
                        },
                    );

                    if (isNearBottom) {
                        requestAnimationFrame(
                            () =>
                                scrollToBottom(),
                        );
                    }
                }

                if (
                    event.type ===
                    'MESSAGE_REACTION_CHANGED'
                ) {
                    const payload =
                        event.payload as MessageReactionChangedPayload;

                    const {
                        messageId,
                        reactions,
                    } = payload;

                    if (
                        messageId ===
                            undefined ||
                        !Array.isArray(
                            reactions,
                        )
                    ) {
                        return;
                    }

                    setMessages(
                        (previous) =>
                            previous.map(
                                (message) => {
                                    if (
                                        message.id !==
                                        messageId
                                    ) {
                                        return message;
                                    }

                                    const previousReactions =
                                        new Map(
                                            (
                                                message.reactions ??
                                                []
                                            ).map(
                                                (
                                                    item,
                                                ) => [
                                                    item.reaction,
                                                    item.reactedByMe,
                                                ],
                                            ),
                                        );

                                    const updatedReactions: MessageReactionResponse[] =
                                        reactions.map(
                                            (
                                                item,
                                            ) => ({
                                                reaction:
                                                    item.reaction,
                                                count:
                                                    item.count,
                                                reactedByMe:
                                                    previousReactions.get(
                                                        item.reaction,
                                                    ) ??
                                                    false,
                                            }),
                                        );

                                    return {
                                        ...message,
                                        reactions:
                                            updatedReactions,
                                    };
                                },
                            ),
                    );
                }
            });

        return unsubscribe;
    }, [
        dialogId,
        subscribe,
        scrollToBottom,
        playMessageSound,
    ]);

    const sendMessage =
        useCallback(
            async (
                content: string,
                attachmentIds: string[] = [],
            ): Promise<boolean> => {
                const trimmedContent =
                    content.trim();

                if (
                    !dialogId ||
                    (!trimmedContent &&
                        attachmentIds.length ===
                            0) ||
                    sending
                ) {
                    return false;
                }

                const request: SendMessageRequest =
                    {
                        content:
                            trimmedContent,
                        attachmentIds,
                        replyToMessageId:
                            null,
                    };

                try {
                    setSending(true);
                    setError('');

                    const response =
                        await fetch(
                            `/api/dialogs/${dialogId}/messages`,
                            {
                                method: 'POST',
                                credentials:
                                    'include',
                                headers: {
                                    'Content-Type':
                                        'application/json',
                                },
                                body: JSON.stringify(
                                    request,
                                ),
                            },
                        );

                    if (!response.ok) {
                        const body =
                            await response
                                .json()
                                .catch(
                                    () => null,
                                );

                        throw new Error(
                            body?.message ||
                                'Не удалось отправить сообщение',
                        );
                    }

                    const data: MessageResponse =
                        await response.json();

                    setMessages(
                        (previous) => {
                            if (
                                previous.some(
                                    (message) =>
                                        message.id ===
                                        data.id,
                                )
                            ) {
                                return previous;
                            }

                            return [
                                ...previous,
                                data,
                            ].sort(
                                (a, b) =>
                                    a.id - b.id,
                            );
                        },
                    );

                    textareaRef.current?.focus();

                    requestAnimationFrame(
                        () => scrollToBottom(),
                    );

                    return true;
                } catch (error) {
                    console.error(
                        'Ошибка отправки сообщения:',
                        error,
                    );

                    setError(
                        error instanceof Error
                            ? error.message
                            : 'Не удалось отправить сообщение',
                    );

                    return false;
                } finally {
                    setSending(false);
                }
            },
            [
                dialogId,
                sending,
                scrollToBottom,
            ],
        );

    return {
        messages,
        loading,
        loadingOlder,
        loadingNewer,
        hasMoreOlder,
        hasMoreNewer,
        sending,
        error,
        setError,
        loadMessages,
        sendMessage,
        handleMessagesScroll,
        updateMessageReactions,
        openMessage,
        highlightedMessageId,
        scrollToBottom,
        messagesContainerRef,
        messagesEndRef,
        textareaRef,
    };
}