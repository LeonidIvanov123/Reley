package com.reley.messenger.websocket.event;

public record UserTypingEvent(
        Long userId,
        String userName
) {
}
