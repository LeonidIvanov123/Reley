package com.reley.messenger.message.repository;

import com.reley.messenger.message.entity.Message;
import com.reley.messenger.notification.dto.NotificationCandidate;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Collection;

@Repository
public interface MessageRepository extends ReactiveCrudRepository<Message, Long> {

    Flux<Message> findTop15ByDialogIdOrderByIdDesc(Long dialogId);

    Flux<Message> findTop15ByDialogIdAndIdLessThanOrderByIdDesc(Long dialogId, Long beforeId);

    @Query("""
        SELECT *
        FROM messages
        WHERE dialog_id = :dialogId
          AND id > :afterId
        ORDER BY id ASC
        LIMIT :limit
        """)
    Flux<Message> findTopByDialogIdAndIdGreaterThanOrderByIdAsc(Long dialogId, Long afterId, int limit);

    @Modifying
    @Query("""
    UPDATE messages SET deleted_at = :deletedAt 
       WHERE id = :messageId AND dialog_id = :dialogId AND sender_id = :senderId AND deleted_at IS NULL
    """)
    Mono<Integer> markAsDeleteMessage(
            Long messageId,
            Long dialogId,
            Long senderId,
            OffsetDateTime deletedAt
    );

    @Modifying
    @Query("""
    UPDATE messages
    SET content = :content, edited_at = :editedAt
    WHERE id = :messageId
      AND dialog_id = :dialogId
      AND sender_id = :senderId
    """)
    Mono<Integer> updateMessageContent(Long messageId, Long dialogId, Long senderId,
                                       String content, OffsetDateTime editedAt);

    @Query("SELECT MAX(created_at) FROM messages WHERE dialog_id = :dialogId")
    Mono<OffsetDateTime> findLastMessageDate(Long dialogId);

    @Query("""
        SELECT EXISTS (
            SELECT 1
            FROM messages
            WHERE id = :messageId
              AND dialog_id = :dialogId
        )
        """)
    Mono<Boolean> existsByIdAndDialogId(
            Long messageId,
            Long dialogId
    );

    @Query("""
        SELECT *
        FROM messages
        WHERE id = :messageId
          AND dialog_id = :dialogId
        """)
    Mono<Message> findByIdAndDialogId(
            Long messageId,
            Long dialogId
    );

    @Query("""
        SELECT *
        FROM messages
        WHERE dialog_id = :dialogId
        ORDER BY created_at DESC
        LIMIT 1
        """)
    Mono<Message> findLastMessageByDialogId(Long dialogId);

    @Query("""
        SELECT COUNT(*)
        FROM messages
        WHERE dialog_id = :dialogId
          AND (:messageId IS NULL OR id > :messageId)
        """)
    Mono<Long> countMessagesAfterId(
            Long dialogId,
            Long messageId
    );

    @Query("""
        SELECT id
        FROM messages
        WHERE dialog_id = :dialogId
        ORDER BY id DESC
        LIMIT 1
        """)
    Mono<Long> findLastMessageId(Long dialogId);

    @Query("""
        SELECT * FROM messages
        WHERE dialog_id = :dialogId AND content ILIKE '%' || :query || '%'
        ORDER BY id DESC
        LIMIT :limit
        OFFSET :offset
        """)
    Flux<Message> search(Long dialogId, String query, int limit, int offset);

    @Query("""
        DELETE FROM messages WHERE dialog_id = :dialogId
        """)
    Mono<Void> deleteByDialogId(Long dialogId);

    @Query("""
        SELECT *
        FROM messages
        WHERE id IN (:messageIds)
        """)
    Flux<Message> findAllByIds(Collection<Long> messageIds);

    @Query("""
        SELECT *
        FROM messages
        WHERE dialog_id = :dialogId
          AND id < :messageId
        ORDER BY id DESC
        LIMIT :limit
        """)
    Flux<Message> findBefore(
            Long dialogId,
            Long messageId,
            int limit
    );

    @Query("""
        SELECT *
        FROM messages
        WHERE dialog_id = :dialogId
          AND id > :messageId
        ORDER BY id ASC
        LIMIT :limit
        """)
    Flux<Message> findAfter(
            Long dialogId,
            Long messageId,
            int limit
    );

    @Query("""
    SELECT m.*
    FROM messages m
    JOIN dialog_participants dp
      ON dp.dialog_id = m.dialog_id
    WHERE dp.user_id = :userId
      AND m.content IS NOT NULL
      AND m.content ILIKE '%' || :query || '%'
    ORDER BY m.id DESC
    LIMIT :limit
    """)
    Flux<Message> searchForUser(
            Long userId,
            String query,
            int limit
    );

    @Query("""
        SELECT m.*
        FROM messages m
        WHERE m.dialog_id = :dialogId
          AND m.sender_id <> :userId
          AND m.created_at <= :before
          AND (
                :lastReadMessageId IS NULL
                OR m.id > :lastReadMessageId
              )
        ORDER BY m.id
        """)
    Flux<Message> findUnreadForNotification(
            Long dialogId,
            Long userId,
            Long lastReadMessageId,
            OffsetDateTime before
    );

    @Query("""
        SELECT
            dp.user_id AS user_id,
            m.dialog_id AS dialog_id,
            m.id AS message_id
        FROM dialog_participants dp
        JOIN users u
            ON u.id = dp.user_id
        JOIN messages m
            ON m.dialog_id = dp.dialog_id
        WHERE u.email_notification_minutes IS NOT NULL
          AND m.sender_id <> dp.user_id
          AND m.created_at <= (
                CURRENT_TIMESTAMP
                - (u.email_notification_minutes * INTERVAL '1 minute')
          )
          AND (
                dp.last_read_message_id IS NULL
                OR m.id > dp.last_read_message_id
          )
          AND NOT EXISTS (
                SELECT 1
                FROM email_notifications en
                WHERE en.user_id = dp.user_id
                  AND en.message_id = m.id
          )
        """)
    Flux<NotificationCandidate> findNotificationCandidates();

}
