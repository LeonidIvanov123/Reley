package com.reley.messenger.bot.webhook.dto;

import com.reley.messenger.message.dto.MessageResponse;

public record WebHookMessageEvent(
        MessageResponse message
) {
}