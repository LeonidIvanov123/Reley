package com.reley.messenger.dialog.service;

import com.reley.messenger.dialog.entity.DialogPinnedMessage;
import com.reley.messenger.dialog.repository.DialogPinnedMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;

@Service
@RequiredArgsConstructor
public class DialogPinnedMessageService {

    private final DialogPinnedMessageRepository repository;

    public Mono<DialogPinnedMessage> pin(
            Long dialogId,
            Long messageId,
            Long userId
    ) {
        return repository.findByDialogIdAndMessageId(dialogId, messageId)
                .switchIfEmpty(
                        repository.insertPinnedMessage(dialogId, messageId, userId)
                                .then(
                                        repository.findByDialogIdAndMessageId(dialogId, messageId)
                                )
                );
    }

    public Mono<Void> unpin(Long dialogId, Long messageId) {
        return repository.deleteByDialogIdAndMessageId(
                dialogId,
                messageId
        );
    }

    public Flux<DialogPinnedMessage> getPinnedMessages(Long dialogId) {
        return repository.findAllByDialogIdOrderByCreatedAtDesc(dialogId);
    }

    public Mono<Boolean> isPinned(Long dialogId, Long messageId) {
        return repository.existsByDialogIdAndMessageId(
                dialogId,
                messageId
        );
    }
}
