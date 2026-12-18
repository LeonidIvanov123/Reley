package com.reley.messenger.bot.security;

import com.reley.messenger.bot.entity.Bot;

public record BotPrincipal(Long botId, Long ownerId, Long botUserId, String botName) {

    public static BotPrincipal from(Bot bot) {
        return new BotPrincipal(
                bot.getId(),
                bot.getOwnerId(),
                bot.getBotUserId(),
                bot.getName()
        );
    }
}