package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.webhook.entity.BotWebhook;
import reactor.core.publisher.Mono;

public interface BotWebhookService {

    Mono<BotWebhook> getWebhook(Long botId);

    Mono<BotWebhook> createOrUpdate(Long botId, String url);

    Mono<Void> disable(Long botId);

    Mono<Void> enable(Long botId);

    Mono<Void> delete(Long botId);

    Mono<BotWebhook> getActiveWebhook(Long botId);

    Mono<Void> markDeliverySuccess(Long botId);

    Mono<Void> markDeliveryError(Long botId, Throwable error);

}