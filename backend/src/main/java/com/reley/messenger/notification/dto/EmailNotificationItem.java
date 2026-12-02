package com.reley.messenger.notification.dto;

import java.time.OffsetDateTime;

public record EmailNotificationItem(
        Long notificationId,
        Long userId,
        String email,
        Long dialogId,
        String dialogName,
        Long messageId,
        Long senderId,
        String senderName,
        String senderEmail,
        String content,
        OffsetDateTime createdAt
) {
}
