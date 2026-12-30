package com.reley.messenger.user.registration.controller.rest;

import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.exception.PasswordNotMatchException;
import com.reley.messenger.exception.RestApiController;
import com.reley.messenger.user.registration.dto.RegisterRequest;
import com.reley.messenger.user.registration.dto.SetPasswordRequest;
import com.reley.messenger.user.registration.service.EmailRegistrationService;
import com.reley.messenger.user.registration.service.RegistrationRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

@RestApiController
@RequestMapping("/rest-api/registration")
@RequiredArgsConstructor
public class RegistrationRestController {

    private final EmailRegistrationService registrationService;
    private final RegistrationRequestService registrationRequestService;
    private final ReleyProperties releyProperties;

    /**
     * Получение конфигурации регистрации.
     */
    @GetMapping("/config")
    public Mono<RegistrationConfigResponse> getConfig() {
        return Mono.just(new RegistrationConfigResponse(
                Boolean.TRUE.equals(releyProperties.getIsOpenedRegistration())
        ));
    }

    /**
     * Отправка заявки на регистрацию.
     * Доступно только при закрытой регистрации.
     */
    @PostMapping("/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> createRequest(@RequestBody EmailRequest request) {

        if (isOpenedRegistration()) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Регистрация открыта. Отправка заявки не требуется."
            ));
        }

        return registrationRequestService.createRequest(request.email());
    }

    /**
     * Отправка кода подтверждения.
     * Доступно только при открытой регистрации.
     */
    @PostMapping("/code")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> sendCode(@RequestBody EmailRequest request) {

        if (!isOpenedRegistration()) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Регистрация закрыта."
            ));
        }

        return registrationService.sendVerificationCode(request.email());
    }

    /**
     * Проверка кода подтверждения.
     * Используется как при открытой, так и при закрытой регистрации.
     */
    @PostMapping("/verify")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> verifyCode(@RequestBody RegisterRequest request) {
        return registrationService.verifyCode(
                request.email(),
                request.code()
        );
    }

    /**
     * Установка пароля после подтверждения email.
     */
    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> setPassword(@RequestBody SetPasswordRequest request) {

        if (!request.password().equals(request.passwordConfirmation())) {
            return Mono.error(new PasswordNotMatchException(request.email()));
        }

        return registrationService.setPassword(
                request.email(),
                request.password()
        );
    }

    private boolean isOpenedRegistration() {
        return Boolean.TRUE.equals(releyProperties.getIsOpenedRegistration());
    }

    public record RegistrationConfigResponse(
            boolean openedRegistration
    ) {}

    public record EmailRequest(
            String email
    ) {}
}