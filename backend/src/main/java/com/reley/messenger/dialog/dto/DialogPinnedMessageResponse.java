package com.reley.messenger.dialog.dto;

import com.reley.messenger.dialog.entity.DialogPinnedMessage;

import java.time.OffsetDateTime;

public record DialogPinnedMessageResponse(
        Long id,
        Long dialogId,
        Long messageId,
        Long pinnedBy,
        OffsetDateTime createdAt,
        MessageData messageData
) {

    public static DialogPinnedMessageResponse fromEntity(DialogPinnedMessage pinnedMsg) {

        return new DialogPinnedMessageResponse(
                pinnedMsg.getId(),
                pinnedMsg.getDialogId(),
                pinnedMsg.getMessageId(),
                pinnedMsg.getPinnedBy(),
                pinnedMsg.getCreatedAt(),
                null
        );
    }

    public static DialogPinnedMessageResponse enrichMessage(DialogPinnedMessageResponse response,
                                                            String content,
                                                            OffsetDateTime messageCreatedAt) {
        return new DialogPinnedMessageResponse(
                response.id(),
                response.dialogId(),
                response.messageId(),
                response.pinnedBy(),
                response.createdAt(),
                new MessageData(content, messageCreatedAt)
        );
    }

    private record MessageData(
            String content,
            OffsetDateTime createdAt
    ) { }
}
