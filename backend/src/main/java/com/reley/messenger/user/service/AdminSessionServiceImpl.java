package com.reley.messenger.user.service;

import com.reley.messenger.user.dto.AdminSessionResponse;
import com.reley.messenger.user.repository.UserSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminSessionServiceImpl implements AdminSessionService {

    private final UserSessionRepository userSessionRepository;
    private final RefreshSessionService refreshSessionService;

    @Override
    public Flux<AdminSessionResponse> getActiveSessions() {
        return userSessionRepository.findAllActiveSessionsWithUser();
    }

    @Override
    public Mono<Void> revokeSession(UUID sessionId) {
        return refreshSessionService.revokeSession(sessionId);
    }

    public Mono<Void> revokeAllSessionByUser(Long userId) {
        return refreshSessionService.revokeAllSessions(userId);
    }

    @Override
    public Flux<AdminSessionResponse> getActiveSessionsByUserId(Long userId) {
        return userSessionRepository.findActiveSessionsByUserId(userId);
    }

    @Override
    public Mono<Void> revokeSession(UUID sessionId, Long userId) {

        return userSessionRepository.findSession(sessionId)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found")
                ))
                .flatMap(session -> {

                    if (!session.getUserId().equals(userId)) {
                        return Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found")
                        );
                    }

                    return refreshSessionService.revokeSession(sessionId);
                });
    }

}