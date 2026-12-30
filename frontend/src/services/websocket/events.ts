export type WebSocketEventType =
    | 'NEW_MESSAGE'
    | 'MESSAGE_READ'
    | 'MESSAGE_DELETED'
    | 'MESSAGE_EDITED'
    | 'DIALOG_UPDATED'
    | 'MESSAGE_REACTION_CHANGED'
    | 'USER_ONLINE'
    | 'USER_OFFLINE'
    | 'USER_TYPING'
    | 'USER_STOP_TYPING';

export interface WebSocketEvent<T = unknown> {
    type: WebSocketEventType;
    dialogId: number;
    payload: T;
}

// NEW_MESSAGE

export interface NewMessageEvent {
    id: number;
    dialogId: number;
    senderId: number;
    senderName: string | null;
    senderEmail: string | null;
    content: string | null;
    createdAt: string;
    attachments: AttachmentResponse[];
    replyTo: ReplyMessageResponse | null;
}

export interface AttachmentResponse {
    id: string;
    fileUuid: string;
    fileName: string;
    extension: string;
    contentType: string;
    size: number;
    downloadUrl: string;
    createdBy: number;
    savedToMyFiles: boolean;
    havePreview: boolean;
}

export interface ReplyMessageResponse {
    id: number;
    senderId: number;
    senderName: string | null;
    content: string | null;
    createdAt: string;
    deleted: boolean;
}

// DIALOG_UPDATED

export interface DialogUpdatedEvent {
    dialogId: number;
    dialogName: string | null;
    groupChat: boolean;
    lastMessagePreview: string;
    unreadCount: number;
    lastMessageAt: string | null;
}

// MESSAGE_EDITED

export interface MessageEditedEvent {
    messageId: number;
    senderId: number;
    content: string | null;
    editedAt: string;
}

// MESSAGE_READ

export interface MessageReadEvent {
    lastReadMessageId: number;
}

// MESSAGE_REACTION_CHANGED

export interface MessageReactionChangedEvent {
    messageId: number;
    userId: number;
    oldReaction: string | null;
    newReaction: string | null;
    reactions: MessageReactionCountResponse[];
}

export interface MessageReactionCountResponse {
    reaction: string;
    count: number;
}

// USER_TYPING / USER_STOP_TYPING

export interface UserTypingEvent {
    userId: number;
    userName: string | null;
}