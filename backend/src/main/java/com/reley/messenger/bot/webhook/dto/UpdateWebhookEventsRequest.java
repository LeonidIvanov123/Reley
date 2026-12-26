package com.reley.messenger.bot.webhook.dto;

import com.reley.messenger.bot.webhook.WebhookEventType;
import java.util.List;

public record UpdateWebhookEventsRequest(
        List<WebhookEventType> events
) {
}
