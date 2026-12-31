package com.reley.messenger.user.dto;

import com.reley.messenger.user.entity.User;

import java.time.OffsetDateTime;

public record ProfileResponse(
        Long id,
        String email,
        String name,
        String phone,
        String username,
        OffsetDateTime lastSeenAt,
        String avatar,
        String avatarContentType,
        boolean online,
        boolean ownProfile,
        boolean hiddenFromDirectory,
        OffsetDateTime createdAt,
        Integer emailNotificationMinutes
) {

    public static ProfileResponse from(
            User user,
            boolean online,
            boolean ownProfile
    ) {
        return new ProfileResponse(
                user.getId(),
                ownProfile ? user.getEmail() : null,
                user.getName(),
                ownProfile ? user.getPhone() : null,
                user.getUsername(),
                user.getLastSeenAt(),
                user.getAvatar(),
                user.getAvatarContentType(),
                online,
                ownProfile,
                ownProfile && user.isHiddenFromDirectory(),
                ownProfile ? user.getCreatedAt() : null,
                ownProfile ? user.getEmailNotificationMinutes() : null
        );
    }
}