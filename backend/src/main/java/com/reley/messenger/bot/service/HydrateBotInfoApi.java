package com.reley.messenger.bot.service;

import com.reley.messenger.bot.security.BotPrincipal;
import reactor.core.publisher.Mono;

public interface HydrateBotInfoApi {

    Mono<BotPrincipal> getCurrentBot();

    Mono<Long> getCurrentBotId();

    Mono<Long> getCurrentBotUserId();

    Mono<Long> getCurrentBotOwnerId();
}
