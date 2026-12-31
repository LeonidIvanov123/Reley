type WebSocketMessageHandler = (message: unknown) => void;

class WebSocketService {
    private socket: WebSocket | null = null;
    private reconnectTimer: number | null = null;
    private reconnectDelay = 1000;

    private handlers = new Set<WebSocketMessageHandler>();

    connect(): void {
        if (
            this.socket &&
            (
                this.socket.readyState === WebSocket.OPEN ||
                this.socket.readyState === WebSocket.CONNECTING
            )
        ) {
            return;
        }

        const protocol = window.location.protocol === 'https:'
            ? 'wss:'
            : 'ws:';

        const socketUrl = `${protocol}//${window.location.host}/ws`;

        const socket = new WebSocket(socketUrl);

        this.socket = socket;

        socket.onopen = () => {
            console.log('[WebSocket] connected');

            this.reconnectDelay = 1000;
        };

        socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);

                this.handlers.forEach((handler) => {
                    handler(message);
                });
            } catch (error) {
                console.error(
                    '[WebSocket] invalid message:',
                    event.data,
                    error,
                );
            }
        };

        socket.onerror = (error) => {
            console.error('[WebSocket] error:', error);
        };

        socket.onclose = () => {
            console.log('[WebSocket] disconnected');

            if (this.socket === socket) {
                this.socket = null;
            }

            this.scheduleReconnect();
        };
    }

    disconnect(): void {
        if (this.reconnectTimer !== null) {
            window.clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    subscribe(handler: WebSocketMessageHandler): () => void {
        this.handlers.add(handler);

        return () => {
            this.handlers.delete(handler);
        };
    }

    send(message: unknown): void {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
            return;
        }

        this.socket.send(JSON.stringify(message));
    }

    private scheduleReconnect(): void {
        if (this.reconnectTimer !== null) {
            return;
        }

        this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;

            this.connect();

            this.reconnectDelay = Math.min(
                this.reconnectDelay * 2,
                30000,
            );
        }, this.reconnectDelay);
    }
}

export const webSocketService = new WebSocketService();