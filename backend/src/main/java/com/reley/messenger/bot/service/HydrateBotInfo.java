package com.reley.messenger.bot.service;

import com.reley.messenger.bot.security.BotPrincipal;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class HydrateBotInfo implements HydrateBotInfoApi {

    public Mono<BotPrincipal> getCurrentBot() {
        return ReactiveSecurityContextHolder
                .getContext()
                .map(securityContext ->
                        (BotPrincipal) securityContext
                                .getAuthentication()
                                .getPrincipal()
                );
    }

    public Mono<Long> getCurrentBotId() {
        return getCurrentBot()
                .map(BotPrincipal::botId);
    }

    public Mono<Long> getCurrentBotUserId() {
        return getCurrentBot()
                .map(BotPrincipal::botUserId);
    }

    public Mono<Long> getCurrentBotOwnerId() {
        return getCurrentBot()
                .map(BotPrincipal::ownerId);
    }

}
