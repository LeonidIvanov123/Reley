const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8890/api';

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    input: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = input.startsWith('http') ? input : `${this.baseUrl}${input}`;
    const headers: HeadersInit = {
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  // Auth
  async login(credentials: { email: string; password: string }) {
    return this.request<{ accessToken: string; refreshToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async register(email: string) {
    return this.request<void>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async verifyCode(email: string, code: string) {
    return this.request<void>('/auth/register/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  }

  async setPassword(email: string, password: string) {
    return this.request<void>('/auth/register/password', {
      method: 'POST',
      body: JSON.stringify({ email, password, passwordConfirmation: password }),
    });
  }

  async logout() {
    return this.request<void>('/auth/logout', {
      method: 'POST',
    }).finally(() => {
      localStorage.removeItem('reley_token');
    });
  }

  async refresh() {
    return this.request<{ accessToken: string; refreshToken: string; user: any }>('/auth/refresh', {
      method: 'POST',
    });
  }

  // Users
  async getMe() {
    return this.request<any>('/users/me');
  }

  async getUsers() {
    return this.request<any[]>('/users');
  }

  async getUserById(id: string) {
    return this.request<any>(`/users/${id}`);
  }

  // Dialogs
  async getDialogs() {
    return this.request<any[]>('/dialogs');
  }

  async getDialogById(id: string) {
    return this.request<any>(`/dialogs/${id}`);
  }

  async createDialog(data: any) {
    return this.request<any>('/dialogs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Messages
  async getMessages(dialogId: string) {
    return this.request<any>(
      `/dialogs/${dialogId}/messages`
    );
  }

  async sendMessage(dialogId: string, content: string) {
    return this.request<any>(`/dialogs/${dialogId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // Attachments
  async uploadAttachment(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.request<any>('/attachments', {
      method: 'POST',
      headers: {},
      body: formData,
    });
  }

  async getAttachments() {
    return this.request<any[]>('/attachments');
  }

  async downloadAttachment(id: string) {
    return `${this.baseUrl}/attachments/${id}/download`;
  }

  async previewAttachment(id: string) {
    return `${this.baseUrl}/attachments/${id}/preview`;
  }
}

export const api = new ApiService(API_BASE);