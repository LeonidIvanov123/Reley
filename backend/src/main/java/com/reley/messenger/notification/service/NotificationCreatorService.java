package com.reley.messenger.notification.service;

import com.reley.messenger.message.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationCreatorService {

    private final MessageRepository messageRepository;
    private final EmailNotificationService emailNotificationService;

    @Scheduled(fixedDelay = 60_000, scheduler = "taskScheduler")
    public void createNotifications() {

        messageRepository
                .findNotificationCandidates()
                .flatMap(candidate ->
                        emailNotificationService.create(
                                candidate.userId(),
                                candidate.dialogId(),
                                candidate.messageId()
                        )
                )
                .then()
                .subscribe(
                        null,
                        error -> log.error("Ошибка создания email notifications", error
                        )
                );
    }

}
