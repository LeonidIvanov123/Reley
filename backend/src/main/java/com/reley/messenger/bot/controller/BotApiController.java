package com.reley.messenger.bot.controller;

import com.reley.messenger.bot.security.BotPrincipal;
import com.reley.messenger.bot.service.BotApiService;
import com.reley.messenger.bot.service.HydrateBotInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/bot")
public class BotApiController {

    private final BotApiService botApiService;
    private final HydrateBotInfoApi botInfo;

    @GetMapping("/me")
    public Mono<BotPrincipal> me() {
        System.out.println("get bot me");
        System.out.println(botInfo.getCurrentBotId().block());

        return botApiService.getCurrentBot();
    }
}