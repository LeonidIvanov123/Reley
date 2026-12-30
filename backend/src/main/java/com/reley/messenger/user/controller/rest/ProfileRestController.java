package com.reley.messenger.user.controller.rest;

import com.reley.messenger.exception.RestApiController;
import com.reley.messenger.user.dto.ProfileResponse;
import com.reley.messenger.user.dto.UpdateProfileRequest;
import com.reley.messenger.user.dto.UserResponse;
import com.reley.messenger.user.repository.UserRepository;
import com.reley.messenger.user.service.HydrateUserInfoApi;
import com.reley.messenger.user.service.UserService;
import com.reley.messenger.websocket.ReleyWebSocketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

@RestApiController
@RequestMapping("/rest-api")
@RequiredArgsConstructor
public class ProfileRestController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final HydrateUserInfoApi userServiceInfo;
    private final ReleyWebSocketService webSocketService;

    /**
     * Получение собственного профиля.
     */
    @GetMapping("/profile")
    public Mono<ProfileResponse> profile() {
        return userServiceInfo.getCurrentUserId()
                .flatMap(userRepository::findById)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Пользователь не найден"
                        )
                ))
                .map(user -> ProfileResponse.from(
                        user,
                        webSocketService.isOnline(user.getId()),
                        true
                ));
    }

    /**
     * Обновление собственного профиля.
     */
    @PutMapping("/profile")
    public Mono<UserResponse> updateProfile(
            @RequestBody UpdateProfileRequest request
    ) {
        return userService.updateProfile(request);
    }

    /**
     * Получение профиля другого пользователя.
     */
    @GetMapping("/users/{userId}")
    public Mono<ProfileResponse> userProfile(
            @PathVariable Long userId
    ) {
        return userRepository.findById(userId)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Пользователь не найден"
                        )
                ))
                .map(user -> ProfileResponse.from(
                        user,
                        webSocketService.isOnline(user.getId()),
                        false
                ));
    }

    /**
     * Загрузка аватара.
     */
    @PostMapping(
            value = "/profile/avatar",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> updateAvatar(
            @RequestPart("avatar") FilePart avatar
    ) {
        return userService.updateAvatar(avatar);
    }

    /**
     * Удаление аватара.
     */
    @DeleteMapping("/profile/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> deleteAvatar() {
        return userService.deleteAvatar();
    }
}