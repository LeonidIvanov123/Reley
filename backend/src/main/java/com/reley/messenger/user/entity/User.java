package com.reley.messenger.user.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("users")
public class User {

    @Id
    private Long id;

    private String email;

    private String name;

    private String phone;

    @Column("username")
    private String username;

    @Column("last_seen_at")
    private OffsetDateTime lastSeenAt;

    @Column("avatar")
    private String avatar;

    @Column("avatar_content_type")
    private String avatarContentType;

    @Column("hidden_from_directory")
    private boolean hiddenFromDirectory = false;

    @Column("created_at")
    private OffsetDateTime createdAt;

    @Column("updated_at")
    private OffsetDateTime updatedAt;

    @Column("email_notification_minutes")
    private Integer emailNotificationMinutes;

}