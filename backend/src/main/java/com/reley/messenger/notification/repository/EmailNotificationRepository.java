package com.reley.messenger.notification.repository;

import com.reley.messenger.notification.entity.EmailNotification;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

@Repository
public interface EmailNotificationRepository extends ReactiveCrudRepository<EmailNotification, Long> {

    @Query("""
            INSERT INTO email_notifications (
                user_id,
                dialog_id,
                message_id,
                created_at
            )
            VALUES (
                :userId,
                :dialogId,
                :messageId,
                :createdAt
            )
            ON CONFLICT (user_id, message_id)
            DO NOTHING
            """)
    Mono<Void> create(
            Long userId,
            Long dialogId,
            Long messageId,
            OffsetDateTime createdAt
    );

    @Query("""
            SELECT *
            FROM email_notifications
            WHERE sent_at IS NULL
            ORDER BY created_at
            """)
    Flux<EmailNotification> findUnsent();

    @Modifying
    @Query("""
            UPDATE email_notifications
            SET sent_at = :sentAt
            WHERE id = :id
              AND sent_at IS NULL
            """)
    Mono<Integer> markAsSent(
            Long id,
            OffsetDateTime sentAt
    );
}
