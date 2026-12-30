package com.reley.messenger.user.controller.rest;

import com.reley.messenger.configuration.AppVersion;
import com.reley.messenger.configuration.SecurityUtils;
import com.reley.messenger.user.dto.LoginRequest;
import com.reley.messenger.user.service.AuthenticationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class LoginRestController {

    private final AuthenticationService authenticationService;
    private final AppVersion appVersion;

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

    public record LoginInfoResponse(
            String appVersion
    ) {
    }

    public record LoginResponse(
            boolean authenticated
    ) {
    }
}