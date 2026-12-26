package com.reley.messenger.bot.webhook.repository;

import com.reley.messenger.bot.webhook.WebhookDeliveryStatus;
import com.reley.messenger.bot.webhook.entity.BotWebhookDelivery;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface BotWebhookDeliveryRepository
        extends ReactiveCrudRepository<BotWebhookDelivery, Long> {

    Mono<Long> countByWebhookIdAndStatus(
            Long webhookId,
            WebhookDeliveryStatus status
    );

    Flux<BotWebhookDelivery> findTop20ByWebhookIdAndStatusOrderByCreatedAtDesc(
            Long webhookId,
            WebhookDeliveryStatus status
    );

    Flux<BotWebhookDelivery> findTop20ByWebhookIdOrderByCreatedAtDesc(
            Long webhookId
    );

}