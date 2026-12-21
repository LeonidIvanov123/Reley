package com.reley.messenger.bot.webhook.controller;

import com.reley.messenger.bot.webhook.entity.BotWebhook;
import com.reley.messenger.bot.webhook.service.BotWebhookService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/my-bots/{botId}/webhook")
public class BotWebhookController {

    private final BotWebhookService botWebhookService;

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

    public record WebhookRequest(
            String url
    ) {
    }
}