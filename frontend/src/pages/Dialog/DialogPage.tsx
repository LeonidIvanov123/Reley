import { useState } from 'react';
import { useParams } from 'react-router-dom';

import { useAuth } from '../../app/providers/AuthProvider';

import DialogHeader from './components/DialogHeader';
import MessageList from './components/MessageList';
import MessageInput from './components/MessageInput';
import MessageSearch from './components/MessageSearch';

import { useDialogInfo } from './hooks/useDialogInfo';
import { useDialogMessages } from './hooks/useDialogMessages';
import { useMessageReactions } from './hooks/useMessageReactions';
import { useMessageAttachments } from './hooks/useMessageAttachments';

import './DialogPage.css';

export default function DialogPage() {
    const { dialogId } =
        useParams<{ dialogId: string }>();

    const { profile } = useAuth();

    const [content, setContent] = useState('');
    const [searchOpen, setSearchOpen] =
        useState(false);

    const { dialogInfo } =
        useDialogInfo(dialogId);

    const {
        messages,
        loading,
        loadingOlder,
        loadingNewer,
        sending,
        error,
        highlightedMessageId,
        sendMessage,
        handleMessagesScroll,
        updateMessageReactions,
        openMessage,
        messagesContainerRef,
        messagesEndRef,
        textareaRef,
    } = useDialogMessages(dialogId);

    const {
        availableReactions,
        updatingMessages,
        handleReaction,
    } = useMessageReactions(
        dialogId,
        updateMessageReactions,
    );

    const {
        filteredAttachments,
        selectedAttachments,
        attachmentPickerOpen,
        attachmentSearch,
        attachmentsLoading,
        uploadingAttachments,
        attachmentError,
        toggleAttachmentPicker,
        closeAttachmentPicker,
        setAttachmentSearch,
        toggleAttachment,
        removeAttachment,
        clearSelectedAttachments,
        uploadFiles,
    } = useMessageAttachments();

    const handleSendMessage = async () => {
        if (
            sending ||
            uploadingAttachments
        ) {
            return;
        }

        const attachmentIds =
            selectedAttachments.map(
                (attachment) =>
                    attachment.id,
            );

        if (
            !content.trim() &&
            attachmentIds.length === 0
        ) {
            return;
        }

        const success =
            await sendMessage(
                content,
                attachmentIds,
            );

        if (success) {
            setContent('');
            clearSelectedAttachments();
        }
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
                searchOpen={searchOpen}
                onToggleSearch={() =>
                    setSearchOpen(
                        (current) => !current,
                    )
                }
            />

            {searchOpen && (
                <MessageSearch
                    dialogId={dialogId ?? ''}
                    onSelectMessage={
                        openMessage
                    }
                    onClose={() =>
                        setSearchOpen(false)
                    }
                />
            )}

            <MessageList
                messages={messages}
                currentUserId={profile?.id}
                availableReactions={
                    availableReactions
                }
                updatingMessages={
                    updatingMessages
                }
                loadingOlder={loadingOlder}
                loadingNewer={loadingNewer}
                highlightedMessageId={
                    highlightedMessageId
                }
                onReaction={handleReaction}
                onScroll={
                    handleMessagesScroll
                }
                containerRef={
                    messagesContainerRef
                }
                endRef={messagesEndRef}
            />

            <MessageInput
                content={content}
                sending={sending}
                error={error}
                textareaRef={textareaRef}
                selectedAttachments={
                    selectedAttachments
                }
                filteredAttachments={
                    filteredAttachments
                }
                attachmentPickerOpen={
                    attachmentPickerOpen
                }
                attachmentSearch={
                    attachmentSearch
                }
                attachmentsLoading={
                    attachmentsLoading
                }
                uploadingAttachments={
                    uploadingAttachments
                }
                attachmentError={
                    attachmentError
                }
                onContentChange={setContent}
                onSend={handleSendMessage}
                onToggleAttachmentPicker={
                    toggleAttachmentPicker
                }
                onCloseAttachmentPicker={
                    closeAttachmentPicker
                }
                onAttachmentSearchChange={
                    setAttachmentSearch
                }
                onToggleAttachment={
                    toggleAttachment
                }
                onRemoveAttachment={
                    removeAttachment
                }
                onUploadFiles={uploadFiles}
            />
        </div>
    );
}