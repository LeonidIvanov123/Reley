package com.reley.messenger.user.controller.rest;

import com.reley.messenger.configuration.AppVersion;
import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.configuration.SecurityUtils;
import com.reley.messenger.exception.RestApiController;
import com.reley.messenger.user.dto.LoginRequest;
import com.reley.messenger.user.service.AuthenticationService;
import com.reley.messenger.user.service.RefreshSessionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Optional;

import static com.reley.messenger.configuration.SecurityUtils.ACCESS_TOKEN_COOKIE;
import static com.reley.messenger.configuration.SecurityUtils.REFRESH_TOKEN_COOKIE;

@Slf4j
@RestApiController
@RequestMapping("/rest-api/auth")
@RequiredArgsConstructor
public class LoginRestController {

    private final AuthenticationService authenticationService;
    private final RefreshSessionService refreshSessionService;
    private final AppVersion appVersion;
    private final ReleyProperties releyProperties;

    /**
     * Информация для страницы авторизации.
     */
    @GetMapping("/login")
    public Mono<LoginInfoResponse> loginInfo() {
        return Mono.just(
                new LoginInfoResponse(
                        appVersion.getVersion()
                )
        );
    }

    /**
     * Авторизация пользователя.
     */
    @PostMapping("/login")
    public Mono<LoginResponse> login(
            @RequestBody LoginRequest loginRequest,
            ServerWebExchange exchange
    ) {

        String userAgent = exchange.getRequest()
                .getHeaders()
                .getFirst("User-Agent");

        String ipAddress = exchange.getRequest()
                .getRemoteAddress() != null
                ? exchange.getRequest()
                .getRemoteAddress()
                .getAddress()
                .getHostAddress()
                : null;

        return authenticationService
                .authenticate(
                        loginRequest.email(),
                        loginRequest.password(),
                        userAgent,
                        ipAddress
                )
                .doOnNext(authentication -> {

                    exchange.getResponse().addCookie(
                            SecurityUtils.createAccessTokenCookie(
                                    authentication.accessToken()
                            )
                    );

                    exchange.getResponse().addCookie(
                            SecurityUtils.createRefreshTokenCookie(
                                    authentication.refreshToken()
                            )
                    );
                })
                .map(authentication ->
                        new LoginResponse(true)
                );
    }

    /**
     * Обновление access token по refresh token.
     */
    @PostMapping("/refresh")
    public Mono<Void> refresh(
            ServerWebExchange exchange
    ) {
        String refreshToken = Optional.ofNullable(
                        exchange.getRequest()
                                .getCookies()
                                .getFirst(REFRESH_TOKEN_COOKIE)
                )
                .map(HttpCookie::getValue)
                .orElse(null);

        if (refreshToken == null || refreshToken.isBlank()) {
            exchange.getResponse()
                    .setStatusCode(HttpStatus.UNAUTHORIZED);

            return exchange.getResponse()
                    .setComplete();
        }

        return authenticationService
                .refresh(refreshToken)
                .doOnNext(authentication -> {

                    exchange.getResponse().addCookie(
                            SecurityUtils.createAccessTokenCookie(
                                    authentication.accessToken()
                            )
                    );

                    exchange.getResponse().addCookie(
                            SecurityUtils.createRefreshTokenCookie(
                                    authentication.refreshToken()
                            )
                    );
                })
                .then(Mono.fromRunnable(() ->
                        exchange.getResponse()
                                .setStatusCode(HttpStatus.NO_CONTENT)
                ));
    }

    /**
     * Выход пользователя.
     *
     * Отзывает текущую refresh-сессию и удаляет
     * access/refresh cookies из браузера.
     */
    @PostMapping("/logout")
    public Mono<Void> logout(
            ServerWebExchange exchange
    ) {
        String refreshToken = Optional.ofNullable(
                        exchange.getRequest()
                                .getCookies()
                                .getFirst(REFRESH_TOKEN_COOKIE)
                )
                .map(HttpCookie::getValue)
                .orElse(null);

        return refreshSessionService
                .revokeByRefreshToken(refreshToken)
                .doOnSuccess(unused ->
                        log.info(
                                "User session revoked during logout"
                        )
                )
                .onErrorResume(error -> {
                    log.warn(
                            "Failed to revoke session during logout",
                            error
                    );

                    return Mono.empty();
                })
                .then(Mono.fromRunnable(() -> {

                    exchange.getResponse().addCookie(
                            SecurityUtils.deleteCookie(
                                    ACCESS_TOKEN_COOKIE
                            )
                    );

                    exchange.getResponse().addCookie(
                            SecurityUtils.deleteCookie(
                                    REFRESH_TOKEN_COOKIE
                            )
                    );

                    exchange.getResponse()
                            .setStatusCode(HttpStatus.NO_CONTENT);
                }));
    }

    @GetMapping("/is-super-admin")
    public Mono<Boolean> isSuperAdmin() {
        return releyProperties.currentUserIsSuperAdmin();
    }

    public record LoginInfoResponse(
            String appVersion
    ) {
    }

    public record LoginResponse(
            boolean authenticated
    ) {
    }
}