package com.reley.messenger.bot.service;

import com.reley.messenger.bot.dto.BotResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface BotService {

    Flux<BotResponse> getMyBots();

    Mono<BotResponse> findById(Long botId);

    Mono<BotResponse> findByUsername(String username);

    Mono<BotResponse> findByTokenHash(String tokenHash);

    Mono<Boolean> existsByUsername(String username);

    Mono<BotResponse> create(String name, String username);

    Mono<BotResponse> refreshBotToken(Long botId);

    Mono<Void> delete(Long botId);

    Flux<BotResponse> search(String username);

    Flux<BotResponse> getAvailableBots();

}