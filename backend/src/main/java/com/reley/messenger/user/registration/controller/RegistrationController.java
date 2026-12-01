package com.reley.messenger.user.registration.controller;

import com.reley.messenger.exception.PasswordNotMatchException;
import com.reley.messenger.exception.PasswordResetEmailNotFoundException;
import com.reley.messenger.exception.PasswordResetPasswordNotMatchException;
import com.reley.messenger.user.registration.dto.ForgotPasswordRequest;
import com.reley.messenger.user.registration.dto.RegisterRequest;
import com.reley.messenger.user.registration.dto.ResetPasswordRequest;
import com.reley.messenger.user.registration.dto.SetPasswordRequest;
import com.reley.messenger.user.registration.service.EmailRegistrationService;
import com.reley.messenger.user.registration.service.PasswordResetService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import reactor.core.publisher.Mono;

@Controller
@RequiredArgsConstructor
public class RegistrationController {

    private final EmailRegistrationService registrationService;
    private final PasswordResetService passwordResetService;

    @GetMapping("/register")
    public Mono<String> register(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Boolean codeSent,
            @RequestParam(required = false) Boolean verified,
            Model model) {

        model.addAttribute("email", email);
        model.addAttribute("codeSent", Boolean.TRUE.equals(codeSent));
        model.addAttribute("verified", Boolean.TRUE.equals(verified));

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

        return registrationService
                .verifyCode(email, code)
                .thenReturn("redirect:/register?verified=true&email=" + email);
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
    public Mono<String> forgotPassword() {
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
                                new IllegalArgumentException(
                                        "Недействительная или просроченная ссылка"
                                )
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

    @PostMapping("/reset-password")
    public Mono<String> resetPassword(
            @ModelAttribute ResetPasswordRequest request
    ) {
        if (!request.password().equals(request.passwordConfirmation())) {
            return Mono.error(
                    new PasswordResetPasswordNotMatchException(
                            request.token()
                    )
            );
        }

        return passwordResetService
                .resetPassword(
                        request.token(),
                        request.password()
                )
                .thenReturn("redirect:/login?passwordReset=true");
    }

}
