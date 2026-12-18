package com.reley.messenger.bot.dto;

public record CreateBotRequest(
        String name,
        String username
) {
}