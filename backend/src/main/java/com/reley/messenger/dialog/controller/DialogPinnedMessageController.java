package com.reley.messenger.dialog.controller;

import com.reley.messenger.dialog.entity.DialogPinnedMessage;
import com.reley.messenger.dialog.service.DialogPinnedMessageService;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/dialogs/{dialogId}/pinned-messages")
public class DialogPinnedMessageController {

    private final DialogPinnedMessageService dialogPinnedMessageService;
    private final HydrateUserInfoApi userInfoApi;

    @GetMapping
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Flux<DialogPinnedMessage> getPinnedMessages(@PathVariable Long dialogId) {
        return dialogPinnedMessageService.getPinnedMessages(dialogId);
    }

    @PostMapping("/{messageId}")
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Mono<DialogPinnedMessage> pinMessage(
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
                );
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
}