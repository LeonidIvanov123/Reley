import { useState } from 'react';
import { useParams } from 'react-router-dom';

import { useAuth } from '../../app/providers/AuthProvider';

import DialogHeader from './components/DialogHeader';
import MessageList from './components/MessageList';
import MessageInput from './components/MessageInput';

import { useDialogInfo } from './hooks/useDialogInfo';
import { useDialogMessages } from './hooks/useDialogMessages';
import { useMessageReactions } from './hooks/useMessageReactions';

import './DialogPage.css';

export default function DialogPage() {
    const { dialogId } = useParams<{ dialogId: string }>();
    const { profile } = useAuth();

    const [content, setContent] = useState('');

    // Информация о диалоге
    const { dialogInfo } = useDialogInfo(dialogId);

    // Сообщения, WebSocket, отправка и пагинация
    const {
        messages,
        loading,
        loadingOlder,
        sending,
        error,
        sendMessage,
        handleMessagesScroll,
        updateMessageReactions,
        messagesContainerRef,
        messagesEndRef,
        textareaRef,
    } = useDialogMessages(dialogId);

    // Реакции
    const {
        availableReactions,
        updatingMessages,
        handleReaction,
    } = useMessageReactions(
        dialogId,
        updateMessageReactions,
    );

    const handleSendMessage = async () => {
        if (!content.trim() || sending) {
            return;
        }

        await sendMessage(content);
        setContent('');
    };

    if (loading) {
        return (
            <div className="dialog-loading">
                Загрузка сообщений...
            </div>
        );
    }

    return (
        <div className="dialog-page">
            <DialogHeader
                dialogId={dialogId ?? ''}
                dialogInfo={dialogInfo}
            />

            <MessageList
                messages={messages}
                currentUserId={profile?.id}
                availableReactions={availableReactions}
                updatingMessages={updatingMessages}
                loadingOlder={loadingOlder}
                onReaction={handleReaction}
                onScroll={handleMessagesScroll}
                containerRef={messagesContainerRef}
                endRef={messagesEndRef}
            />

            <MessageInput
                content={content}
                sending={sending}
                error={error}
                textareaRef={textareaRef}
                onContentChange={setContent}
                onSend={handleSendMessage}
            />
        </div>
    );
}