import type {
    MessageReactionsProps,
} from '../types/dialog';

export default function MessageReactions({
    messageId,
    reactions,
    availableReactions,
    updating,
    onReaction,
}: MessageReactionsProps) {
    return (
        <>
            {availableReactions.length > 0 && (
                <div className="dialog-reaction-picker">
                    {availableReactions.map((reaction) => (
                        <button
                            key={reaction}
                            type="button"
                            className="dialog-reaction-option"
                            title={reaction}
                            disabled={updating}
                            onClick={() => onReaction(messageId, reaction)}
                        >
                            {reaction}
                        </button>
                    ))}
                </div>
            )}

            {reactions.length > 0 && (
                <div className="dialog-message-reactions">
                    {reactions.map((item) => (
                        <button
                            key={item.reaction}
                            type="button"
                            className={`dialog-reaction ${
                                item.reactedByMe ? 'reacted-by-me' : ''
                            }`}
                            disabled={updating}
                            onClick={() => onReaction(messageId, item.reaction)}
                            title={
                                item.reactedByMe
                                    ? 'Убрать реакцию'
                                    : 'Добавить такую же реакцию'
                            }
                        >
                            <span>{item.reaction}</span>

                            <span className="dialog-reaction-count">
                                {item.count}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </>
    );
}