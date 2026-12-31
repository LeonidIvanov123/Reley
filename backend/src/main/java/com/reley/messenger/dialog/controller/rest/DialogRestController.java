
package com.reley.messenger.dialog.controller.rest;

import com.reley.messenger.dialog.dto.AddDialogParticipantRequest;
import com.reley.messenger.dialog.dto.CreateDialogRequest;
import com.reley.messenger.dialog.dto.CreateGroupRequest;
import com.reley.messenger.dialog.dto.DialogListItem;
import com.reley.messenger.dialog.dto.DialogResponse;
import com.reley.messenger.dialog.dto.GroupInviteResponse;
import com.reley.messenger.dialog.dto.GroupSettingsResponse;
import com.reley.messenger.dialog.dto.UpdateGroupRequest;
import com.reley.messenger.dialog.service.DialogDeletionService;
import com.reley.messenger.dialog.service.DialogService;
import com.reley.messenger.exception.RestApiController;
import com.reley.messenger.user.dto.UserDirectoryResponse;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import com.reley.messenger.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.List;

@RestApiController
@RequestMapping("/rest-api/dialogs")
@RequiredArgsConstructor
public class DialogRestController {

    private final UserService userService;
    private final HydrateUserInfoApi userInfo;
    private final DialogService dialogService;
    private final DialogDeletionService dialogDeletionService;

    /**
     * Получение списка своих диалогов.
     */
    @GetMapping
    public Mono<List<DialogListItem>> getMyDialogs() {
        return dialogService.getMyDialogs()
                .collectList();
    }

    /**
     * Получение списка пользователей для создания диалога.
     */
    @GetMapping("/directory")
    public Mono<List<UserDirectoryResponse>> getDirectoryUsers() {
        return userService.getDirectoryUsers()
                .collectList();
    }

    /**
     * Получение информации о конкретном диалоге.
     */
    @GetMapping("/{dialogId}")
    public Mono<DialogResponse> getDialog(
            @PathVariable Long dialogId
    ) {
        return dialogService.getDialogResponse(dialogId);
    }

    /**
     * Создание диалога по email пользователя.
     */
    @PostMapping
    public Mono<DialogResponse> createDialog(
            @RequestBody CreateDialogRequest request
    ) {
        return userService.findByEmail(request.email())
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Пользователь с email %s не найден"
                                        .formatted(request.email())
                        )
                ))
                .flatMap(user ->
                        dialogService.createDialog(user.getId())
                );
    }

    /**
     * Поиск существующего или создание личного диалога.
     */
    @PostMapping("/with/{userId}")
    public Mono<DialogResponse> openDialogWithUser(
            @PathVariable Long userId
    ) {
        return userInfo.getCurrentUserId()
                .flatMap(currentUserId ->
                        dialogService.findOrCreatePrivateDialog(
                                currentUserId,
                                userId
                        )
                );
    }

    /**
     * Открытие или создание диалога.
     * Для собственного userId сервис создаёт избранное.
     */
    @PostMapping("/open/{userId}")
    public Mono<DialogResponse> openDialog(
            @PathVariable Long userId
    ) {
        return dialogService.createDialog(userId);
    }

    /**
     * Создание группы.
     */
    @PostMapping("/groups")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<DialogResponse> createGroup(
            @RequestBody CreateGroupRequest request
    ) {
        return dialogService.createGroup(request.name());
    }

    /**
     * Получение настроек группы.
     */
    @GetMapping("/{dialogId}/settings")
    public Mono<GroupSettingsResponse> getGroupSettings(
            @PathVariable Long dialogId
    ) {
        return dialogService.getGroupSettings(dialogId);
    }

    /**
     * Обновление настроек группы.
     */
    @PutMapping("/{dialogId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> updateGroup(
            @PathVariable Long dialogId,
            @RequestBody UpdateGroupRequest request
    ) {
        return dialogService.updateGroup(
                dialogId,
                request.name(),
                request.isPublic(),
                request.dialogLink()
        );
    }

    /**
     * Добавление участника.
     */
    @PostMapping("/{dialogId}/participants")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> addParticipant(
            @PathVariable Long dialogId,
            @RequestBody AddDialogParticipantRequest request
    ) {
        return dialogService.addParticipant(
                dialogId,
                request.userId()
        );
    }

    /**
     * Удаление участника.
     */
    @DeleteMapping("/{dialogId}/participants/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> removeParticipant(
            @PathVariable Long dialogId,
            @PathVariable Long userId
    ) {
        return dialogService.removeParticipant(
                dialogId,
                userId
        );
    }

    /**
     * Назначение администратора.
     */
    @PostMapping("/{dialogId}/participants/{userId}/admin")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> makeAdmin(
            @PathVariable Long dialogId,
            @PathVariable Long userId
    ) {
        return dialogService.makeAdmin(
                dialogId,
                userId
        );
    }

    /**
     * Снятие прав администратора.
     */
    @DeleteMapping("/{dialogId}/participants/{userId}/admin")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> removeAdmin(
            @PathVariable Long dialogId,
            @PathVariable Long userId
    ) {
        return dialogService.removeAdmin(
                dialogId,
                userId
        );
    }

    /**
     * Выход из группы.
     */
    @PostMapping("/{dialogId}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> leaveGroup(
            @PathVariable Long dialogId
    ) {
        return dialogService.leaveGroup(dialogId);
    }

    /**
     * Удаление группы.
     */
    @DeleteMapping("/{dialogId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@dialogAccess.canAccess(#dialogId, authentication)")
    public Mono<Void> deleteGroup(
            @PathVariable Long dialogId
    ) {
        return dialogDeletionService.deleteGroup(dialogId);
    }

    @GetMapping("/groups/link/{link}")
    public Mono<GroupInviteResponse> getGroupByLink(
            @PathVariable String link
    ) {
        return dialogService.getGroupByLink(link);
    }

    @PostMapping("/groups/link/{link}/join")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Long> joinGroup(
            @PathVariable String link
    ) {
        return dialogService.joinGroup(link);
    }

    @PostMapping("/{dialogId}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> markAsRead(
            @PathVariable Long dialogId
    ) {
        return userInfo.getCurrentUserId()
                .flatMap(userId -> dialogService.markAsRead(dialogId, userId));
    }
}
