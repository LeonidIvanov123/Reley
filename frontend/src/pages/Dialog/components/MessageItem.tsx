import MessageReactions from './MessageReactions';
import MessageAttachments from './MessageAttachments';

import type {
    MessageItemProps,
} from '../types/dialog';

function formatTime(date: string) {
    return new Date(date).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function MessageItem({
    message,
    ownMessage,
    availableReactions,
    updating,
    onReaction,
    highlightedMessageId,
}: MessageItemProps) {
    return (
        <div
            className={`dialog-message ${
                ownMessage ? 'mine' : 'theirs'
            } ${
                message.id === highlightedMessageId
                    ? 'dialog-message-highlight'
                    : ''
            }`}
            data-message-id={message.id}
        >
            {!ownMessage && (
                <div className="dialog-message-author">
                    {message.senderName ||
                        message.senderEmail ||
                        'Участник'}
                </div>
            )}

            <div className="dialog-message-content">
                {message.deletedAt
                    ? 'Сообщение удалено'
                    : message.content}
            </div>

            {!message.deletedAt && (
                <MessageAttachments
                    attachments={message.attachments}
                />
            )}

            <div className="dialog-message-time">
                {formatTime(message.createdAt)}

                {message.editedAt && (
                    <span> изменено</span>
                )}

                {ownMessage && (
                    <span>
                        {message.readByOther
                            ? ' ✓✓'
                            : ' ✓'}
                    </span>
                )}
            </div>

            {!message.deletedAt && (
                <MessageReactions
                    messageId={message.id}
                    reactions={message.reactions}
                    availableReactions={availableReactions}
                    updating={updating}
                    onReaction={onReaction}
                />
            )}
        </div>
    );
}