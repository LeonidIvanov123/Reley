package com.reley.messenger.configuration;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableReactiveMethodSecurity;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.authentication.RedirectServerAuthenticationEntryPoint;

@Configuration
@EnableReactiveMethodSecurity
@EnableWebFluxSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        http
                .logout(ServerHttpSecurity.LogoutSpec::disable)
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .exceptionHandling(exceptionHandling ->
                        exceptionHandling
                                .authenticationEntryPoint(
                                        new RedirectServerAuthenticationEntryPoint("/login")
                                )
                )
                .authorizeExchange(exchange -> exchange
                        .pathMatchers(
                                "/register",
                                "/register/**",
                                "/login",
                                "/forgot-password",
                                "/reset-password",
                                "/auth/refresh",
                                "/actuator/health",

                                // PWA
                                "/manifest.webmanifest",
                                "/service-worker.js",

                                // Статические ресурсы
                                "/icons/**",
                                "/css/**",
                                "/js/**",
                                "/images/**",
                                "/favicon.ico"
                        ).permitAll()
                        .anyExchange().authenticated()
                )

                .oauth2ResourceServer(oauth2 ->
                        oauth2
                                .bearerTokenConverter(new CookieBearerTokenAuthenticationConverter())
                                .jwt(jwt -> {})
                );

        return http.build();
    }

}
