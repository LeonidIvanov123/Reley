import {
    useEffect,
    useRef,
    type ChangeEvent,
} from 'react';

import type { DialogAttachment } from '../types/dialog';

interface AttachmentPickerProps {
    open: boolean;
    attachments: DialogAttachment[];
    selectedAttachments: DialogAttachment[];

    search: string;
    loading: boolean;
    uploading: boolean;
    error: string;

    onToggle: () => void;
    onClose: () => void;
    onSearchChange: (value: string) => void;
    onSelect: (attachment: DialogAttachment) => void;
    onUpload: (files: FileList | null) => Promise<void>;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} Б`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} КБ`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export default function AttachmentPicker({
    open,
    attachments,
    selectedAttachments,
    search,
    loading,
    uploading,
    error,
    onToggle,
    onClose,
    onSearchChange,
    onSelect,
    onUpload,
}: AttachmentPickerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Закрытие по клику вне picker
    useEffect(() => {
        if (!open) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target;

            if (
                target instanceof Node &&
                !containerRef.current?.contains(target)
            ) {
                onClose();
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    const handleFileChange = async (
        event: ChangeEvent<HTMLInputElement>,
    ) => {
        const input = event.currentTarget;
        const files = input.files;

        await onUpload(files);

        input.value = '';
    };

    const isSelected = (attachmentId: string) =>
        selectedAttachments.some((item) => item.id === attachmentId);

    return (
        <div
            className="dialog-attachment-control"
            ref={containerRef}
        >
            <button
                type="button"
                className="dialog-attachment-trigger"
                onClick={onToggle}
                title="Прикрепить файл"
                aria-label="Прикрепить файл"
                aria-expanded={open}
            >
                📎
            </button>

            {open && (
                <div className="dialog-attachment-picker">
                    <div className="dialog-attachment-picker-header">
                        <span>Прикрепить файл</span>

                        <button
                            type="button"
                            className="dialog-attachment-picker-close"
                            onClick={onClose}
                            aria-label="Закрыть"
                        >
                            ×
                        </button>
                    </div>

                    <div className="dialog-attachment-picker-search">
                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            placeholder="Поиск файлов..."
                        />
                    </div>

                    <div className="dialog-attachment-list">
                        {loading ? (
                            <div className="dialog-attachment-message">
                                Загрузка файлов...
                            </div>
                        ) : (
                            <>
                                {error && (
                                    <div className="dialog-attachment-error">
                                        {error}
                                    </div>
                                )}

                                {!error && attachments.length === 0 && (
                                    <div className="dialog-attachment-message">
                                        {search.trim()
                                            ? 'Файлы не найдены'
                                            : 'У вас пока нет файлов'}
                                    </div>
                                )}

                                {attachments.map((attachment) => {
                                    const selected = isSelected(
                                        attachment.id,
                                    );

                                    return (
                                        <button
                                            type="button"
                                            key={attachment.id}
                                            className={`dialog-attachment-option ${
                                                selected ? 'selected' : ''
                                            }`}
                                            aria-pressed={selected}
                                            onClick={() =>
                                                onSelect(attachment)
                                            }
                                        >
                                            <span className="dialog-attachment-icon">
                                                📎
                                            </span>

                                            <span className="dialog-attachment-info">
                                                <span className="dialog-attachment-name">
                                                    {attachment.fileName}
                                                </span>

                                                <span className="dialog-attachment-size">
                                                    {formatFileSize(
                                                        attachment.size,
                                                    )}
                                                </span>
                                            </span>

                                            <span className="dialog-attachment-check">
                                                {selected ? '✓' : ''}
                                            </span>
                                        </button>
                                    );
                                })}
                            </>
                        )}
                    </div>

                    <div className="dialog-attachment-picker-footer">
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            hidden
                            onChange={handleFileChange}
                        />

                        <button
                            type="button"
                            className="dialog-attachment-upload"
                            disabled={uploading}
                            onClick={() =>
                                fileInputRef.current?.click()
                            }
                        >
                            {uploading
                                ? 'Загрузка файлов...'
                                : '＋ Загрузить с устройства'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}