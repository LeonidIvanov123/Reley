package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.entity.Bot;
import com.reley.messenger.bot.repository.BotRepository;
import com.reley.messenger.bot.webhook.dto.WebHookEvent;
import com.reley.messenger.bot.webhook.entity.BotWebhook;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
@Slf4j
public class WebHookEventListenerService {

    private final WebHookSender webHookSender;
    private final BotRepository botRepository;
    private final BotWebhookService botWebhookService;
    private final BotWebhookDeliveryService deliveryService;
    private final BotWebhookSubscriptionService subscriptionService;

    @Async("webhookEventExecutor")
    @EventListener
    public void handle(WebHookEvent event) {

        Long dialogId = event.message().dialogId();
        Long senderId = event.message().senderId();

        findBotsInDialog(dialogId)
                .filter(bot ->
                        !bot.getBotUserId().equals(senderId)
                )
                .flatMap(bot ->
                        botWebhookService
                                .getActiveWebhook(bot.getId())
                                .flatMap(webhook ->
                                        deliverIfSubscribed(
                                                bot,
                                                webhook,
                                                event,
                                                dialogId
                                        )
                                )
                )
                .subscribe(
                        unused -> {
                        },
                        error -> log.error(
                                "Error processing webhook event: eventType={}, dialogId={}",
                                event.eventType(),
                                dialogId,
                                error
                        )
                );
    }

    private Mono<Void> deliverIfSubscribed(
            Bot bot,
            BotWebhook webhook,
            WebHookEvent event,
            Long dialogId
    ) {

        return subscriptionService
                .isSubscribed(webhook.getId(), event.eventType())
                .filter(Boolean::booleanValue)
                .flatMap(ignored ->
                        deliver(
                                bot,
                                webhook,
                                event,
                                dialogId
                        )
                );
    }

    private Mono<Void> deliver(
            Bot bot,
            BotWebhook webhook,
            WebHookEvent event,
            Long dialogId
    ) {

        log.info(
                "Sending webhook: botId={}, eventType={}, dialogId={}, url={}",
                bot.getId(),
                event.eventType(),
                dialogId,
                webhook.getUrl()
        );

        return webHookSender
                .send(
                        webhook.getUrl(),
                        event.message()
                )
                .materialize()
                .flatMap(signal -> {

                    if (signal.isOnError()) {

                        Throwable error = signal.getThrowable();

                        log.error(
                                "Webhook request failed: botId={}, eventType={}, dialogId={}, url={}",
                                bot.getId(),
                                event.eventType(),
                                dialogId,
                                webhook.getUrl(),
                                error
                        );

                        return recordFailure(
                                bot,
                                webhook,
                                error
                        );
                    }

                    return recordSuccess(
                            bot,
                            webhook
                    );
                });
    }

    private Mono<Void> recordSuccess(
            Bot bot,
            BotWebhook webhook
    ) {

        return Mono.whenDelayError(
                        botWebhookService.markDeliverySuccess(bot.getId()),
                        deliveryService.saveSuccess(webhook.getId())
                )
                .onErrorResume(error -> {
                    log.error(
                            "Failed to save webhook success statistics: botId={}, webhookId={}",
                            bot.getId(),
                            webhook.getId(),
                            error
                    );

                    return Mono.empty();
                });
    }

    private Mono<Void> recordFailure(
            Bot bot,
            BotWebhook webhook,
            Throwable error
    ) {

        String description = error.getMessage();

        if (description == null || description.isBlank()) {
            description = error.getClass().getSimpleName();
        }

        return Mono.whenDelayError(
                        botWebhookService.markDeliveryError(
                                bot.getId(),
                                error
                        ),
                        deliveryService.saveError(
                                webhook.getId(),
                                description
                        )
                )
                .onErrorResume(saveError -> {
                    log.error(
                            "Failed to save webhook error statistics: botId={}, webhookId={}",
                            bot.getId(),
                            webhook.getId(),
                            saveError
                    );

                    return Mono.empty();
                });
    }

    private Flux<Bot> findBotsInDialog(Long dialogId) {
        return botRepository.findActiveBotsByDialogId(dialogId);
    }
}