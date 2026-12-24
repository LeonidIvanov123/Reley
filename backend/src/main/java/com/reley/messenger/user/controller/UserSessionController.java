package com.reley.messenger.user.controller;

import com.reley.messenger.user.dto.AdminSessionResponse;
import com.reley.messenger.user.service.AdminSessionService;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/sessions")
public class UserSessionController {

    private final AdminSessionService adminSessionService;
    private final HydrateUserInfoApi userServiceInfo;

    @GetMapping
    public Flux<AdminSessionResponse> getMySessions() {

        return userServiceInfo.getCurrentUserId()
                .flatMapMany(adminSessionService::getActiveSessionsByUserId);
    }

    @DeleteMapping("/{sessionId}")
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
}