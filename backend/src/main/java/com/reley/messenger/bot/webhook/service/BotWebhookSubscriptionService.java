package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.webhook.WebhookEventType;
import com.reley.messenger.bot.webhook.entity.BotWebhookSubscription;
import com.reley.messenger.bot.webhook.repository.BotWebhookSubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BotWebhookSubscriptionService {

    private final BotWebhookSubscriptionRepository subscriptionRepository;

    /**
     * Получить все доступные типы событий.
     */
    public List<WebhookEventType> getAvailableEvents() {
        return List.of(WebhookEventType.values());
    }

    /**
     * Получить подписки конкретного вебхука.
     * Если подписок нет — вернётся пустой список.
     */
    public Mono<List<WebhookEventType>> getSubscriptions(Long webhookId) {
        return subscriptionRepository.findAllByWebhookId(webhookId)
                .map(BotWebhookSubscription::getEventType)
                .collectList();
    }

    /**
     * Полностью заменить список подписок вебхука.
     */
    @Transactional
    public Mono<List<WebhookEventType>> replaceSubscriptions(
            Long webhookId,
            Collection<WebhookEventType> events
    ) {

        List<WebhookEventType> selectedEvents =
                events == null
                        ? List.of()
                        : List.copyOf(new LinkedHashSet<>(events));

        return subscriptionRepository
                .deleteAllByWebhookId(webhookId)
                .thenMany(
                        Flux.fromIterable(selectedEvents)
                                .concatMap(event ->
                                        subscriptionRepository.save(
                                                BotWebhookSubscription.builder()
                                                        .webhookId(webhookId)
                                                        .eventType(event)
                                                        .build()
                                        )
                                )
                )
                .then(Mono.just(selectedEvents));
    }

    /**
     * Проверить, подписан ли вебхук на конкретное событие.
     */
    public Mono<Boolean> isSubscribed(
            Long webhookId,
            WebhookEventType eventType
    ) {

        return subscriptionRepository.findAllByWebhookId(webhookId)
                .any(subscription ->
                        subscription.getEventType() == eventType
                );
    }
}