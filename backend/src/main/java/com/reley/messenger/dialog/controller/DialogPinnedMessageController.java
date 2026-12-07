package com.reley.messenger.dialog.controller;

import com.reley.messenger.dialog.dto.DialogPinnedMessageResponse;
import com.reley.messenger.dialog.entity.DialogPinnedMessage;
import com.reley.messenger.dialog.service.DialogPinnedMessageService;
import com.reley.messenger.message.service.MessageReaderService;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/dialogs/{dialogId}/pinned-messages")
public class DialogPinnedMessageController {

    private final DialogPinnedMessageService dialogPinnedMessageService;
    private final MessageReaderService messageReaderService;
    private final HydrateUserInfoApi userInfoApi;

    @GetMapping
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Flux<DialogPinnedMessageResponse> getPinnedMessages(
            @PathVariable Long dialogId
    ) {
        return dialogPinnedMessageService.getPinnedMessages(dialogId)
                .flatMap(this::toResponse);
    }

    @PostMapping("/{messageId}")
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Mono<DialogPinnedMessageResponse> pinMessage(
            @PathVariable Long dialogId,
            @PathVariable Long messageId
    ) {
        return userInfoApi.getCurrentUser()
                .flatMap(userInfo ->
                        dialogPinnedMessageService.pin(
                                dialogId,
                                messageId,
                                userInfo.userId()
                        )
                )
                .flatMap(this::toResponse);
    }

    @DeleteMapping("/{messageId}")
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Mono<Void> unpinMessage(
            @PathVariable Long dialogId,
            @PathVariable Long messageId
    ) {
        return dialogPinnedMessageService.unpin(
                dialogId,
                messageId
        );
    }

    private Mono<DialogPinnedMessageResponse> toResponse(DialogPinnedMessage pinnedMessage) {
        DialogPinnedMessageResponse response =
                DialogPinnedMessageResponse.fromEntity(pinnedMessage);

        return messageReaderService.findByDialogIdAndMessageId(
                        pinnedMessage.getDialogId(),
                        pinnedMessage.getMessageId()
                )
                .map(message ->
                        DialogPinnedMessageResponse.enrichMessage(
                                response,
                                message.getContent(),
                                message.getCreatedAt()
                        )
                )
                .switchIfEmpty(Mono.just(response));
    }
}