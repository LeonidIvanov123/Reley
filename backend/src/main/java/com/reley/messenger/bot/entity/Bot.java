package com.reley.messenger.bot.entity;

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
@Table("bots")
public class Bot {

    @Id
    private Long id;

    @Column("owner_id")
    private Long ownerId;

    @Column("bot_user_id")
    private Long botUserId;

    private String name;

    private String username;

    @Column("token_hash")
    private String tokenHash;

    @Column("created_at")
    private OffsetDateTime createdAt;

    private boolean disabled;

    @Column("deleted_at")
    private OffsetDateTime deletedAt;

}
