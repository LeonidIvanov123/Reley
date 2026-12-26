package com.reley.messenger.user.registration.controller;

import com.reley.messenger.configuration.ReleyProperties;
import com.reley.messenger.exception.PasswordNotMatchException;
import com.reley.messenger.exception.PasswordResetEmailNotFoundException;
import com.reley.messenger.exception.PasswordResetPasswordNotMatchException;
import com.reley.messenger.exception.PasswordResetTokenInvalidException;
import com.reley.messenger.user.registration.dto.ForgotPasswordRequest;
import com.reley.messenger.user.registration.dto.RegisterRequest;
import com.reley.messenger.user.registration.dto.ResetPasswordRequest;
import com.reley.messenger.user.registration.dto.SetPasswordRequest;
import com.reley.messenger.user.registration.service.EmailRegistrationService;
import com.reley.messenger.user.registration.service.PasswordResetService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import reactor.core.publisher.Mono;

import java.net.URI;
import java.util.Optional;

@Controller
@RequiredArgsConstructor
public class RegistrationController {

    private final EmailRegistrationService registrationService;
    private final PasswordResetService passwordResetService;
    private final ReleyProperties releyProperties;

    @GetMapping("/register")
    public Mono<String> register(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) Boolean codeSent,
            @RequestParam(required = false) Boolean verified,
            @RequestParam(required = false) Boolean requestSent,
            Model model) {

        boolean openedRegistration =
                Boolean.TRUE.equals(releyProperties.getIsOpenedRegistration());

        boolean codeSentValue =
                Boolean.TRUE.equals(codeSent);

        boolean verifiedValue =
                Boolean.TRUE.equals(verified);

        boolean requestSentValue =
                Boolean.TRUE.equals(requestSent);

        boolean showRegistrationForm =
                !codeSentValue && !verifiedValue && !requestSentValue;

        boolean showRequestSent =
                !openedRegistration
                        && requestSentValue
                        && !codeSentValue
                        && !verifiedValue;

        model.addAttribute("email", email);
        model.addAttribute("code", code);
        model.addAttribute("codeSent", codeSentValue);
        model.addAttribute("verified", verifiedValue);
        model.addAttribute("requestSent", requestSentValue);
        model.addAttribute("isOpenedRegistration", openedRegistration);
        model.addAttribute("showRequestSent", showRequestSent);
        model.addAttribute("showRegistrationForm", showRegistrationForm);

        return Mono.just("register");
    }

    @PostMapping("/register/code")
    public Mono<String> sendCode(
            @ModelAttribute RegisterRequest request) {

        return registrationService
                .sendVerificationCode(request.email())
                .thenReturn("redirect:/register?codeSent=true&email=" + request.email());
    }

    @PostMapping("/register/verify")
    public Mono<String> verifyCode(
            @ModelAttribute RegisterRequest request) {

        return registrationService
                .verifyCode(request.email(), request.code())
                .thenReturn("redirect:/register?verified=true&email=" + request.email());
    }

    @GetMapping("/register/verify")
    public Mono<String> verifyByLink(
            @RequestParam String email,
            @RequestParam String code) {

        return Mono.just(
                "redirect:/register?codeSent=true"
                        + "&email=" + email
                        + "&code=" + code
        );
    }

    @PostMapping("/register/password")
    public Mono<String> setPassword(
            @ModelAttribute SetPasswordRequest request
    ) {
        if (!request.password().equals(
                request.passwordConfirmation()
        )) {
            return Mono.error(new PasswordNotMatchException(request.email()));
        }

        return registrationService
                .setPassword(request.email(), request.password())
                .thenReturn("redirect:/login");
    }

    @GetMapping("/forgot-password")
    public Mono<String> forgotPassword(@RequestParam(required = false) Boolean sent, Model model) {
        model.addAttribute("sent", Boolean.TRUE.equals(sent));

        return Mono.just("forgot-password");
    }

    @PostMapping("/forgot-password")
    public Mono<String> requestPasswordReset(
            @ModelAttribute ForgotPasswordRequest request
    ) {
        return passwordResetService
                .requestPasswordReset(request.email())
                .thenReturn("redirect:/forgot-password?sent=true");
    }

    @GetMapping("/reset-password")
    public Mono<String> resetPassword(
            @RequestParam String token,
            Model model
    ) {

        return passwordResetService
                .validateToken(token)
                .switchIfEmpty(
                        Mono.error(
                                new PasswordResetTokenInvalidException()
                        )
                )
                .map(userId -> {

                    model.addAttribute(
                            "token",
                            token
                    );

                    return "reset-password";
                });
    }

    @ResponseBody
    @PostMapping("/reset-password")
    public Mono<Boolean> resetPassword(
            @ModelAttribute ResetPasswordRequest request
    ) {
        return Mono.defer(() -> {

            if (!request.password().equals(
                    request.passwordConfirmation()
            )) {
                return Mono.just(false);
            }

            return passwordResetService
                    .resetPassword(
                            request.token(),
                            request.password()
                    )
                    .thenReturn(true)
                    .onErrorReturn(false);
        });
    }

}
