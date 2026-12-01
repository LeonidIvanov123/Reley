package com.reley.messenger.exception;

import java.util.Map;

public class PasswordResetPasswordNotMatchException extends GlobalException {

    public PasswordResetPasswordNotMatchException(String token) {
        super(
                "Пароли не совпадают",
                "reset-password",
                Map.of("token", token)
        );
    }
}
