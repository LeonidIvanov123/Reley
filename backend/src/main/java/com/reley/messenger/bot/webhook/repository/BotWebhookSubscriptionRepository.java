package com.reley.messenger.bot.webhook.repository;

import com.reley.messenger.bot.webhook.entity.BotWebhookSubscription;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;

import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface BotWebhookSubscriptionRepository extends ReactiveCrudRepository<BotWebhookSubscription, Long> {

    Flux<BotWebhookSubscription> findAllByWebhookId(Long webhookId);

    Mono<Void> deleteAllByWebhookId(Long webhookId);
}