import {
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';

import AttachmentPicker from './AttachmentPicker';

import type { MessageInputProps } from '../types/dialog';

const emojis = [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
    '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
    '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜',
    '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏',
    '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
    '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠',
    '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨',
    '😰', '😥', '😓', '🤗', '🤔', '🫡', '🤭', '🤫',
    '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦',
    '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵',
    '🤐', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑',

    '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙',
    '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '🖐️',
    '👏', '🙌', '👐', '🤝', '🙏', '💪', '❤️', '🧡',
    '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
    '🔥', '⭐', '✨', '💯', '🎉', '🎊', '💥', '💫',
];

export default function MessageInput({
    content,
    sending,
    error,
    textareaRef,

    selectedAttachments,
    filteredAttachments,

    attachmentPickerOpen,
    attachmentSearch,
    attachmentsLoading,
    uploadingAttachments,
    attachmentError,

    onContentChange,
    onSend,

    onToggleAttachmentPicker,
    onCloseAttachmentPicker,
    onAttachmentSearchChange,

    onToggleAttachment,
    onRemoveAttachment,
    onUploadFiles,
}: MessageInputProps) {
    const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

    const emojiPickerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!emojiPickerOpen) {
            return;
        }

        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (
                emojiPickerRef.current &&
                !emojiPickerRef.current.contains(target)
            ) {
                setEmojiPickerOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setEmojiPickerOpen(false);
            }
        }

        document.addEventListener(
            'mousedown',
            handleClickOutside,
        );

        document.addEventListener(
            'keydown',
            handleEscape,
        );

        return () => {
            document.removeEventListener(
                'mousedown',
                handleClickOutside,
            );

            document.removeEventListener(
                'keydown',
                handleEscape,
            );
        };
    }, [emojiPickerOpen]);

    const handleKeyDown = (
        event: KeyboardEvent<HTMLTextAreaElement>,
    ) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();

            if (
                !sending &&
                !uploadingAttachments &&
                (content.trim() ||
                    selectedAttachments.length > 0)
            ) {
                onSend();
            }
        }
    };

    const handleEmojiClick = (emoji: string) => {
        const textarea = textareaRef.current;

        if (!textarea) {
            onContentChange(content + emoji);
            return;
        }

        const start = textarea.selectionStart ?? content.length;
        const end = textarea.selectionEnd ?? content.length;

        const newContent =
            content.slice(0, start) +
            emoji +
            content.slice(end);

        onContentChange(newContent);

        setEmojiPickerOpen(false);

        requestAnimationFrame(() => {
            textarea.focus();

            const cursorPosition =
                start + emoji.length;

            textarea.setSelectionRange(
                cursorPosition,
                cursorPosition,
            );
        });
    };

    return (
        <>
            {error && (
                <div className="dialog-send-error">
                    {error}
                </div>
            )}

            <div className="dialog-composer">
                {selectedAttachments.length > 0 && (
                    <div className="dialog-selected-attachments">
                        {selectedAttachments.map((attachment) => (
                            <div
                                className="dialog-selected-attachment"
                                key={attachment.id}
                                title={attachment.fileName}
                            >
                                <span>📎</span>

                                <span className="dialog-selected-attachment-name">
                                    {attachment.fileName}
                                </span>

                                <button
                                    type="button"
                                    className="dialog-selected-attachment-remove"
                                    title="Убрать"
                                    onClick={() =>
                                        onRemoveAttachment(
                                            attachment.id,
                                        )
                                    }
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <div className="dialog-send-form">
                    <div
                        className="dialog-emoji-control"
                        ref={emojiPickerRef}
                    >
                        {emojiPickerOpen && (
                            <div className="dialog-emoji-picker">
                                <div className="dialog-emoji-grid">
                                    {emojis.map((emoji, index) => (
                                        <button
                                            type="button"
                                            className="dialog-emoji-option"
                                            key={`${emoji}-${index}`}
                                            onClick={() =>
                                                handleEmojiClick(
                                                    emoji,
                                                )
                                            }
                                        >
                                            {emoji}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <button
                            type="button"
                            className="dialog-emoji-trigger"
                            title="Эмодзи"
                            aria-label="Эмодзи"
                            onClick={() =>
                                setEmojiPickerOpen(
                                    (current) => !current,
                                )
                            }
                        >
                            😊
                        </button>
                    </div>

                    <AttachmentPicker
                        open={attachmentPickerOpen}
                        attachments={filteredAttachments}
                        selectedAttachments={selectedAttachments}
                        search={attachmentSearch}
                        loading={attachmentsLoading}
                        uploading={uploadingAttachments}
                        error={attachmentError}
                        onToggle={onToggleAttachmentPicker}
                        onClose={onCloseAttachmentPicker}
                        onSearchChange={
                            onAttachmentSearchChange
                        }
                        onSelect={onToggleAttachment}
                        onUpload={onUploadFiles}
                    />

                    <textarea
                        ref={textareaRef}
                        value={content}
                        onChange={(event) =>
                            onContentChange(
                                event.target.value,
                            )
                        }
                        onKeyDown={handleKeyDown}
                        placeholder="Введите сообщение..."
                        rows={1}
                        disabled={sending}
                    />

                    <button
                        type="button"
                        onClick={onSend}
                        disabled={
                            sending ||
                            uploadingAttachments ||
                            (!content.trim() &&
                                selectedAttachments.length === 0)
                        }
                    >
                        {sending ? '...' : 'Отправить'}
                    </button>
                </div>
            </div>
        </>
    );
}