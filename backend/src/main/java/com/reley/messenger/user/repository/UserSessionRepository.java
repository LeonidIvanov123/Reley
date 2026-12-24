package com.reley.messenger.user.repository;

import com.reley.messenger.user.dto.AdminSessionResponse;
import com.reley.messenger.user.entity.UserSession;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.UUID;

@Repository
public interface UserSessionRepository extends ReactiveCrudRepository<UserSession, UUID> {

    @Query("""
        SELECT
            s.id AS session_id,
            s.user_id AS user_id,
            u.name AS user_name,
            u.email AS user_email,
            s.user_agent AS user_agent,
            s.ip_address AS ip_address,
            s.created_at AS created_at,
            s.last_used_at AS last_used_at,
            s.absolute_expires_at AS absolute_expires_at
        FROM user_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.revoked_at IS NULL
          AND s.absolute_expires_at > CURRENT_TIMESTAMP
          AND EXISTS (
              SELECT 1
              FROM refresh_tokens rt
              WHERE rt.session_id = s.id
                AND rt.used_at IS NULL
                AND rt.revoked_at IS NULL
                AND rt.expires_at > CURRENT_TIMESTAMP
          )
        ORDER BY s.last_used_at DESC NULLS LAST
        """)
    Flux<AdminSessionResponse> findAllActiveSessionsWithUser();

    @Modifying
    @Query("""
        UPDATE user_sessions SET revoked_at = :revokedAt
        WHERE id = :sessionId AND revoked_at IS NULL
        """)
    Mono<Integer> revokeSession(UUID sessionId, OffsetDateTime revokedAt);

    @Modifying
    @Query("""
        UPDATE user_sessions
        SET revoked_at = :revokedAt
        WHERE user_id = :userId
          AND revoked_at IS NULL
    """)
    Mono<Integer> revokeAllByUserId(Long userId, OffsetDateTime revokedAt);

    @Query("SELECT * FROM user_sessions WHERE id = :sessionId")
    Mono<UserSession> findSession(UUID sessionId);

    @Modifying
    @Query("""
        UPDATE user_sessions SET last_used_at = :lastUsedAt
        WHERE id = :sessionId AND revoked_at IS NULL
        """)
    Mono<Integer> updateLastUsedAt(UUID sessionId, OffsetDateTime lastUsedAt);

    @Query("""
    SELECT
        s.id AS session_id,
        s.user_id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        s.user_agent AS user_agent,
        s.ip_address AS ip_address,
        s.created_at AS created_at,
        s.last_used_at AS last_used_at,
        s.absolute_expires_at AS absolute_expires_at
    FROM user_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.user_id = :userId
      AND s.revoked_at IS NULL
      AND s.absolute_expires_at > CURRENT_TIMESTAMP
      AND EXISTS (
          SELECT 1
          FROM refresh_tokens rt
          WHERE rt.session_id = s.id
            AND rt.used_at IS NULL
            AND rt.revoked_at IS NULL
            AND rt.expires_at > CURRENT_TIMESTAMP
      )
    ORDER BY s.last_used_at DESC NULLS LAST
    """)
    Flux<AdminSessionResponse> findActiveSessionsByUserId(Long userId);

}
