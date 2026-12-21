package com.reley.messenger.bot.controller;

import com.reley.messenger.bot.dto.BotResponse;
import com.reley.messenger.bot.dto.CreateBotRequest;
import com.reley.messenger.bot.service.BotService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("api")
public class BotController {

    private final BotService botService;

    @PostMapping("my-bots")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<BotResponse> create(
            @RequestBody CreateBotRequest request
    ) {
        return botService.create(request.name(), request.username());
    }

    @GetMapping("my-bots")
    public Flux<BotResponse> getMyBots() {
        return botService.getMyBots();
    }

    @GetMapping("bots/search")
    public Flux<BotResponse> search(
            @RequestParam String username
    ) {
        return botService.search(username);
    }

    @GetMapping("bots")
    public Flux<BotResponse> getAvailableBots() {
        return botService.getAvailableBots();
    }

    @PatchMapping("my-bots/{botId}/disable")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> disable(@PathVariable Long botId) {
        return botService.disable(botId);
    }

    @PatchMapping("my-bots/{botId}/enable")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> enable(@PathVariable Long botId) {
        return botService.enable(botId);
    }

    @DeleteMapping("my-bots/{botId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(
            @PathVariable Long botId
    ) {
        return botService.delete(botId);
    }

    @PostMapping("my-bots/{botId}/token/refresh")
    public Mono<BotResponse> refreshToken(@PathVariable Long botId) {
        return botService.refreshBotToken(botId);
    }
}