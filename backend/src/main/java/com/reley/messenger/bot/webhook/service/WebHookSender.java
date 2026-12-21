package com.reley.messenger.bot.webhook.service;

import com.reley.messenger.message.dto.MessageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
public class WebHookSender {

    private final WebClient webHookWebClient;

    public Mono<Void> send(String url, MessageResponse message) {

        return webHookWebClient
                .post()
                .uri(url)
                .bodyValue(message)
                .retrieve()
                .toBodilessEntity()
                .then();
    }
}