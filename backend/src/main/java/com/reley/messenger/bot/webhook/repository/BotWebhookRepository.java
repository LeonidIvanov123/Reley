package com.reley.messenger.bot.webhook.repository;

import com.reley.messenger.bot.webhook.entity.BotWebhook;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;

public interface BotWebhookRepository
        extends ReactiveCrudRepository<BotWebhook, Long> {

    Mono<BotWebhook> findByBotId(Long botId);

    Mono<BotWebhook> findByBotIdAndEnabledTrue(Long botId);

    Mono<Boolean> existsByBotId(Long botId);
}