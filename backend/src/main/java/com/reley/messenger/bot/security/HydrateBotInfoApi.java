package com.reley.messenger.bot.security;

import com.reley.messenger.configuration.HydrateAuthorityInfoApi;
import reactor.core.publisher.Mono;

public interface HydrateBotInfoApi extends HydrateAuthorityInfoApi {

    Mono<BotPrincipal> getCurrentBot();

    Mono<Long> getCurrentBotId();

    Mono<Long> getCurrentBotOwnerId();
}
