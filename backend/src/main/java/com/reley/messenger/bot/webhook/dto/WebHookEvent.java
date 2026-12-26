package com.reley.messenger.bot.webhook.dto;

import com.reley.messenger.bot.webhook.WebhookEventType;
import com.reley.messenger.message.dto.MessageResponse;

public record WebHookEvent(
        WebhookEventType eventType,
        MessageResponse message
) { }