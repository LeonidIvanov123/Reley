package com.reley.messenger.user.registration.service;

import reactor.core.publisher.Mono;

public interface RegistrationRequestService {

    Mono<Void> createRequest(String email);
}