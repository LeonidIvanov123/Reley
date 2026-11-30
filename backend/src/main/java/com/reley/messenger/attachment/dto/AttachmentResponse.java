package com.reley.messenger.attachment.dto;

import com.reley.messenger.attachment.entity.Attachment;

import java.util.UUID;

public record AttachmentResponse(
        UUID id,
        UUID fileUuid,
        String fileName,
        String extension,
        String contentType,
        long size,
        String downloadUrl,
        Long createdBy,
        boolean savedToMyFiles,
        boolean havePreview
) {

    public static AttachmentResponse fromEntity(Attachment attachment) {
        return fromEntity(attachment, false);
    }

    public static AttachmentResponse fromEntity(
            Attachment attachment,
            boolean savedToMyFiles
    ) {
        return new AttachmentResponse(
                attachment.getId(),
                attachment.getFileUuid(),
                attachment.getOriginalFileName(),
                attachment.getExtension(),
                attachment.getContentType(),
                attachment.getSize(),
                "/api/attachments/%s/download"
                        .formatted(attachment.getId()),
                attachment.getCreatedBy(),
                savedToMyFiles,
                hasPreview(attachment.getContentType())
        );
    }

    private static boolean hasPreview(String contentType) {
        return contentType != null
                && switch (contentType) {
            case "image/jpeg",
                 "image/png",
                 "image/webp" -> true;
            default -> false;
        };
    }

}