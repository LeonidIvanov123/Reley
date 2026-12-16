package com.reley.messenger.message.dto;

public record ForwardMessageRequest(
        Long targetDialogId
) {
}
