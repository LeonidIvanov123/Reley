package com.reley.messenger.exception;

import java.util.Map;

public class PasswordResetEmailNotFoundException extends GlobalException {

    public PasswordResetEmailNotFoundException(String email) {
        super(
                "Пользователь с таким email '%s' не найден".formatted(email),
                "forgot-password",
                Map.of("email", email)
        );
    }

}
