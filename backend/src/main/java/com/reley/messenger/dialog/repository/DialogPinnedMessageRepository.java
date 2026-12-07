package com.reley.messenger.dialog.repository;

import com.reley.messenger.dialog.entity.DialogPinnedMessage;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface DialogPinnedMessageRepository extends ReactiveCrudRepository<DialogPinnedMessage, Long> {

    @Modifying
    @Query("""
            INSERT INTO dialog_pinned_messages (
                dialog_id,
                message_id,
                pinned_by,
                created_at
            )
            VALUES (
                :dialogId,
                :messageId,
                :pinnedBy,
                CURRENT_TIMESTAMP
            )
            """)
    Mono<Integer> insertPinnedMessage(
            Long dialogId,
            Long messageId,
            Long pinnedBy
    );

    Flux<DialogPinnedMessage> findAllByDialogIdOrderByCreatedAtDesc(Long dialogId);

    Mono<DialogPinnedMessage> findByDialogIdAndMessageId(Long dialogId, Long messageId);

    Mono<Void> deleteByDialogIdAndMessageId(Long dialogId, Long messageId);

    Mono<Boolean> existsByDialogIdAndMessageId(Long dialogId, Long messageId);

}
