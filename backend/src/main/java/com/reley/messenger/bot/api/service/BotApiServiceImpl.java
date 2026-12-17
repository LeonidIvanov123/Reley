package com.reley.messenger.bot.api.service;

import com.reley.messenger.bot.api.dto.BotAddParticipantRequest;
import com.reley.messenger.bot.api.dto.BotCreateDialogRequest;
import com.reley.messenger.bot.api.dto.BotMeResponse;
import com.reley.messenger.bot.api.dto.BotSendMessageRequest;
import com.reley.messenger.bot.api.dto.BotUserResponse;
import com.reley.messenger.bot.repository.BotRepository;
import com.reley.messenger.bot.security.HydrateBotInfoApi;
import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.dto.DialogResponse;
import com.reley.messenger.dialog.entity.Dialog;
import com.reley.messenger.dialog.repository.DialogParticipantRepository;
import com.reley.messenger.dialog.repository.DialogRepository;
import com.reley.messenger.dialog.service.DialogService;
import com.reley.messenger.dialog.service.DialogServiceImpl;
import com.reley.messenger.exception.ChatHaveNoAccess;
import com.reley.messenger.message.dto.MessageResponse;
import com.reley.messenger.message.entity.Message;
import com.reley.messenger.message.repository.MessageRepository;
import com.reley.messenger.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BotApiServiceImpl implements BotApiService {

    private static final int MAX_USERS_LIMIT = 100;
    private static final int MAX_MESSAGES_LIMIT = 50;

    private final HydrateBotInfoApi botInfo;
    private final BotRepository botRepository;

    private final DialogRepository dialogRepository;
    private final DialogParticipantRepository participantRepository;
    private final DialogService dialogService;

    private final MessageRepository messageRepository;

    private final UserRepository userRepository;

    private final ApplicationEventPublisher eventPublisher;


    @Override
    public Mono<BotMeResponse> getCurrentBot() {

        return botInfo.getCurrentBotId()
                .flatMap(botRepository::findById)
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bot not found")
                        )
                )
                .map(bot ->
                        new BotMeResponse(
                                bot.getId(),
                                bot.getOwnerId(),
                                bot.getBotUserId(),
                                bot.getName(),
                                bot.getUsername(),
                                bot.getCreatedAt()
                        )
                );
    }


    @Override
    public Flux<DialogListItem> getDialogs() {

        return botInfo.getCurrentBotId()
                .flatMap(botRepository::findById)
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bot not found")
                        )
                )
                .flatMapMany(bot ->
                        dialogRepository.findAllByUserId(bot.getBotUserId())
                )
                .flatMap(dialog ->
                        createDialogListItem(
                                dialog,
                                getCurrentBotUserId()
                        )
                )
                .sort(
                        (a, b) -> {
                            if (a.lastMessageAt() == null
                                    && b.lastMessageAt() == null) {
                                return 0;
                            }

                            if (a.lastMessageAt() == null) {
                                return 1;
                            }

                            if (b.lastMessageAt() == null) {
                                return -1;
                            }

                            return b.lastMessageAt()
                                    .compareTo(a.lastMessageAt());
                        }
                );
    }


    @Override
    public Mono<DialogResponse> getDialog(Long dialogId) {

        return getCurrentBotUserId()
                .flatMap(botUserId ->
                        checkBotAccess(dialogId, botUserId)
                                .then(
                                        getDialogResponseForBot(
                                                dialogId,
                                                botUserId
                                        )
                                )
                );
    }


    @Override
    public Flux<MessageResponse> getMessages(
            Long dialogId,
            Long beforeId
    ) {

        return getCurrentBotUserId()
                .flatMapMany(botUserId ->
                        checkBotAccess(dialogId, botUserId)
                                .thenMany(
                                        findMessages(
                                                dialogId,
                                                beforeId
                                        )
                                )
                                .collectList()
                                .flatMapMany(messages -> {

                                    Collections.reverse(messages);

                                    return enrichMessages(
                                            messages
                                    );
                                })
                );
    }


    @Override
    public Mono<MessageResponse> sendMessage(
            Long dialogId,
            BotSendMessageRequest request
    ) {

        String content =
                request.content() == null
                        ? ""
                        : request.content().trim();

        if (content.isBlank()) {
            return Mono.error(
                    new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Сообщение не может быть пустым"
                    )
            );
        }

        return getCurrentBotUserId()
                .flatMap(botUserId ->
                        checkBotAccess(dialogId, botUserId)
                                .then(
                                        dialogRepository.findById(dialogId)
                                )
                                .switchIfEmpty(
                                        Mono.error(
                                                new ResponseStatusException(
                                                        HttpStatus.NOT_FOUND,
                                                        "Диалог не найден"
                                                )
                                        )
                                )
                                .flatMap(dialog -> {

                                    OffsetDateTime now =
                                            OffsetDateTime.now();

                                    Message message =
                                            Message.builder()
                                                    .dialogId(dialogId)
                                                    .senderId(botUserId)
                                                    .content(content)
                                                    .createdAt(now)
                                                    .build();

                                    return messageRepository
                                            .save(message);
                                })
                                .flatMap(message ->
                                        buildMessageResponse(message)
                                )
                );
    }


    @Override
    public Mono<DialogResponse> createDialog(BotCreateDialogRequest request) {

        if (request.participantIds() == null
                || request.participantIds().isEmpty()) {

            return Mono.error(
                    new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Необходимо указать хотя бы одного участника"
                    )
            );
        }

        return getCurrentBotUserId()
                .flatMap(botUserId -> {

                    List<Long> participantIds =
                            request.participantIds()
                                    .stream()
                                    .distinct()
                                    .filter(id -> !id.equals(botUserId))
                                    .toList();

                    if (participantIds.isEmpty()) {
                        return Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Нельзя создать диалог только с ботом"
                                )
                        );
                    }

                    return validateAvailableUsers(participantIds)
                            .then(
                                    request.groupChat()
                                            ? createGroup(
                                            botUserId,
                                            request
                                                    .name(),
                                            participantIds
                                    )
                                            : createPrivateDialog(
                                            botUserId,
                                            participantIds.get(0)
                                    )
                            );
                });
    }


    @Override
    public Flux<BotUserResponse> getAvailableUsers(
            String filter,
            int limit,
            int offset
    ) {

        int safeLimit =
                Math.min(
                        Math.max(limit, 1),
                        MAX_USERS_LIMIT
                );

        int safeOffset =
                Math.max(offset, 0);

        String normalizedFilter =
                filter == null || filter.isBlank()
                        ? null
                        : filter.trim();

        return userRepository
                .findAvailableForBot(
                        normalizedFilter,
                        safeLimit,
                        safeOffset
                )
                .map(BotUserResponse::fromUser);
    }


    @Override
    public Mono<BotUserResponse> getUser(Long userId) {

        return userRepository
                .findById(userId)
                .filter(user -> !user.isHiddenFromDirectory())
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден")
                        )
                )
                .map(BotUserResponse::fromUser);
    }


    @Override
    public Mono<Void> addParticipant(
            Long dialogId,
            BotAddParticipantRequest request
    ) {

        if (request.userId() == null) {
            return Mono.error(
                    new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "userId не указан"
                    )
            );
        }

        return getCurrentBotUserId()
                .flatMap(botUserId ->
                        checkBotAccess(dialogId, botUserId)
                                .then(
                                        dialogRepository.findById(dialogId)
                                )
                                .switchIfEmpty(
                                        Mono.error(
                                                new ResponseStatusException(
                                                        HttpStatus.NOT_FOUND,
                                                        "Диалог не найден"
                                                )
                                        )
                                )
                                .flatMap(dialog -> {

                                    if (!dialog.isGroupChat()) {
                                        return Mono.error(
                                                new ResponseStatusException(
                                                        HttpStatus.BAD_REQUEST,
                                                        "Пользователя можно добавить только в группу"
                                                )
                                        );
                                    }

                                    return userRepository
                                            .findById(request.userId())
                                            .switchIfEmpty(
                                                    Mono.error(
                                                            new ResponseStatusException(
                                                                    HttpStatus.NOT_FOUND,
                                                                    "Пользователь не найден"
                                                            )
                                                    )
                                            )
                                            .flatMap(user -> {

                                                if (user.isHiddenFromDirectory()) {
                                                    return Mono.error(
                                                            new ResponseStatusException(
                                                                    HttpStatus.FORBIDDEN,
                                                                    "Пользователь скрыт из каталога"
                                                            )
                                                    );
                                                }

                                                return participantRepository
                                                        .existsByDialogIdAndUserId(
                                                                dialogId,
                                                                user.getId()
                                                        )
                                                        .flatMap(exists -> {

                                                            if (exists) {
                                                                return Mono.error(
                                                                        new ResponseStatusException(
                                                                                HttpStatus.BAD_REQUEST,
                                                                                "Пользователь уже является участником"
                                                                        )
                                                                );
                                                            }

                                                            return participantRepository
                                                                    .insert(
                                                                            dialogId,
                                                                            user.getId(),
                                                                            false,
                                                                            OffsetDateTime.now()
                                                                    );
                                                        });
                                            });
                                })
                )
                .then();
    }


    private Mono<Long> getCurrentBotUserId() {

        return botInfo.getCurrentBotUserId()
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Bot user not found"
                                )
                        )
                );
    }


    private Mono<Void> checkBotAccess(
            Long dialogId,
            Long botUserId
    ) {

        return participantRepository
                .existsByDialogIdAndUserId(
                        dialogId,
                        botUserId
                )
                .flatMap(exists -> {

                    if (!exists) {
                        return Mono.error(
                                new ChatHaveNoAccess(
                                        "Бот не является участником диалога"
                                )
                        );
                    }

                    return Mono.empty();
                });
    }


    private Flux<Message> findMessages(
            Long dialogId,
            Long beforeId
    ) {

        if (beforeId == null) {
            return messageRepository
                    .findTop15ByDialogIdOrderByIdDesc(
                            dialogId
                    );
        }

        return messageRepository
                .findTop15ByDialogIdAndIdLessThanOrderByIdDesc(
                        dialogId,
                        beforeId
                );
    }


    private Mono<DialogResponse> getDialogResponseForBot(
            Long dialogId,
            Long botUserId
    ) {

        return dialogRepository
                .findById(dialogId)
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Диалог не найден")
                        )
                )
                .flatMap(dialog -> {

                    if (dialog.isGroupChat()) {

                        return participantRepository
                                .findByDialogIdAndUserId(
                                        dialogId,
                                        botUserId
                                )
                                .map(participant ->
                                        new DialogResponse(
                                                dialog.getId(),
                                                dialog.getDialogName(),
                                                null,
                                                null,
                                                dialog.getCreatedAt(),
                                                true,
                                                participant.isAdmin()
                                        )
                                );
                    }

                    Long otherUserId;

                    if (DialogServiceImpl.FAVORITE_DIALOG.equals(
                            dialog.getDialogName()
                    )) {

                        otherUserId = botUserId;

                    } else if (
                            botUserId.equals(
                                    dialog.getOwnerId()
                            )
                    ) {

                        otherUserId =
                                dialog.getParticipantId();

                    } else {

                        otherUserId =
                                dialog.getOwnerId();
                    }

                    return userRepository
                            .findById(otherUserId)
                            .map(otherUser ->
                                    new DialogResponse(
                                            dialog.getId(),
                                            dialog.getDialogName(),
                                            otherUser.getId(),
                                            otherUser.getName() != null
                                                    ? otherUser.getName()
                                                    : otherUser.getEmail(),
                                            dialog.getCreatedAt(),
                                            false,
                                            true
                                    )
                            );
                });
    }


    private Mono<DialogResponse> createPrivateDialog(
            Long botUserId,
            Long otherUserId
    ) {

        return dialogRepository
                .findPrivateDialog(
                        botUserId,
                        otherUserId
                )
                .flatMap(existing ->
                        getDialogResponseForBot(
                                existing.getId(),
                                botUserId
                        )
                )
                .switchIfEmpty(
                        Mono.defer(() -> {

                            OffsetDateTime now =
                                    OffsetDateTime.now();

                            Dialog dialog =
                                    Dialog.builder()
                                            .dialogName(null)
                                            .ownerId(botUserId)
                                            .participantId(otherUserId)
                                            .groupChat(false)
                                            .createdAt(now)
                                            .updatedAt(now)
                                            .build();

                            return dialogRepository
                                    .save(dialog)
                                    .flatMap(saved ->
                                            participantRepository
                                                    .insert(
                                                            saved.getId(),
                                                            botUserId,
                                                            false,
                                                            now
                                                    )
                                                    .then(
                                                            participantRepository
                                                                    .insert(
                                                                            saved.getId(),
                                                                            otherUserId,
                                                                            false,
                                                                            now
                                                                    )
                                                    )
                                                    .then(
                                                            getDialogResponseForBot(
                                                                    saved.getId(),
                                                                    botUserId
                                                            )
                                                    )
                                    );
                        })
                );
    }


    private Mono<DialogResponse> createGroup(
            Long botUserId,
            String name,
            List<Long> participantIds
    ) {

        String normalizedName =
                name == null
                        ? ""
                        : name.trim();

        if (normalizedName.isBlank()) {
            return Mono.error(
                    new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Название группы не может быть пустым"
                    )
            );
        }

        OffsetDateTime now =
                OffsetDateTime.now();

        Dialog dialog =
                Dialog.builder()
                        .dialogName(normalizedName)
                        .ownerId(botUserId)
                        .groupChat(true)
                        .createdAt(now)
                        .updatedAt(now)
                        .build();

        return dialogRepository
                .save(dialog)
                .flatMap(saved ->

                        participantRepository
                                .insert(
                                        saved.getId(),
                                        botUserId,
                                        true,
                                        now
                                )
                                .thenMany(
                                        Flux.fromIterable(
                                                        participantIds
                                                )
                                                .concatMap(userId ->
                                                        participantRepository
                                                                .insert(
                                                                        saved.getId(),
                                                                        userId,
                                                                        false,
                                                                        now
                                                                )
                                                )
                                )
                                .then(
                                        getDialogResponseForBot(
                                                saved.getId(),
                                                botUserId
                                        )
                                )
                );
    }


    private Mono<Void> validateAvailableUsers(
            List<Long> userIds
    ) {

        return Flux.fromIterable(userIds)
                .concatMap(userId ->
                        userRepository
                                .findById(userId)
                                .switchIfEmpty(
                                        Mono.error(
                                                new ResponseStatusException(
                                                        HttpStatus.NOT_FOUND,
                                                        "Пользователь с id %s не найден"
                                                                .formatted(userId)
                                                )
                                        )
                                )
                                .flatMap(user -> {

                                    if (user.isHiddenFromDirectory()) {
                                        return Mono.error(
                                                new ResponseStatusException(
                                                        HttpStatus.FORBIDDEN,
                                                        "Пользователь %s скрыт из каталога"
                                                                .formatted(userId)
                                                )
                                        );
                                    }

                                    return Mono.empty();
                                })
                )
                .then();
    }


    private Mono<DialogListItem> createDialogListItem(
            Dialog dialog,
            Mono<Long> botUserIdMono
    ) {

        return botUserIdMono
                .flatMap(botUserId -> {

                    if (dialog.isGroupChat()) {

                        return Mono.just(
                                new DialogListItem(
                                        dialog.getId(),
                                        dialog.getDialogName(),
                                        true,
                                        null,
                                        "",
                                        null,
                                        0
                                )
                        );
                    }

                    Long otherUserId;

                    if (DialogServiceImpl.FAVORITE_DIALOG.equals(
                            dialog.getDialogName()
                    )) {

                        otherUserId = botUserId;

                    } else if (
                            botUserId.equals(dialog.getOwnerId())
                    ) {

                        otherUserId =
                                dialog.getParticipantId();

                    } else {

                        otherUserId =
                                dialog.getOwnerId();
                    }

                    return userRepository
                            .findById(otherUserId)
                            .map(user ->
                                    new DialogListItem(
                                            dialog.getId(),
                                            dialog.getDialogName(),
                                            false,
                                            user,
                                            "",
                                            dialog.getUpdatedAt(),
                                            0
                                    )
                            );
                });
    }


    private Mono<MessageResponse> buildMessageResponse(
            Message message
    ) {

        return userRepository
                .findById(message.getSenderId())
                .switchIfEmpty(
                        Mono.error(
                                new ResponseStatusException(
                                        HttpStatus.INTERNAL_SERVER_ERROR,
                                        "Sender not found"
                                )
                        )
                )
                .map(sender ->
                        MessageResponse.fromEntity(
                                message,
                                false,
                                List.of(),
                                new MessageResponse.SenderInfo(
                                        sender.getName(),
                                        sender.getEmail()
                                ),
                                List.of()
                        )
                );
    }


    private Flux<MessageResponse> enrichMessages(
            List<Message> messages
    ) {

        return Flux.fromIterable(messages)
                .concatMap(this::buildMessageResponse);
    }
}