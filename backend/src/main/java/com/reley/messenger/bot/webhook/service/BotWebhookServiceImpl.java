package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.bot.entity.Bot;
import com.reley.messenger.bot.webhook.entity.BotWebhook;
import com.reley.messenger.bot.repository.BotRepository;
import com.reley.messenger.bot.webhook.repository.BotWebhookRepository;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

@Service
@RequiredArgsConstructor
public class BotWebhookServiceImpl implements BotWebhookService {

    private final BotWebhookRepository botWebhookRepository;
    private final BotRepository botRepository;
    private final HydrateUserInfoApi userServiceInfo;

    @Override
    public Mono<BotWebhook> getWebhook(Long botId) {

        return getOwnedBot(botId)
                .flatMap(bot ->
                        botWebhookRepository.findByBotId(bot.getId())
                )
                .defaultIfEmpty(
                        BotWebhook.builder()
                                .botId(botId)
                                .url("")
                                .enabled(false)
                                .build()
                );
    }

    @Override
    public Mono<BotWebhook> createOrUpdate(
            Long botId,
            String url
    ) {

        return getOwnedBot(botId)
                .flatMap(bot ->
                        botWebhookRepository
                                .findByBotId(bot.getId())
                                .defaultIfEmpty(
                                        BotWebhook.builder()
                                                .botId(bot.getId())
                                                .enabled(true)
                                                .createdAt(
                                                        OffsetDateTime.now()
                                                )
                                                .build()
                                )
                )
                .flatMap(webhook -> {

                    webhook.setUrl(url);
                    webhook.setEnabled(true);
                    webhook.setUpdatedAt(
                            OffsetDateTime.now()
                    );

                    return botWebhookRepository.save(webhook);
                });
    }

    @Override
    public Mono<Void> disable(Long botId) {

        return getOwnedBot(botId)
                .flatMap(bot ->
                        botWebhookRepository.findByBotId(bot.getId())
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Webhook not found"
                                )
                        )
                )
                .flatMap(webhook -> {

                    webhook.setEnabled(false);
                    webhook.setUpdatedAt(
                            OffsetDateTime.now()
                    );

                    return botWebhookRepository.save(webhook);
                })
                .then();
    }

    @Override
    public Mono<Void> delete(Long botId) {

        return getOwnedBot(botId)
                .flatMap(bot ->
                        botWebhookRepository.findByBotId(bot.getId())
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Webhook not found"
                                )
                        )
                )
                .flatMap(botWebhookRepository::delete);
    }

    @Override
    public Mono<Void> enable(Long botId) {

        return getOwnedBot(botId)
                .flatMap(bot ->
                        botWebhookRepository.findByBotId(bot.getId())
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Webhook not found"
                                )
                        )
                )
                .flatMap(webhook -> {

                    webhook.setEnabled(true);
                    webhook.setUpdatedAt(
                            OffsetDateTime.now()
                    );

                    return botWebhookRepository.save(webhook);
                })
                .then();
    }

    private Mono<Bot> getOwnedBot(
            Long botId
    ) {

        return userServiceInfo.getCurrentUserId()
                .flatMap(userId ->
                        botRepository.findByOwnerIdAndId(
                                userId,
                                botId
                        )
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Bot not found"
                                )
                        )
                );
    }

    public Mono<BotWebhook> getActiveWebhook(Long botId) {

        return botWebhookRepository
                .findByBotIdAndEnabledTrue(botId);
    }

    @Override
    public Mono<Void> markDeliverySuccess(Long botId) {

        return botWebhookRepository
                .findByBotId(botId)
                .flatMap(webhook -> {

                    webhook.setLastDeliveryAt(OffsetDateTime.now());
                    webhook.setLastDeliveryStatus("SUCCESS");
                    webhook.setLastDeliveryError(null);

                    return botWebhookRepository.save(webhook);
                })
                .then();
    }

    @Override
    public Mono<Void> markDeliveryError(
            Long botId,
            Throwable error
    ) {

        return botWebhookRepository
                .findByBotId(botId)
                .flatMap(webhook -> {

                    webhook.setLastDeliveryAt(OffsetDateTime.now());
                    webhook.setLastDeliveryStatus("ERROR");
                    webhook.setLastDeliveryError(error.getMessage());

                    return botWebhookRepository.save(webhook);
                })
                .then();
    }

}