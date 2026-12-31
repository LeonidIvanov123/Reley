import {
    createContext,
    useContext,
    useEffect,
    type ReactNode,
} from 'react';

import { useAuth } from './AuthProvider';
import { webSocketService } from '../../services/websocket/WebSocketService';

interface WebSocketContextType {
    send: (message: unknown) => void;
    subscribe: (
        handler: (message: unknown) => void,
    ) => () => void;
}

export const WebSocketContext =
    createContext<WebSocketContextType | null>(null);

export function WebSocketProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { profile, loading } = useAuth();

    useEffect(() => {
        if (loading || !profile) {
            return;
        }

        webSocketService.connect();

        return () => {
            webSocketService.disconnect();
        };
    }, [loading, profile]);

    return (
        <WebSocketContext.Provider
            value={{
                send: webSocketService.send.bind(webSocketService),
                subscribe: webSocketService.subscribe.bind(webSocketService),
            }}
        >
            {children}
        </WebSocketContext.Provider>
    );
}