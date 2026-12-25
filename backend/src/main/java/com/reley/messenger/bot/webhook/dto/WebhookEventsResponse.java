package com.reley.messenger.bot.webhook.dto;

import com.reley.messenger.bot.webhook.WebhookEventType;
import java.util.List;

public record WebhookEventsResponse(
        List<WebhookEventType> availableEvents,
        List<WebhookEventType> subscribedEvents
) {
}