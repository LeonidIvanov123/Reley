package com.reley.messenger.notification.service;

import com.reley.messenger.notification.entity.EmailNotification;
import com.reley.messenger.notification.repository.EmailNotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

@Service
@RequiredArgsConstructor
public class EmailNotificationService {

    private final EmailNotificationRepository repository;

    public Mono<Void> create(
            Long userId,
            Long dialogId,
            Long messageId
    ) {
        return repository.create(
                userId,
                dialogId,
                messageId,
                OffsetDateTime.now()
        );
    }

    public Flux<EmailNotification> findUnsent() {
        return repository.findUnsent();
    }

    public Mono<Void> markAsSent(Long id) {
        return repository
                .markAsSent(id, OffsetDateTime.now())
                .then();
    }
}
