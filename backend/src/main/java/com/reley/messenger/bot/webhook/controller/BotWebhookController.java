package com.reley.messenger.bot.webhook.controller;

import com.reley.messenger.bot.webhook.WebhookEventType;
import com.reley.messenger.bot.webhook.dto.UpdateWebhookEventsRequest;
import com.reley.messenger.bot.webhook.dto.WebhookEventsResponse;
import com.reley.messenger.bot.webhook.dto.WebhookStatisticsResponse;
import com.reley.messenger.bot.webhook.entity.BotWebhook;
import com.reley.messenger.bot.webhook.service.BotWebhookDeliveryService;
import com.reley.messenger.bot.webhook.service.BotWebhookService;
import com.reley.messenger.bot.webhook.service.BotWebhookSubscriptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/my-bots/{botId}/webhook")
public class BotWebhookController {

    private final BotWebhookService botWebhookService;
    private final BotWebhookSubscriptionService subscriptionService;
    private final BotWebhookDeliveryService deliveryService;

    @GetMapping
    public Mono<BotWebhook> getWebhook(
            @PathVariable Long botId
    ) {
        return botWebhookService.getWebhook(botId);
    }

    @PutMapping
    public Mono<BotWebhook> createOrUpdate(
            @PathVariable Long botId,
            @RequestBody WebhookRequest request
    ) {
        return botWebhookService.createOrUpdate(
                botId,
                request.url()
        );
    }

    @PatchMapping("/disable")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> disable(
            @PathVariable Long botId
    ) {
        return botWebhookService.disable(botId);
    }

    @PatchMapping("/enable")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> enable(
            @PathVariable Long botId
    ) {
        return botWebhookService.enable(botId);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(
            @PathVariable Long botId
    ) {
        return botWebhookService.delete(botId);
    }

    @GetMapping("/events")
    public Mono<WebhookEventsResponse> getEvents(
            @PathVariable Long botId
    ) {
        return botWebhookService.getWebhook(botId)
                .flatMap(webhook -> {

                    if (webhook.getId() == null) {
                        return Mono.just(
                                new WebhookEventsResponse(
                                        subscriptionService.getAvailableEvents(),
                                        List.of()
                                )
                        );
                    }

                    return subscriptionService
                            .getSubscriptions(webhook.getId())
                            .map(subscribed ->
                                    new WebhookEventsResponse(
                                            subscriptionService.getAvailableEvents(),
                                            subscribed
                                    )
                            );
                });
    }

    @PutMapping("/events")
    public Mono<List<WebhookEventType>> updateEvents(
            @PathVariable Long botId,
            @RequestBody UpdateWebhookEventsRequest request
    ) {
        return botWebhookService.getWebhook(botId)
                .flatMap(webhook -> {

                    if (webhook.getId() == null) {
                        return Mono.error(
                                new ResponseStatusException(HttpStatus.BAD_REQUEST, "Сначала необходимо настроить webhook")
                        );
                    }

                    return subscriptionService.replaceSubscriptions(
                            webhook.getId(),
                            request.events()
                    );
                });
    }

    @GetMapping("/statistics")
    public Mono<WebhookStatisticsResponse> getStatistics(
            @PathVariable Long botId
    ) {
        return botWebhookService.getWebhook(botId)
                .flatMap(webhook -> {

                    if (webhook.getId() == null) {
                        return Mono.just(
                                new WebhookStatisticsResponse(
                                        0,
                                        0,
                                        List.of()
                                )
                        );
                    }

                    return deliveryService.getStatistics(webhook.getId());
                });
    }

    public record WebhookRequest(
            String url
    ) {
    }
}