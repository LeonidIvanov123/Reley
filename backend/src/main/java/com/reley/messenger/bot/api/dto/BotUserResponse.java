package com.reley.messenger.bot.api.dto;

import com.reley.messenger.user.entity.User;

import java.time.OffsetDateTime;

public record BotUserResponse(
        Long id,
        String name,
        String username,
        String email,
        OffsetDateTime createdAt,
        OffsetDateTime lastSeenAt
) {
    public static BotUserResponse fromUser(User user) {
        return new BotUserResponse(
                user.getId(),
                user.getName(),
                user.getUsername(),
                user.getEmail(),
                user.getCreatedAt(),
                user.getLastSeenAt()
        );
    }
}
