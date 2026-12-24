package com.reley.messenger.user.registration.repository;

import com.reley.messenger.user.registration.entity.RegistrationRequest;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface RegistrationRequestRepository
        extends ReactiveCrudRepository<RegistrationRequest, Long> {

    Mono<Boolean> existsByEmailIgnoreCaseAndStatus(
            String email,
            String status
    );

    Flux<RegistrationRequest> findAllByStatusOrderByCreatedAtDesc(String status);

    Mono<Long> countByStatus(String status);
}
