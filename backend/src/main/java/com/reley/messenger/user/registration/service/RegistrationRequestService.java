package com.reley.messenger.user.registration.service;

import com.reley.messenger.user.registration.entity.RegistrationRequest;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface RegistrationRequestService {

    Mono<Void> createRequest(String email);

    Mono<Void> approveRequest(Long id);

    Mono<Void> rejectRequest(Long id);

    Flux<RegistrationRequest> getPendingRequests();

    Mono<Long> countPendingRequests();

}