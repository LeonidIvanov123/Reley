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
@RequestMapping("/api/my-bots")
public class BotController {

    private final BotService botService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<BotResponse> create(
            @RequestBody CreateBotRequest request
    ) {
        return botService.create(request.name(), request.username());
    }

    @GetMapping
    public Flux<BotResponse> getMyBots() {
        return botService.getMyBots();
    }

    @DeleteMapping("/{botId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(
            @PathVariable Long botId
    ) {
        return botService.delete(botId);
    }

    @PostMapping("/{botId}/token/refresh")
    public Mono<BotResponse> refreshToken(@PathVariable Long botId) {
        return botService.refreshBotToken(botId);
    }
}