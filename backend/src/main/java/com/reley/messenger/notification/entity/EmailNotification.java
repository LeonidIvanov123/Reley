package com.reley.messenger.notification.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("email_notifications")
public class EmailNotification {

    @Id
    private Long id;

    @Column("user_id")
    private Long userId;

    @Column("dialog_id")
    private Long dialogId;

    @Column("message_id")
    private Long messageId;

    @Column("created_at")
    private OffsetDateTime createdAt;

    @Column("sent_at")
    private OffsetDateTime sentAt;
}
