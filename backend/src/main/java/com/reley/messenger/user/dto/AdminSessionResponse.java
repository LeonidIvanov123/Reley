package com.reley.messenger.user.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AdminSessionResponse(
        UUID sessionId,
        Long userId,
        String userName,
        String userEmail,
        String userAgent,
        String ipAddress,
        OffsetDateTime createdAt,
        OffsetDateTime lastUsedAt,
        OffsetDateTime absoluteExpiresAt
) {
}