import { useEffect, useRef, useState } from 'react';
import type { MessageResponse } from '../../../types/message';

interface MessageAttachmentsProps {
    attachments: MessageResponse['attachments'];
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

function isImage(
    attachment: MessageResponse['attachments'][number],
): boolean {
    return (
        attachment.havePreview &&
        attachment.contentType?.startsWith('image/')
    );
}

export default function MessageAttachments({
    attachments,
}: MessageAttachmentsProps) {
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [copyingId, setCopyingId] = useState<string | null>(null);
    const [copiedIds, setCopiedIds] = useState<Set<string>>(
        new Set(),
    );

    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!openMenuId) {
            return;
        }

        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (
                menuRef.current &&
                !menuRef.current.contains(target)
            ) {
                setOpenMenuId(null);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpenMenuId(null);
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
    }, [openMenuId]);

    if (!attachments?.length) {
        return null;
    }

    async function handleCopyToMyFiles(attachmentId: string) {
        setCopyingId(attachmentId);

        try {
            const response = await fetch(
                `/api/attachments/${attachmentId}/copy`,
                {
                    method: 'POST',
                    credentials: 'include',
                },
            );

            if (!response.ok) {
                let message =
                    'Не удалось добавить файл в мои файлы';

                try {
                    const data = await response.json();

                    if (data?.message) {
                        message = data.message;
                    }
                } catch {
                    // ignore invalid error response
                }

                throw new Error(message);
            }

            setCopiedIds((current) => {
                const next = new Set(current);
                next.add(attachmentId);
                return next;
            });

            setOpenMenuId(null);
        } catch (error) {
            console.error(
                'Failed to copy attachment to my files',
                error,
            );
        } finally {
            setCopyingId(null);
        }
    }

    function toggleMenu(attachmentId: string) {
        setOpenMenuId((current) =>
            current === attachmentId ? null : attachmentId,
        );
    }

    function renderMenu(
        attachment: MessageResponse['attachments'][number],
    ) {
        if (openMenuId !== attachment.id) {
            return null;
        }

        return (
            <div
                ref={menuRef}
                className="message-file-menu"
            >
                <button
                    type="button"
                    onClick={() =>
                        handleCopyToMyFiles(attachment.id)
                    }
                    disabled={
                        copyingId === attachment.id ||
                        copiedIds.has(attachment.id)
                    }
                >
                    {copyingId === attachment.id
                        ? 'Добавление...'
                        : copiedIds.has(attachment.id)
                          ? 'Уже в моих файлах'
                          : 'Добавить в мои файлы'}
                </button>

                <a
                    href={attachment.downloadUrl}
                    download={attachment.fileName}
                >
                    Скачать
                </a>
            </div>
        );
    }

    return (
        <div className="message-attachments">
            {attachments.map((attachment) => {
                if (isImage(attachment)) {
                    return (
                        <div
                            className="message-image-attachment"
                            key={attachment.id}
                        >
                            <button
                                type="button"
                                className="message-image-preview-button"
                                onClick={() =>
                                    toggleMenu(attachment.id)
                                }
                                aria-label={`Действия с файлом ${attachment.fileName}`}
                            >
                                <img
                                    className="message-image-preview"
                                    src={`/api/attachments/${attachment.id}/preview`}
                                    alt={attachment.fileName}
                                    loading="lazy"
                                />
                            </button>

                            <div className="message-image-info-container">
                                <button
                                    type="button"
                                    className="message-image-info"
                                    onClick={() =>
                                        toggleMenu(
                                            attachment.id,
                                        )
                                    }
                                >
                                    <span className="message-file-icon">
                                        📎
                                    </span>

                                    <span className="message-file-info">
                                        <span className="message-file-name">
                                            {attachment.fileName}
                                        </span>

                                        <span className="message-file-size">
                                            {formatFileSize(
                                                attachment.size,
                                            )}
                                        </span>
                                    </span>
                                </button>

                                {renderMenu(attachment)}
                            </div>
                        </div>
                    );
                }

                return (
                    <div
                        className="message-file-container"
                        key={attachment.id}
                    >
                        <button
                            type="button"
                            className="message-file"
                            onClick={() =>
                                toggleMenu(attachment.id)
                            }
                        >
                            <span className="message-file-icon">
                                📎
                            </span>

                            <span className="message-file-info">
                                <span className="message-file-name">
                                    {attachment.fileName}
                                </span>

                                <span className="message-file-size">
                                    {formatFileSize(
                                        attachment.size,
                                    )}
                                </span>
                            </span>

                            <span className="message-file-download">
                                ↓
                            </span>
                        </button>

                        {renderMenu(attachment)}
                    </div>
                );
            })}
        </div>
    );
}