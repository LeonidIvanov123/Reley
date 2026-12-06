
package com.reley.messenger.websocket;

import com.reley.messenger.dialog.repository.DialogParticipantRepository;
import com.reley.messenger.user.entity.User;
import com.reley.messenger.user.service.UserService;
import com.reley.messenger.websocket.event.ClientWebSocketMessage;
import com.reley.messenger.websocket.event.UserTypingEvent;
import com.reley.messenger.websocket.event.WebSocketEvent;
import com.reley.messenger.websocket.event.WebSocketEventType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketClientEventService {

    private static final Duration TYPING_TIMEOUT = Duration.ofSeconds(5);

    private final ObjectMapper objectMapper;

    private final ReleyWebSocketService webSocketService;
    private final UserService userService;
    private final DialogParticipantRepository dialogParticipantRepository;

    /*
     * Активные состояния набора текста.
     *
     * Key:
     *   dialogId + userId
     *
     * Value:
     *   идентификатор последнего таймера.
     */
    private final ConcurrentHashMap<TypingKey, Long> typingStates = new ConcurrentHashMap<>();

    private final AtomicLong typingGeneration = new AtomicLong();

    public Mono<Void> handle(Long userId, String rawMessage) {

        return Mono.defer(() -> {

            ClientWebSocketMessage message;

            try {
                message = objectMapper.readValue(rawMessage, ClientWebSocketMessage.class
                );
            } catch (Exception exception) {

                log.warn("Invalid WebSocket message: user={}", userId);

                return Mono.empty();
            }

            if (message == null
                    || message.type() == null
                    || message.dialogId() == null) {

                return Mono.empty();
            }

            return switch (message.type()) {

                case TYPING ->
                        handleTyping(userId, message.dialogId());

                case STOP_TYPING ->
                        handleStopTyping(userId, message.dialogId());

                default -> Mono.empty();
            };

        }).onErrorResume(exception -> {

            log.error(
                    "Failed to process client WebSocket event: user={}",
                    userId,
                    exception
            );

            return Mono.empty();
        });
    }

    private Mono<Void> handleTyping(Long userId, Long dialogId) {

        return validateParticipant(userId, dialogId)
                .flatMap(valid -> {

                    if (!valid) {
                        return Mono.empty();
                    }

                    TypingKey key = new TypingKey(dialogId, userId);

                    long generation = typingGeneration.incrementAndGet();

                    Long previousGeneration = typingStates.put(
                            key,
                            generation
                    );

                    /*
                     * Каждый новый TYPING обновляет таймаут.
                     */
                    scheduleTypingTimeout(key, generation);

                    /*
                     * Если пользователь уже печатает,
                     * повторно USER_TYPING не отправляем.
                     */
                    if (previousGeneration != null) {
                        return Mono.empty();
                    }

                    return userService.findById(userId)
                            .flatMap(user -> {

                                UserTypingEvent payload =
                                        new UserTypingEvent(
                                                userId,
                                                resolveUserName(user)
                                        );

                                WebSocketEvent event =
                                        new WebSocketEvent(
                                                WebSocketEventType.USER_TYPING,
                                                dialogId,
                                                payload
                                        );

                                return sendToOtherParticipants(
                                        userId,
                                        dialogId,
                                        event
                                );
                            });
                });
    }

    private Mono<Void> handleStopTyping(Long userId, Long dialogId) {

        return validateParticipant(userId, dialogId)
                .flatMap(valid -> {

                    if (!valid) {
                        return Mono.empty();
                    }

                    TypingKey key = new TypingKey(dialogId, userId);

                    /*
                     * Если состояние уже снято таймаутом,
                     * повторно событие не отправляем.
                     */
                    if (typingStates.remove(key) == null) {
                        return Mono.empty();
                    }

                    return sendStopTyping(userId, dialogId);
                });
    }

    private void scheduleTypingTimeout(
            TypingKey key,
            long generation
    ) {

        Mono.delay(TYPING_TIMEOUT)
                .flatMap(ignored -> {

                    /*
                     * Удаляем состояние только если
                     * этот таймер всё ещё актуален.
                     *
                     * Если пользователь продолжал печатать,
                     * generation уже изменился.
                     */
                    if (!typingStates.remove(key, generation)) {
                        return Mono.empty();
                    }

                    log.debug(
                            "Typing timeout: user={}, dialog={}",
                            key.userId(),
                            key.dialogId()
                    );

                    return sendStopTyping(
                            key.userId(),
                            key.dialogId()
                    );
                })
                .doOnError(error ->
                        log.error(
                                "Failed to stop typing after timeout: user={}, dialog={}",
                                key.userId(),
                                key.dialogId(),
                                error
                        )
                )
                .subscribe();
    }

    private Mono<Void> sendStopTyping(Long userId, Long dialogId) {

        WebSocketEvent event =
                new WebSocketEvent(
                        WebSocketEventType.USER_STOP_TYPING,
                        dialogId,
                        Map.of("userId", userId)
                );

        return sendToOtherParticipants(
                userId,
                dialogId,
                event
        );
    }

    private Mono<Boolean> validateParticipant(
            Long userId,
            Long dialogId
    ) {

        return dialogParticipantRepository
                .existsByDialogIdAndUserId(dialogId, userId)
                .doOnNext(isParticipant -> {

                    if (!isParticipant) {
                        log.warn(
                                "User tried to send WebSocket event to dialog without access: user={}, dialog={}",
                                userId,
                                dialogId
                        );
                    }
                });
    }

    private Mono<Void> sendToOtherParticipants(
            Long userId,
            Long dialogId,
            WebSocketEvent event
    ) {

        return dialogParticipantRepository
                .findByDialogId(dialogId)
                .filter(participant ->
                        !Objects.equals(
                                participant.getUserId(),
                                userId
                        )
                )
                .flatMap(participant ->
                        webSocketService.sendToUser(
                                participant.getUserId(),
                                event
                        )
                )
                .then();
    }

    private String resolveUserName(User user) {

        if (user.getName() != null && !user.getName().isBlank()) {
            return user.getName();
        }

        return user.getEmail();
    }

    private record TypingKey(
            Long dialogId,
            Long userId
    ) {
    }
}
