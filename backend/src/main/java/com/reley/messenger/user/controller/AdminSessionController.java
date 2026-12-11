package com.reley.messenger.user.controller;

import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.user.dto.AdminSessionResponse;
import com.reley.messenger.user.service.AdminSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/sessions")
public class AdminSessionController {

    private final AdminSessionService adminSessionService;
    private final ReleyProperties releyProperties;


    @GetMapping
    public Flux<AdminSessionResponse> getActiveSessions() {
        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService.getActiveSessions();
                    }

                    return Mono.error(
                            new ResponseStatusException(HttpStatus.FORBIDDEN)
                    );
                });
    }

    @DeleteMapping("/{sessionId}")
    public Mono<Void> revokeSession(@PathVariable UUID sessionId) {

        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService.revokeSession(sessionId);
                    }

                    return Mono.error(
                            new ResponseStatusException(HttpStatus.FORBIDDEN)
                    );
                })
                .then();
    }

    @DeleteMapping("/user/{userId}")
    public Mono<Void> revokeAllUserSessions(@PathVariable Long userId) {

        return releyProperties.currentUserIsSuperAdmin()
                .flatMapMany(isSuperAdmin -> {
                    if (isSuperAdmin) {
                        return adminSessionService.revokeAllSessionByUser(userId);
                    }

                    return Mono.error(
                            new ResponseStatusException(HttpStatus.FORBIDDEN)
                    );
                })
                .then();
    }

}