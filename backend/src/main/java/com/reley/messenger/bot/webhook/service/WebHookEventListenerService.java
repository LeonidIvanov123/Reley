package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.entity.Bot;
import com.reley.messenger.bot.repository.BotRepository;
import com.reley.messenger.bot.webhook.dto.WebHookMessageEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;

@Service
@RequiredArgsConstructor
@Slf4j
public class WebHookEventListenerService {

    private final WebHookSender webHookSender;
    private final BotRepository botRepository;
    private final BotWebhookService botWebhookService;

    @Async("webhookEventExecutor")
    @EventListener
    public void handle(WebHookMessageEvent event) {

        Long dialogId = event.message().dialogId();
        Long senderId = event.message().senderId();

        findBotsInDialog(dialogId)
                .filter(bot ->
                        !bot.getBotUserId().equals(senderId)
                )
                .flatMap(bot ->
                        botWebhookService
                                .getActiveWebhook(bot.getId())
                                .flatMap(webhook -> {

                                    log.info(
                                            "Sending webhook: botId={}, dialogId={}, url={}",
                                            bot.getId(),
                                            dialogId,
                                            webhook.getUrl()
                                    );

                                    return webHookSender
                                            .send(
                                                    webhook.getUrl(),
                                                    event.message()
                                            )
                                            .then(
                                                    botWebhookService.markDeliverySuccess(
                                                            bot.getId()
                                                    )
                                            )
                                            .doOnError(error ->
                                                    log.error(
                                                            "Webhook request failed: botId={}, dialogId={}, url={}",
                                                            bot.getId(),
                                                            dialogId,
                                                            webhook.getUrl(),
                                                            error
                                                    )
                                            )
                                            .onErrorResume(error ->
                                                    botWebhookService
                                                            .markDeliveryError(
                                                                    bot.getId(),
                                                                    error
                                                            )
                                            );
                                })
                )
                .subscribe(
                        unused -> {
                        },
                        error -> log.error(
                                "Error processing webhook event: dialogId={}",
                                dialogId,
                                error
                        )
                );
    }

    private Flux<Bot> findBotsInDialog(Long dialogId) {

        return botRepository.findActiveBotsByDialogId(dialogId);
    }

}