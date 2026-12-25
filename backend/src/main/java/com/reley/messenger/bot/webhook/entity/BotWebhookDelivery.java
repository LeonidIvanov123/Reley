package com.reley.messenger.bot.webhook.entity;

import com.reley.messenger.bot.webhook.WebhookDeliveryStatus;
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
@Table("bot_webhook_deliveries")
public class BotWebhookDelivery {

    @Id
    private Long id;

    @Column("webhook_id")
    private Long webhookId;

    private WebhookDeliveryStatus status;

    private String description;

    @Column("created_at")
    private OffsetDateTime createdAt;
}