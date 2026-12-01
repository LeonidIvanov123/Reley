package com.reley.messenger.user.registration.repository;

import com.reley.messenger.user.registration.entity.PasswordResetToken;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends ReactiveCrudRepository<PasswordResetToken, UUID> {

    @Query("""
            INSERT INTO password_reset_tokens (
                id,
                user_id,
                token_hash,
                expires_at,
                created_at
            )
            VALUES (
                :id,
                :userId,
                :tokenHash,
                :expiresAt,
                :createdAt
            )
            """)
    Mono<Void> insert(UUID id, Long userId, String tokenHash,
            OffsetDateTime expiresAt, OffsetDateTime createdAt);

    @Query("""
            SELECT *
            FROM password_reset_tokens
            WHERE token_hash = :tokenHash
            """)
    Mono<PasswordResetToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            UPDATE password_reset_tokens
            SET used_at = :usedAt
            WHERE id = :id
            """)
    Mono<Integer> markAsUsed(UUID id, OffsetDateTime usedAt);

    @Modifying
    @Query("""
            DELETE FROM password_reset_tokens
            WHERE user_id = :userId
            AND used_at IS NULL
            """)
    Mono<Integer> deleteUnusedByUserId(Long userId);

    @Modifying
    @Query("""
            DELETE FROM password_reset_tokens
            WHERE expires_at < :now
            OR used_at IS NOT NULL
            """)
    Mono<Integer> deleteExpiredOrUsed(OffsetDateTime now);
}