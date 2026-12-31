export interface CurrentUserInfo {
    userId: number;
    email: string;
}

export interface DialogParty {
    id: number;
    name: string | null;
    email: string;
    avatar?: string | null;
    avatarContentType?: string | null;
}

export interface DialogListItem {
    id: number;
    dialogName: string | null;
    groupChat: boolean;
    otherParty: DialogParty | null;
    lastMessagePreview: string | null;
    lastMessageAt: string | null;
    unreadCount: number;
}

export interface HomeResponse {
    user: CurrentUserInfo;
    appVersion: string;
    telegramConnected: boolean;
    pendingRegistrationRequestsCount: number;
    dialogs: DialogListItem[];
}

export interface TelegramDialog {
    chatId: string | number;
    title: string | null;
    lastMessage: string | null;
    lastMessageAt: string | null;
    type: 'PRIVATE' | 'GROUP' | 'SUPERGROUP' | 'SECRET' | string;
}

export interface SearchUser {
    userId: number;
    name: string | null;
    email: string | null;
    isBot: boolean;
}

export interface SearchDialog {
    dialogId: number;
    dialogName: string | null;
    groupChat: boolean;
}

export interface SearchMessage {
    dialogId: number;
    senderName: string | null;
    senderEmail: string | null;
    dialogName: string | null;
    content: string | null;
}

export interface SearchResponse {
    users: SearchUser[];
    dialogs: SearchDialog[];
    messages: SearchMessage[];
}