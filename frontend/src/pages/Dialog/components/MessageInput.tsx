import {
    type KeyboardEvent,
} from 'react';

import type {
    MessageInputProps,
} from '../types/dialog';

export default function MessageInput({
    content,
    sending,
    error,
    textareaRef,
    onContentChange,
    onSend,
}: MessageInputProps) {
    const handleKeyDown = (
        event: KeyboardEvent<HTMLTextAreaElement>,
    ) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            onSend();
        }
    };

    return (
        <>
            {error && (
                <div className="dialog-send-error">
                    {error}
                </div>
            )}

            <div className="dialog-send-form">
                <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(event) => onContentChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Введите сообщение..."
                    rows={1}
                    disabled={sending}
                />

                <button
                    type="button"
                    onClick={onSend}
                    disabled={sending || !content.trim()}
                >
                    {sending ? '...' : 'Отправить'}
                </button>
            </div>
        </>
    );
}