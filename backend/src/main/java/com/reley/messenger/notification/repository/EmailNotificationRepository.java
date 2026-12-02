package com.reley.messenger.notification.repository;

import com.reley.messenger.notification.dto.EmailNotificationItem;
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

    @Query("""
            SELECT
                en.id AS notification_id,
                en.user_id AS user_id,
                recipient.email AS email,
                en.dialog_id AS dialog_id,
                d.dialog_name AS dialog_name,
                en.message_id AS message_id,
                m.sender_id AS sender_id,
                sender.name AS sender_name,
                sender.email AS sender_email,
                m.content AS content,
                m.created_at AS created_at
            FROM email_notifications en

            JOIN users recipient
                ON recipient.id = en.user_id

            JOIN dialogs d
                ON d.id = en.dialog_id

            JOIN messages m
                ON m.id = en.message_id

            JOIN users sender
                ON sender.id = m.sender_id

            WHERE en.sent_at IS NULL

            ORDER BY
                en.user_id,
                en.created_at
            """)
    Flux<EmailNotificationItem> findUnsentItems();

}
