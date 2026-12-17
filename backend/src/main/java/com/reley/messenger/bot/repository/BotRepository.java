package com.reley.messenger.bot.repository;

import com.reley.messenger.bot.entity.Bot;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

public interface BotRepository extends ReactiveCrudRepository<Bot, Long> {

    Mono<Bot> findByUsernameAndDeletedAtIsNullAndDisabledFalse(String username);

    Mono<Bot> findByTokenHashAndDeletedAtIsNullAndDisabledFalse(String tokenHash);

    Mono<Boolean> existsByUsername(String username);

    Mono<Boolean> existsByTokenHash(String tokenHash);

    Flux<Bot> findAllByOwnerId(Long ownerId);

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
}