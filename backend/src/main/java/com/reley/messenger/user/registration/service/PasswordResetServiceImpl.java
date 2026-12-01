package com.reley.messenger.user.registration.service;

import com.reley.messenger.exception.PasswordResetEmailNotFoundException;
import com.reley.messenger.notification.EmailService;
import com.reley.messenger.user.entity.User;
import com.reley.messenger.user.registration.entity.PasswordResetToken;
import com.reley.messenger.user.registration.repository.PasswordResetTokenRepository;
import com.reley.messenger.user.repository.CredentialRepository;
import com.reley.messenger.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PasswordResetServiceImpl
        implements PasswordResetService {

    private static final int TOKEN_BYTES = 32;
    private static final long TOKEN_TTL_MINUTES = 60;

    private final UserRepository userRepository;
    private final CredentialRepository credentialRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    public Mono<Void> requestPasswordReset(String email) {

        return userRepository
                .findByEmail(email)
                .switchIfEmpty(
                        Mono.error(new PasswordResetEmailNotFoundException(email))
                )
                .flatMap(this::createResetToken)
                .then();
    }

    private Mono<Void> createResetToken(User user) {

        OffsetDateTime now = OffsetDateTime.now();

        OffsetDateTime expiresAt = now.plusMinutes(TOKEN_TTL_MINUTES);

        String token = generateToken();

        String tokenHash = hashToken(token);

        PasswordResetToken resetToken =
                PasswordResetToken.builder()
                        .id(UUID.randomUUID())
                        .userId(user.getId())
                        .tokenHash(tokenHash)
                        .expiresAt(expiresAt)
                        .createdAt(now)
                        .build();

        return passwordResetTokenRepository
                .deleteUnusedByUserId(user.getId())
                .then(
                        passwordResetTokenRepository.insert(
                                resetToken.getId(),
                                resetToken.getUserId(),
                                resetToken.getTokenHash(),
                                resetToken.getExpiresAt(),
                                resetToken.getCreatedAt()
                        )
                )
                .doOnSuccess(saved ->
                        Mono.fromRunnable(() ->
                                        emailService
                                                .sendPasswordResetEmail(
                                                        user.getEmail(),
                                                        token,
                                                        TOKEN_TTL_MINUTES + " минут"
                                                )
                                                .block()
                                )
                                .subscribeOn(Schedulers.boundedElastic())
                                .subscribe()
                )
                .then();
    }

    @Override
    public Mono<Long> validateToken(String token) {

        if (token == null || token.isBlank()) {
            return Mono.empty();
        }

        String tokenHash = hashToken(token);

        OffsetDateTime now = OffsetDateTime.now();

        return passwordResetTokenRepository
                .findByTokenHash(tokenHash)
                .filter(resetToken -> resetToken.getUsedAt() == null)
                .filter(resetToken ->
                        resetToken.getExpiresAt().isAfter(now)
                )
                .map(PasswordResetToken::getUserId);
    }

    @Override
    public Mono<Void> resetPassword(String token, String newPassword) {

        if (token == null || token.isBlank()) {
            return Mono.error(
                    new IllegalArgumentException("Некорректный токен")
            );
        }

        String tokenHash = hashToken(token);

        OffsetDateTime now = OffsetDateTime.now();

        return passwordResetTokenRepository
                .findByTokenHash(tokenHash)
                .switchIfEmpty(
                        Mono.error(
                                new IllegalArgumentException("Недействительный токен")
                        )
                )
                .flatMap(resetToken -> {

                    if (resetToken.getUsedAt() != null) {
                        return Mono.error(
                                new IllegalArgumentException("Токен уже использован")
                        );
                    }

                    if (!resetToken.getExpiresAt().isAfter(now)) {
                        return Mono.error(
                                new IllegalArgumentException("Срок действия токена истёк")
                        );
                    }

                    String passwordHash =
                            passwordEncoder.encode(newPassword);

                    return credentialRepository
                            .updatePasswordHash(
                                    resetToken.getUserId(),
                                    passwordHash,
                                    now
                            )
                            .flatMap(updated -> {

                                if (updated == 0) {
                                    return Mono.error(
                                            new IllegalStateException("Учетные данные пользователя не найдены")
                                    );
                                }

                                return passwordResetTokenRepository
                                        .markAsUsed(
                                                resetToken.getId(),
                                                now
                                        )
                                        .then();
                            });
                });
    }

    private String generateToken() {

        byte[] bytes =
                new byte[TOKEN_BYTES];

        secureRandom.nextBytes(bytes);

        return HexFormat.of().formatHex(bytes);
    }

    private String hashToken(String token) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash =
                    digest.digest(
                            token.getBytes(StandardCharsets.UTF_8)
                    );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}