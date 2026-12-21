package com.reley.messenger.notification.service;

import com.reley.messenger.email.EmailService;
import com.reley.messenger.notification.dto.EmailNotificationItem;
import com.reley.messenger.notification.dto.EmailNotificationMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;
import reactor.core.publisher.Flux;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationSenderService {

    private static final int BATCH_SIZE = 10;

    private final EmailNotificationService emailNotificationService;
    private final EmailService emailService;

    @Value("${reley.registration.base-url}")
    private String baseUrl;

    private final AtomicBoolean running = new AtomicBoolean(false);

    @Scheduled(fixedDelay = 90_000, scheduler = "taskScheduler")
    public void sendNotifications() {

        if (!running.compareAndSet(false, true)) {

            log.debug("Отправка email notifications уже выполняется.");

            return;
        }

        emailNotificationService
                .findUnsentItems()
                .groupBy(EmailNotificationItem::userId)
                .flatMap(group ->
                        group
                                .buffer(BATCH_SIZE)
                                .concatMap(this::sendBatch)
                )
                .then()
                .doOnError(error ->
                        log.error("Ошибка отправки email notifications", error)
                )
                .doFinally(signal -> running.set(false))
                .subscribe();
    }

    private reactor.core.publisher.Mono<Void> sendBatch(
            List<EmailNotificationItem> items
    ) {

        if (items.isEmpty()) {
            return reactor.core.publisher.Mono.empty();
        }

        EmailNotificationItem first = items.getFirst();

        List<EmailNotificationMessage> messages =
                items.stream()
                        .map(this::toEmailMessage)
                        .toList();

        return emailService
                .sendNewMessagesEmail(first.email(), messages)
                .then(
                        Flux.fromIterable(items)
                                .concatMap(item ->
                                        emailNotificationService
                                                .markAsSent(item.notificationId())
                                )
                                .then()
                )
                .doOnSuccess(ignored ->
                        log.debug(
                                "Отправлено email уведомление: userId={}, email={}, messages={}",
                                first.userId(),
                                first.email(),
                                items.size()
                        )
                );
    }

    private EmailNotificationMessage toEmailMessage(
            EmailNotificationItem item
    ) {

        String senderName =
                item.senderName() != null
                        && !item.senderName().isBlank()
                        ? item.senderName()
                        : item.senderEmail();

        return new EmailNotificationMessage(
                item.dialogName(),
                senderName,
                item.content(),
                item.createdAt()
                        .format(
                                DateTimeFormatter.ofPattern(
                                        "dd.MM.yyyy HH:mm"
                                )
                        ),
                buildDialogUrl(item.dialogId())
        );
    }

    private String buildDialogUrl(
            Long dialogId
    ) {

        return UriComponentsBuilder
                .fromUriString(baseUrl)
                .path("/dialogs/{dialogId}")
                .buildAndExpand(dialogId)
                .encode()
                .toUriString();
    }
}
