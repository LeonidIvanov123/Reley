export interface MessageResponse {
    id: number;
    dialogId: number;
    senderId: number;
    senderName: string | null;
    senderEmail: string | null;
    content: string | null;
    createdAt: string;
    editedAt: string | null;
    deletedAt: string | null;
    readByOther: boolean;
    reactions: MessageReactionResponse[];
    attachments: AttachmentResponse[];
    replyToMessageId: number | null;
    replyTo: ReplyMessageResponse | null;
    forwardedFromMessageId: number | null;
    forwardedFromMessageResponse: ForwardedMessageResponse | null;
}

export interface ReplyMessageResponse {
    id: number;
    senderId: number;
    senderName: string | null;
    content: string | null;
    createdAt: string;
    deleted: boolean;
}

export interface ForwardedMessageResponse {
    id: number;
    dialogId: number;
    senderId: number;
    senderName: string | null;
    senderEmail: string | null;
    content: string | null;
    createdAt: string;
    attachments: AttachmentResponse[];
    deleted: boolean;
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

export interface MessageReactionResponse {
    reaction: string;
    count: number;
    reactedByMe: boolean;
}