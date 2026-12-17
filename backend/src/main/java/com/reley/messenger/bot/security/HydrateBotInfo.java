package com.reley.messenger.bot.security;


import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class HydrateBotInfo implements HydrateBotInfoApi {

    @Override
    public Mono<BotPrincipal> getCurrentBot() {
        return ReactiveSecurityContextHolder
                .getContext()
                .map(securityContext ->
                        (BotPrincipal) securityContext
                                .getAuthentication()
                                .getPrincipal()
                );
    }

    @Override
    public Mono<Long> getCurrentBotId() {
        return getCurrentBot()
                .map(BotPrincipal::botId);
    }

    @Override
    public Mono<Long> getCurrentUserId() {
        return getCurrentBot()
                .map(BotPrincipal::botUserId);
    }

    @Override
    public Mono<String> getCurrentName() {
        return getCurrentBot()
                .map(BotPrincipal::botName);
    }

    @Override
    public Mono<Long> getCurrentBotOwnerId() {
        return getCurrentBot()
                .map(BotPrincipal::ownerId);
    }

}
