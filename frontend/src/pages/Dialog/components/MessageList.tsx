import MessageItem from './MessageItem';

import type {
    MessageListProps,
} from '../types/dialog';

export default function MessageList({
    messages,
    currentUserId,
    availableReactions,
    updatingMessages,
    loadingOlder,
    onReaction,
    onScroll,
    containerRef,
    endRef,
}: MessageListProps) {
    return (
        <div
            className="dialog-messages"
            ref={containerRef}
            onScroll={onScroll}
        >
            {loadingOlder && (
                <div className="dialog-loading-older">
                    Загрузка сообщений...
                </div>
            )}

            {messages.length === 0 ? (
                <div className="dialog-empty">
                    Пока нет сообщений. Напишите первым!
                </div>
            ) : (
                messages.map((message) => (
                    <MessageItem
                        key={message.id}
                        message={message}
                        ownMessage={message.senderId === currentUserId}
                        availableReactions={availableReactions}
                        updating={updatingMessages.has(message.id)}
                        onReaction={onReaction}
                    />
                ))
            )}

            <div ref={endRef} />
        </div>
    );
}