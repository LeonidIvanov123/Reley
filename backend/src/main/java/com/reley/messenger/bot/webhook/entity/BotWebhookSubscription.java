package com.reley.messenger.bot.webhook.entity;

import com.reley.messenger.bot.webhook.WebhookEventType;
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
@Table("bot_webhook_subscriptions")
public class BotWebhookSubscription {

    @Id
    private Long id;

    @Column("webhook_id")
    private Long webhookId;

    @Column("event_type")
    private WebhookEventType eventType;

    @Column("created_at")
    private OffsetDateTime createdAt;
}
