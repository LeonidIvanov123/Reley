package com.reley.messenger.websocket.event;

public enum WebSocketEventType {

    NEW_MESSAGE,
    MESSAGE_READ,
    MESSAGE_DELETED,
    MESSAGE_EDITED,
    DIALOG_UPDATED,
    MESSAGE_REACTION_CHANGED,
    USER_ONLINE,
    USER_OFFLINE,

    // Клиент -> сервер
    TYPING,
    STOP_TYPING,
    // Сервер -> клиенты
    USER_TYPING,
    USER_STOP_TYPING;

    @Override
    public String toString() {
        return this.name();
    }
}
