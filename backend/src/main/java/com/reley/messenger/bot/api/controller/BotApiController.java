package com.reley.messenger.bot.api.controller;

import com.reley.messenger.bot.api.dto.BotAddParticipantRequest;
import com.reley.messenger.bot.api.dto.BotCreateDialogRequest;
import com.reley.messenger.bot.api.dto.BotMeResponse;
import com.reley.messenger.bot.api.dto.BotSendMessageRequest;
import com.reley.messenger.bot.api.dto.BotUserResponse;
import com.reley.messenger.bot.api.service.BotApiService;
import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.dto.DialogResponse;
import com.reley.messenger.message.dto.MessageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/bot")
public class BotApiController {

    private final BotApiService botApiService;

    /**
     * Информация о текущем боте.
     */
    @GetMapping("/me")
    public Mono<BotMeResponse> me() {
        return botApiService.getCurrentBot();
    }

    /**
     * Все чаты, в которых участвует бот.
     */
    @GetMapping("/dialogs")
    public Flux<DialogListItem> getDialogs() {
        return botApiService.getDialogs();
    }

    /**
     * Информация о конкретном чате.
     */
    @GetMapping("/dialogs/{dialogId}")
    public Mono<DialogResponse> getDialog(@PathVariable Long dialogId) {
        return botApiService.getDialog(dialogId);
    }

    /**
     * Сообщения чата.
     *
     * beforeId используется для постраничной загрузки старых сообщений.
     */
    @GetMapping("/dialogs/{dialogId}/messages")
    public Flux<MessageResponse> getMessages(
            @PathVariable Long dialogId,
            @RequestParam(required = false) Long beforeId) {
        return botApiService.getMessages(dialogId, beforeId);
    }

    /**
     * Отправить сообщение от имени бота.
     */
    @PostMapping("/dialogs/{dialogId}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<MessageResponse> sendMessage(
            @PathVariable Long dialogId,
            @RequestBody BotSendMessageRequest request
    ) {
        return botApiService.sendMessage(dialogId, request);
    }

    /**
     * Создать личный чат или группу.
     */
    @PostMapping("/dialogs")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<DialogResponse> createDialog(@RequestBody BotCreateDialogRequest request) {
        return botApiService.createDialog(request);
    }

    /**
     * Пользователи, которых бот может добавить в чат.
     */
    @GetMapping("/users")
    public Flux<BotUserResponse> getAvailableUsers(
            @RequestParam(required = false) String filter,
            @RequestParam(defaultValue = "50") int limit,
            @RequestParam(defaultValue = "0") int offset
    ) {
        int MAX_LIMIT = 100;

        return botApiService.getAvailableUsers(
                filter,
                Math.min(Math.max(limit, 1), MAX_LIMIT),
                Math.max(offset, 0));
    }

    /**
     * Информация о пользователе.
     */
    @GetMapping("/users/{userId}")
    public Mono<BotUserResponse> getUser(@PathVariable Long userId) {
        return botApiService.getUser(userId);
    }

    /**
     * Добавить пользователя в чат.
     */
    @PostMapping("/dialogs/{dialogId}/participants")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> addParticipant(
            @PathVariable Long dialogId,
            @RequestBody BotAddParticipantRequest request
    ) {
        return botApiService.addParticipant(dialogId, request);
    }
}