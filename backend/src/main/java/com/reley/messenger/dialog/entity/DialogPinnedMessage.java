package com.reley.messenger.dialog.entity;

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
@Table("dialog_pinned_messages")
public class DialogPinnedMessage {

    @Id
    private Long id;

    @Column("dialog_id")
    private Long dialogId;

    @Column("message_id")
    private Long messageId;

    @Column("pinned_by")
    private Long pinnedBy;

    @Column("created_at")
    private OffsetDateTime createdAt;
}
