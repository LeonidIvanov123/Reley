package com.reley.messenger.bot.dto;

import com.reley.messenger.bot.entity.Bot;

import java.time.OffsetDateTime;

public record BotResponse(
        Long id,
        Long botUserId,
        String name,
        String username,
        String token,
        OffsetDateTime createdAt,
        boolean disabled
) {

    public static BotResponse fromBot(Bot bot) {
        return new BotResponse(bot.getId(), bot.getBotUserId(), bot.getName(), bot.getUsername(), null, bot.getCreatedAt(), bot.isDisabled());
    }

    public static BotResponse fromBotWithNewToken(Bot bot, String token) {
        return new BotResponse(bot.getId(), bot.getBotUserId(), bot.getName(), bot.getUsername(), token, bot.getCreatedAt(), bot.isDisabled());
    }
}
