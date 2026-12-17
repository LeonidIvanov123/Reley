package com.reley.messenger.bot.security;

import com.reley.messenger.bot.entity.Bot;
import com.reley.messenger.bot.repository.BotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;


@RequiredArgsConstructor
public class BotAuthenticationFilter implements WebFilter {

    private final BotRepository botRepository;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {

        String path = exchange.getRequest()
                .getPath()
                .value();

        if (!path.startsWith("/api/bot/")) {
            return chain.filter(exchange);
        }

        String authorization = exchange.getRequest()
                .getHeaders()
                .getFirst(HttpHeaders.AUTHORIZATION);

        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return unauthorized(exchange);
        }

        String token = authorization.substring(7);

        if (token.isBlank()) {
            return unauthorized(exchange);
        }

        String tokenHash = hashToken(token);

        return botRepository
                .findByTokenHashAndDeletedAtIsNullAndDisabledFalse(tokenHash)
                .flatMap(bot -> authenticate(exchange, chain, bot))
                .switchIfEmpty(unauthorized(exchange));
    }

    private Mono<Void> authenticate(
            ServerWebExchange exchange,
            WebFilterChain chain,
            Bot bot
    ) {
        BotPrincipal principal = BotPrincipal.from(bot);

        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        java.util.Collections.emptyList()
                );

        System.out.println(
                "BOT AUTHENTICATED: botId=" + principal.botId()
                        + ", botUserId=" + principal.botUserId()
                        + ", authenticated=" + authentication.isAuthenticated()
        );

        return chain
                .filter(exchange)
                .contextWrite(
                        ReactiveSecurityContextHolder.withAuthentication(
                                authentication
                        )
                );
    }

    private Mono<Void> unauthorized(
            ServerWebExchange exchange
    ) {
        exchange.getResponse()
                .setStatusCode(HttpStatus.UNAUTHORIZED);

        return exchange.getResponse()
                .setComplete();
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getUrlEncoder()
                    .withoutPadding()
                    .encodeToString(hash);

        } catch (Exception e) {
            throw new IllegalStateException(
                    "Failed to hash bot token",
                    e
            );
        }
    }
}