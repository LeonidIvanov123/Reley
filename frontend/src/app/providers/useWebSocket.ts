import { useContext } from 'react';
import { WebSocketContext } from './WebSocketProvider';

export function useWebSocket() {
    const context = useContext(WebSocketContext);

    if (!context) {
        throw new Error(
            'useWebSocket должен использоваться внутри WebSocketProvider',
        );
    }

    return context;
}