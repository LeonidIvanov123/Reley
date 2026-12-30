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

function isImage(attachment: MessageResponse['attachments'][number]) {
    return (
        attachment.havePreview &&
        attachment.contentType?.startsWith('image/')
    );
}

export default function MessageAttachments({
    attachments,
}: MessageAttachmentsProps) {
    if (!attachments?.length) {
        return null;
    }

    return (
        <div className="message-attachments">
            {attachments.map((attachment) => (
                <div
                    className="message-attachment"
                    key={attachment.id}
                >
                    {isImage(attachment) ? (
                        <a
                            className="message-image-link"
                            href={attachment.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Открыть оригинал"
                        >
                            <img
                                className="message-image-preview"
                                src={`/api/attachments/${attachment.id}/preview`}
                                alt={attachment.fileName}
                                loading="lazy"
                            />
                        </a>
                    ) : (
                        <a
                            className="message-file"
                            href={attachment.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <span className="message-file-icon">
                                📎
                            </span>

                            <span className="message-file-info">
                                <span className="message-file-name">
                                    {attachment.fileName}
                                </span>

                                <span className="message-file-size">
                                    {formatFileSize(attachment.size)}
                                </span>
                            </span>

                            <span className="message-file-download">
                                ↓
                            </span>
                        </a>
                    )}
                </div>
            ))}
        </div>
    );
}