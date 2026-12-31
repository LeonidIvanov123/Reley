import type { RefObject } from 'react';

import type {
    MessageResponse,
    MessageReactionResponse,
} from '../../../types/message';

export interface DialogResponse {
    id: number;
    dialogName: string | null;
    otherUserId: number | null;
    otherUserEmail: string | null;
    createdAt: string;
    isGroupChat: boolean;
    canEditAvatar: boolean;
}

export interface DialogHeaderProps {
    dialogId: string;
    dialogInfo: DialogResponse | null;
}

export interface MessageListProps {
    messages: MessageResponse[];
    currentUserId: number | undefined;
    availableReactions: string[];
    updatingMessages: Set<number>;
    highlightedMessageId: number | null;
    loadingOlder: boolean;
    loadingNewer: boolean;
    onReaction: (messageId: number, reaction: string) => void;
    onScroll: () => void;
    containerRef: React.RefObject<HTMLDivElement | null>;
    endRef: React.RefObject<HTMLDivElement | null>;
}

export interface MessageItemProps {
    message: MessageResponse;
    ownMessage: boolean;
    highlightedMessageId: number | null;
    availableReactions: string[];
    updating: boolean;
    onReaction: (messageId: number, reaction: string) => void;
}

export interface MessageReactionsProps {
    messageId: number;
    reactions: MessageReactionResponse[];
    availableReactions: string[];
    updating: boolean;
    onReaction: (messageId: number, reaction: string) => void;
}


export interface MessageInputProps {
    content: string;
    sending: boolean;
    error: string;

    textareaRef: RefObject<HTMLTextAreaElement | null>;

    selectedAttachments: DialogAttachment[];
    filteredAttachments: DialogAttachment[];

    attachmentPickerOpen: boolean;
    attachmentSearch: string;
    attachmentsLoading: boolean;
    uploadingAttachments: boolean;
    attachmentError: string;

    onContentChange: (value: string) => void;
    onSend: () => void;

    onToggleAttachmentPicker: () => void;
    onCloseAttachmentPicker: () => void;
    onAttachmentSearchChange: (value: string) => void;

    onToggleAttachment: (attachment: DialogAttachment) => void;
    onRemoveAttachment: (attachmentId: string) => void;

    onUploadFiles: (files: FileList | null) => Promise<void>;
    onRetryLoadAttachments: () => Promise<void>;
}

export interface UseMessageReactionsResult {
    availableReactions: string[];
    updatingMessages: Set<number>;
    handleReaction: (messageId: number, reaction: string) => Promise<void>;
}

export type DialogAttachment = MessageResponse['attachments'][number];