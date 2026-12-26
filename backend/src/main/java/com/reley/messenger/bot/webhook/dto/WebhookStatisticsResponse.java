package com.reley.messenger.bot.webhook.dto;

import com.reley.messenger.bot.webhook.WebhookDeliveryStatus;

import java.time.OffsetDateTime;
import java.util.List;

public record WebhookStatisticsResponse(
        long deliveredCount,
        long failedCount,
        List<WebhookDeliveryResponse> recentDeliveries
) {

    public record WebhookDeliveryResponse(
            OffsetDateTime date,
            WebhookDeliveryStatus status,
            String description
    ) {
    }
}
