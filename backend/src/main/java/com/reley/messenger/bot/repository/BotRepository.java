package com.reley.messenger.bot.repository;

import com.reley.messenger.bot.entity.Bot;
import com.reley.messenger.search.dto.SearchUserResponse;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

public interface BotRepository extends ReactiveCrudRepository<Bot, Long> {

    Mono<Bot> findByBotUserId(Long botUserId);

    @Query("""
        SELECT b.*
        FROM bots b
        JOIN dialog_participants dp
            ON dp.user_id = b.bot_user_id
        WHERE dp.dialog_id = :dialogId
          AND b.deleted_at IS NULL
          AND b.disabled = false
        """)
    Flux<Bot> findActiveBotsByDialogId(Long dialogId);

    Mono<Bot> findByUsernameAndDeletedAtIsNullAndDisabledFalse(String username);

    Mono<Bot> findByTokenHashAndDeletedAtIsNullAndDisabledFalse(String tokenHash);

    Flux<Bot> findAllByDeletedAtIsNullAndDisabledFalseOrderByUsername();

    Mono<Boolean> existsByUsername(String username);

    Flux<Bot> findAllByOwnerIdAndDeletedAtIsNull(Long ownerId);

    Mono<Bot> findByOwnerIdAndId(Long ownerId, Long botId);

    @Query("""
    INSERT INTO bots (
        owner_id,
        bot_user_id,
        name,
        username,
        token_hash,
        created_at,
        disabled
    )
    VALUES (
        :ownerId,
        :botUserId,
        :name,
        :username,
        :tokenHash,
        :createdAt,
        :disabled
    )
    RETURNING *
    """)
    Mono<Bot> insert(
            Long ownerId,
            Long botUserId,
            String name,
            String username,
            String tokenHash,
            OffsetDateTime createdAt,
            boolean disabled
    );

    @Query("""
    SELECT *
    FROM bots
    WHERE deleted_at IS NULL
      AND disabled = false
      AND LOWER(username) LIKE LOWER(CONCAT('%', :username, '%'))
    ORDER BY username
    LIMIT 50
    """)
    Flux<Bot> searchActiveBots(String username);

    @Query("""
    SELECT
        b.bot_user_id AS user_id,
        b.name AS name,
        u.email AS email,
        TRUE AS is_bot
    FROM bots b
    JOIN users u ON u.id = b.bot_user_id
    WHERE b.disabled = false
      AND b.deleted_at IS NULL
      AND (
          b.username ILIKE '%' || :query || '%'
          OR b.name ILIKE '%' || :query || '%'
      )
    ORDER BY b.name
    LIMIT :limit
    """)
    Flux<SearchUserResponse> searchBots(String query, int limit);

}