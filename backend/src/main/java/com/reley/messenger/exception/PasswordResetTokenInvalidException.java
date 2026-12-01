package com.reley.messenger.exception;

public class PasswordResetTokenInvalidException extends GlobalException {

    public PasswordResetTokenInvalidException() {
        super(
                "Недействительная или просроченная ссылка",
                "password-reset-invalid"
        );
    }
}
