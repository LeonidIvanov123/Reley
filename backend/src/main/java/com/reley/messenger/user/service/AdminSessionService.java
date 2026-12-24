package com.reley.messenger.user.service;

import com.reley.messenger.user.dto.AdminSessionResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface AdminSessionService {

    Flux<AdminSessionResponse> getActiveSessions();

    Mono<Void> revokeSession(UUID sessionId);

    Mono<Void> revokeAllSessionByUser(Long userId);

    Flux<AdminSessionResponse> getActiveSessionsByUserId(Long userId);

    Mono<Void> revokeSession(UUID sessionId, Long userId);

}