package com.reley.messenger.bot.api.service;

import com.reley.messenger.bot.api.dto.BotAddParticipantRequest;
import com.reley.messenger.bot.api.dto.BotCreateDialogRequest;
import com.reley.messenger.bot.api.dto.BotMeResponse;
import com.reley.messenger.bot.api.dto.BotSendMessageRequest;
import com.reley.messenger.bot.api.dto.BotUserResponse;
import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.dto.DialogResponse;
import com.reley.messenger.message.dto.MessageResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface BotApiService {

    /**
     * Информация о текущем боте.
     */
    Mono<BotMeResponse> getCurrentBot();

    /**
     * Все диалоги, в которых участвует бот.
     */
    Flux<DialogListItem> getDialogs();

    /**
     * Информация о конкретном диалоге.
     * Доступен только если бот является участником.
     */
    Mono<DialogResponse> getDialog(Long dialogId);

    /**
     * Сообщения конкретного диалога.
     * Доступен только если бот является участником.
     */
    Flux<MessageResponse> getMessages(Long dialogId, Long beforeId);

    /**
     * Отправить сообщение от имени бота.
     */
    Mono<MessageResponse> sendMessage(Long dialogId, BotSendMessageRequest request);

    /**
     * Создать личный чат или группу.
     */
    Mono<DialogResponse> createDialog(BotCreateDialogRequest request);

    /**
     * Получить список пользователей, которых бот может добавить.
     */
    Flux<BotUserResponse> getAvailableUsers(String filter, int limit, int offset);

    /**
     * Получить информацию о конкретном пользователе.
     */
    Mono<BotUserResponse> getUser(Long userId);

    /**
     * Добавить пользователя в диалог.
     */
    Mono<Void> addParticipant(Long dialogId, BotAddParticipantRequest request);
}