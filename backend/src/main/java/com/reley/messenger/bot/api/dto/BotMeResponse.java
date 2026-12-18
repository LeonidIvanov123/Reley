package com.reley.messenger.bot.api.dto;

import java.time.OffsetDateTime;

public record BotMeResponse(
        Long id,
        Long ownerId,
        Long botUserId,
        String name,
        String username,
        OffsetDateTime createdAt
) {
}