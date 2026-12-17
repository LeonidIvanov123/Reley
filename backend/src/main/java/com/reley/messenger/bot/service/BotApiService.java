package com.reley.messenger.bot.service;

import com.reley.messenger.bot.security.BotPrincipal;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class BotApiService {

    public Mono<BotPrincipal> getCurrentBot() {
        return Mono.empty();
    }
}