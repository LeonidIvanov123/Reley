package com.reley.messenger.email;

import com.reley.messenger.notification.dto.EmailNotificationMessage;
import reactor.core.publisher.Mono;

import java.util.List;

public interface EmailService {

    Mono<Void> sendVerificationCode(String email, String code, String codeTtlText);

    Mono<Void> sendPasswordResetEmail(String email, String token, String tokenTtlText);

    Mono<Void> sendNewMessagesEmail(String email, List<EmailNotificationMessage> messages);

}
