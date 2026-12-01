package com.reley.messenger.user.registration.dto;

public record ResetPasswordRequest(
        String token,
        String password,
        String passwordConfirmation
) {
}
