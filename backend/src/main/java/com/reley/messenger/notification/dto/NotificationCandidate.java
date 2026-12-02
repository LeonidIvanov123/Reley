package com.reley.messenger.notification.dto;

public record NotificationCandidate(
        Long userId,
        Long dialogId,
        Long messageId
) {
}