package com.reley.messenger.message.service;

import com.reley.messenger.message.dto.MessageResponse;
import com.reley.messenger.message.dto.SendMessageRequest;
import com.reley.messenger.message.entity.Message;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

public interface MessageService {

    Flux<MessageResponse> getMessages(Long dialogId, Long beforeId);

    Mono<MessageResponse> sendMessage(Long dialogId, SendMessageRequest request);

    Mono<MessageResponse> deleteMessage(Long dialogId, Long messageId);

    Mono<MessageResponse> editMessage(Long dialogId, Long messageId, String content);

    Flux<MessageResponse> searchMessages(Long dialogId, String query, int limit, int offset);

    Flux<MessageResponse> getMessageContext(Long dialogId, Long messageId, int before, int after);

    Flux<MessageResponse> getMessagesAfter(Long dialogId, Long afterId);

    Mono<MessageResponse> forwardMessage(Long dialogId, Long messageId, Long targetDialogId);

}