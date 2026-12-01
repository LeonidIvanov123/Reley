package com.reley.messenger.user.registration.service;

import reactor.core.publisher.Mono;

public interface PasswordResetService {


    Mono<Void> requestPasswordReset(String email);

    Mono<Long> validateToken(String token);

    Mono<Void> resetPassword(String token, String newPassword);

}
