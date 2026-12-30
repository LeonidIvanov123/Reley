import { useCallback, useEffect, useState } from 'react';

import type {
    MessageReactionResponse,
} from '../../../types/message';

import type {
    UseMessageReactionsResult,
} from '../types/dialog';

export function useMessageReactions(
    dialogId: string | undefined,
    updateMessageReactions: (
        messageId: number,
        reactions: MessageReactionResponse[],
    ) => void,
): UseMessageReactionsResult {
    const [availableReactions, setAvailableReactions] = useState<string[]>([]);
    const [updatingMessages, setUpdatingMessages] = useState<Set<number>>(
        new Set(),
    );

    useEffect(() => {
        let cancelled = false;

        const loadReactions = async () => {
            try {
                const response = await fetch('/api/messages/reactions', {
                    credentials: 'include',
                });

                if (!response.ok) {
                    throw new Error('Не удалось загрузить реакции');
                }

                const data: string[] = await response.json();

                if (!cancelled) {
                    setAvailableReactions(data);
                }
            } catch (error) {
                console.error('Ошибка загрузки реакций:', error);
            }
        };

        loadReactions();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleReaction = useCallback(
        async (messageId: number, reaction: string) => {
            if (!dialogId || updatingMessages.has(messageId)) {
                return;
            }

            setUpdatingMessages((previous) => {
                const next = new Set(previous);
                next.add(messageId);
                return next;
            });

            try {
                const response = await fetch(
                    `/api/dialogs/${dialogId}/messages/${messageId}/reaction`,
                    {
                        method: 'PUT',
                        credentials: 'include',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ reaction }),
                    },
                );

                if (!response.ok) {
                    throw new Error('Не удалось изменить реакцию');
                }

                const reactions: MessageReactionResponse[] =
                    await response.json();

                updateMessageReactions(messageId, reactions);
            } catch (error) {
                console.error('Ошибка изменения реакции:', error);
            } finally {
                setUpdatingMessages((previous) => {
                    const next = new Set(previous);
                    next.delete(messageId);
                    return next;
                });
            }
        },
        [dialogId, updatingMessages, updateMessageReactions],
    );

    return {
        availableReactions,
        updatingMessages,
        handleReaction,
    };
}