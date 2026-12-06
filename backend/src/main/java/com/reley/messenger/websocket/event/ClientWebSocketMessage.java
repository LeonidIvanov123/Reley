package com.reley.messenger.websocket.event;

public record ClientWebSocketMessage(
        WebSocketEventType type,
        Long dialogId
) {
}