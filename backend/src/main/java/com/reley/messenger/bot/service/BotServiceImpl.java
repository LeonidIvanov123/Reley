package com.reley.messenger.bot.service;

import com.reley.messenger.bot.dto.BotResponse;
import com.reley.messenger.bot.repository.BotRepository;
import com.reley.messenger.exception.EditBotException;
import com.reley.messenger.user.repository.UserRepository;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class BotServiceImpl implements BotService {

    private static final String BOT_EMAIL_DOMAIN = "@bot.reley";

    private final BotRepository botRepository;
    private final UserRepository userRepository;
    private final HydrateUserInfoApi userServiceInfo;

    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    public Flux<BotResponse> getMyBots() {
        return userServiceInfo
                .getCurrentUserId()
                .flatMapMany(botRepository::findAllByOwnerIdAndDeletedAtIsNull)
                .map(BotResponse::fromBot);
    }

    @Override
    public Mono<BotResponse> findById(Long botId) {
        return botRepository
                .findById(botId)
                .map(BotResponse::fromBot);
    }

    @Override
    public Mono<BotResponse> findByUsername(String username) {
        return botRepository
                .findByUsernameAndDeletedAtIsNullAndDisabledFalse(username)
                .map(BotResponse::fromBot);
    }

    @Override
    public Mono<BotResponse> findByTokenHash(String tokenHash) {
        return botRepository
                .findByTokenHashAndDeletedAtIsNullAndDisabledFalse(tokenHash)
                .map(BotResponse::fromBot);
    }

    @Override
    public Mono<Boolean> existsByUsername(String username) {
        return botRepository.existsByUsername(username);
    }

    @Override
    public Mono<BotResponse> create(String name, String username) {

        if (!username.matches("^[a-zA-Z0-9_]+$")) {
            return Mono.error(
                    new EditBotException("Для username разрешены латинские символы, цифры и нижнее подчеркивание '_'")
            );
        }

        return userServiceInfo
                .getCurrentUserId()
                .flatMap(ownerId ->
                        botRepository.existsByUsername(username)
                                .flatMap(exists -> {
                                    if (exists) {
                                        return Mono.error(
                                                new EditBotException("Бот с username '%s' уже существует".formatted(username))
                                        );
                                    }

                                    return createBot(ownerId, name, username);
                                })
                );
    }

    @Override
    public Mono<BotResponse> refreshBotToken(Long botId) {
        return userServiceInfo
                .getCurrentUserId()
                .flatMap(ownerId ->
                        botRepository.findByOwnerIdAndId(ownerId, botId)
                )
                .switchIfEmpty(
                        Mono.error(new EditBotException("Бот с id '%s' не найден".formatted(botId)))
                )
                .flatMap(bot -> {

                    String token = generateToken();
                    String tokenHash = hashToken(token);

                    bot.setTokenHash(tokenHash);

                    return botRepository
                            .save(bot)
                            .map(savedBot ->
                                    BotResponse.fromBotWithNewToken(savedBot, token)
                            );
                });
    }

    @Override
    public Mono<Void> delete(Long botId) {

        return userServiceInfo.getCurrentUserId()
                .flatMap(userId ->
                        botRepository.findByOwnerIdAndId(userId, botId)
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Bot not found")
                        )
                )
                .flatMap(bot -> {

                    OffsetDateTime now = OffsetDateTime.now();
                    String deletedUsername = "deleted_" + bot.getId() + "_" + bot.getUsername();

                    bot.setDisabled(true);
                    bot.setDeletedAt(now);
                    bot.setUsername(deletedUsername);

                    return botRepository.save(bot)
                            .then(
                                    userRepository.findById(bot.getBotUserId())
                            )
                            .flatMap(user -> {

                                user.setEmail(deletedUsername + "@bot.reley");
                                user.setUsername(deletedUsername);

                                return userRepository.save(user);
                            });
                })
                .then();
    }

    @Override
    public Flux<BotResponse> search(String username) {

        if (username == null || username.isBlank()) {
            return Flux.empty();
        }

        return botRepository.searchActiveBots(username)
                .map(BotResponse::fromBot);
    }

    @Override
    public Flux<BotResponse> getAvailableBots() {
        return botRepository
                .findAllByDeletedAtIsNullAndDisabledFalseOrderByUsername()
                .map(BotResponse::fromBot);
    }

    private Mono<BotResponse> createBot(
            Long ownerId,
            String name,
            String username
    ) {
        OffsetDateTime now = OffsetDateTime.now();

        String token = generateToken();
        String tokenHash = hashToken(token);

        String email = username + BOT_EMAIL_DOMAIN;

        return userRepository
                .insertBotUser(
                        email,
                        name,
                        username,
                        now,
                        now
                )
                .flatMap(botUser ->
                        botRepository.insert(
                                ownerId,
                                botUser.getId(),
                                name,
                                username,
                                tokenHash,
                                now,
                                false
                        )
                )
                .map(bot -> BotResponse.fromBotWithNewToken(bot, token));
    }

    private String generateToken() {
        byte[] bytes = new byte[32];

        secureRandom.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getUrlEncoder()
                    .withoutPadding()
                    .encodeToString(hash);

        } catch (Exception e) {
            throw new EditBotException("Ошибка при создании хэша токена для бота");
        }
    }

    @Override
    public Mono<Void> disable(Long botId) {
        return userServiceInfo.getCurrentUserId()
                .flatMap(userId ->
                        botRepository.findByOwnerIdAndId(userId, botId)
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Bot not found")
                        )
                )
                .flatMap(bot -> {
                    bot.setDisabled(true);
                    return botRepository.save(bot);
                })
                .then();
    }

    @Override
    public Mono<Void> enable(Long botId) {
        return userServiceInfo.getCurrentUserId()
                .flatMap(userId ->
                        botRepository.findByOwnerIdAndId(userId, botId)
                )
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Bot not found")
                        )
                )
                .flatMap(bot -> {
                    bot.setDisabled(false);
                    return botRepository.save(bot);
                })
                .then();
    }

}