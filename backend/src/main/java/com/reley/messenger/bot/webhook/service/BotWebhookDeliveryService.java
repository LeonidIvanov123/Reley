package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.webhook.WebhookDeliveryStatus;
import com.reley.messenger.bot.webhook.dto.WebhookStatisticsResponse;
import com.reley.messenger.bot.webhook.entity.BotWebhookDelivery;
import com.reley.messenger.bot.webhook.repository.BotWebhookDeliveryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

@Service
@RequiredArgsConstructor
public class BotWebhookDeliveryService {

    private final BotWebhookDeliveryRepository deliveryRepository;

    /**
     * Сохранить результат доставки.
     */
    public Mono<BotWebhookDelivery> saveDelivery(
            Long webhookId,
            WebhookDeliveryStatus status,
            String description
    ) {

        return deliveryRepository.save(
                BotWebhookDelivery.builder()
                        .webhookId(webhookId)
                        .status(status)
                        .description(description)
                        .createdAt(OffsetDateTime.now())
                        .build()
        );
    }

    /**
     * Сохранить успешную доставку.
     */
    public Mono<BotWebhookDelivery> saveSuccess(Long webhookId) {
        return saveDelivery(
                webhookId,
                WebhookDeliveryStatus.SUCCESS,
                null
        );
    }

    /**
     * Сохранить ошибку доставки.
     */
    public Mono<BotWebhookDelivery> saveError(
            Long webhookId,
            String description
    ) {
        return saveDelivery(
                webhookId,
                WebhookDeliveryStatus.ERROR,
                description
        );
    }

    /**
     * Получить статистику вебхука.
     */
    public Mono<WebhookStatisticsResponse> getStatistics(Long webhookId) {

        Mono<Long> deliveredCount =
                deliveryRepository.countByWebhookIdAndStatus(
                        webhookId,
                        WebhookDeliveryStatus.SUCCESS
                );

        Mono<Long> failedCount =
                deliveryRepository.countByWebhookIdAndStatus(
                        webhookId,
                        WebhookDeliveryStatus.ERROR
                );

        Mono<java.util.List<WebhookStatisticsResponse.WebhookDeliveryResponse>>
                recentDeliveries =
                deliveryRepository
                        .findTop20ByWebhookIdOrderByCreatedAtDesc(webhookId)
                        .map(delivery ->
                                new WebhookStatisticsResponse.WebhookDeliveryResponse(
                                        delivery.getCreatedAt(),
                                        delivery.getStatus(),
                                        delivery.getDescription()
                                )
                        )
                        .collectList();

        return Mono.zip(deliveredCount, failedCount, recentDeliveries)
                .map(result ->
                        new WebhookStatisticsResponse(
                                result.getT1(),
                                result.getT2(),
                                result.getT3()
                        )
                );
    }

}