package com.reley.messenger.bot.security;

import reactor.core.publisher.Mono;

public interface HydrateBotInfoApi {

    Mono<BotPrincipal> getCurrentBot();

    Mono<Long> getCurrentBotId();

    Mono<Long> getCurrentBotUserId();

    Mono<Long> getCurrentBotOwnerId();
}
