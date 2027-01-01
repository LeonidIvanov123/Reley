package com.reley.messenger.user.controller.rest;

import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.user.dto.AdminSessionResponse;
import com.reley.messenger.user.service.AdminSessionService;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequestMapping("/rest-api")
@RequiredArgsConstructor
public class SessionRestController {

    private final AdminSessionService adminSessionService;
    private final HydrateUserInfoApi userServiceInfo;
    private final ReleyProperties releyProperties;

    @GetMapping("/sessions")
    public Flux<AdminSessionResponse> getMySessions() {
        return userServiceInfo.getCurrentUserId()
                .flatMapMany(
                        adminSessionService::getActiveSessionsByUserId
                );
    }

    @DeleteMapping("/sessions/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> revokeMySession(
            @PathVariable UUID sessionId
    ) {
        return userServiceInfo.getCurrentUserId()
                .flatMap(userId ->
                        adminSessionService.revokeSession(
                                sessionId,
                                userId
                        )
                );
    }

    @GetMapping("/admin/sessions")
    public Flux<AdminSessionResponse> getActiveSessions() {
        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService.getActiveSessions();
                    }

                    return Mono.error(
                            new ResponseStatusException(
                                    HttpStatus.FORBIDDEN
                            )
                    );
                });
    }

    @DeleteMapping("/admin/sessions/{sessionId}")
    public Mono<Void> revokeSession(
            @PathVariable UUID sessionId
    ) {
        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService.revokeSession(
                                sessionId
                        );
                    }

                    return Mono.error(
                            new ResponseStatusException(
                                    HttpStatus.FORBIDDEN
                            )
                    );
                })
                .then();
    }

    @DeleteMapping("/admin/sessions/user/{userId}")
    public Mono<Void> revokeAllUserSessions(
            @PathVariable Long userId
    ) {
        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService
                                .revokeAllSessionByUser(userId);
                    }

                    return Mono.error(
                            new ResponseStatusException(
                                    HttpStatus.FORBIDDEN
                            )
                    );
                })
                .then();
    }
}