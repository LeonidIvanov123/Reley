export interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  isOnline?: boolean;
  lastSeenAt?: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface Dialog {
  id: string;
  name: string;
  type: 'PRIVATE' | 'GROUP';
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: Message;
  participants: User[];
}

export interface Message {
  id: string;
  dialogId: string;
  senderId: string;
  sender?: User;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';
  createdAt: string;
  editedAt?: string;
  isRead: boolean;
  attachmentId?: string;
}

export interface Attachment {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
  url: string;
  previewUrl?: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface ApiError {
  message: string;
  status: number;
  timestamp: string;
  path?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}