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
    loadingOlder: boolean;
    onReaction: (messageId: number, reaction: string) => void;
    onScroll: () => void;
    containerRef: React.RefObject<HTMLDivElement | null>;
    endRef: React.RefObject<HTMLDivElement | null>;
}

export interface MessageItemProps {
    message: MessageResponse;
    ownMessage: boolean;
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
    onContentChange: (value: string) => void;
    onSend: () => void;
}

export interface UseMessageReactionsResult {
    availableReactions: string[];
    updatingMessages: Set<number>;
    handleReaction: (messageId: number, reaction: string) => Promise<void>;
}