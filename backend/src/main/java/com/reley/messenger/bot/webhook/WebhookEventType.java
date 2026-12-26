package com.reley.messenger.bot.webhook;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum WebhookEventType {

    MESSAGE_CREATED("Новое сообщение"),
    MESSAGE_EDITED("Сообщение отредактировано"),
    MESSAGE_DELETED("Сообщение удалено"),
    MESSAGE_READ("Сообщение прочитано"),
    MESSAGE_REACTION_CHANGED("Изменение реакции"),
    DIALOG_UPDATED("Изменение диалога");

    private final String description;
}
