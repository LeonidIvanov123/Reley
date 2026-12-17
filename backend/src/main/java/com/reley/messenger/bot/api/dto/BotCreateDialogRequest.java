package com.reley.messenger.bot.api.dto;

import java.util.List;

public record BotCreateDialogRequest(
        String name,
        boolean groupChat,
        List<Long> participantIds
) {
}
