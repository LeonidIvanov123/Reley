package com.reley.messenger.notification.dto;

public record EmailNotificationMessage(
        String dialogName,
        String senderName,
        String content,
        String createdAt,
        String dialogUrl
) {
}
