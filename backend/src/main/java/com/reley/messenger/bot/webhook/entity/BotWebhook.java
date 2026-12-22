package com.reley.messenger.bot.webhook.entity;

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
@Table("bot_webhooks")
public class BotWebhook {

    @Id
    private Long id;

    @Column("bot_id")
    private Long botId;

    private String url;

    private boolean enabled;

    @Column("created_at")
    private OffsetDateTime createdAt;

    @Column("updated_at")
    private OffsetDateTime updatedAt;

    @Column("last_delivery_at")
    private OffsetDateTime lastDeliveryAt;

    @Column("last_delivery_status")
    private String lastDeliveryStatus;

    @Column("last_delivery_error")
    private String lastDeliveryError;
}