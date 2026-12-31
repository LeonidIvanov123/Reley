import {
    useCallback,
    useMemo,
    useRef,
    useState,
} from 'react';

import type { DialogAttachment } from '../types/dialog';

const MAX_FILE_SIZE = 15 * 1024 * 1024;

export function useMessageAttachments() {
    const [myAttachments, setMyAttachments] = useState<DialogAttachment[]>([]);
    const [selectedAttachments, setSelectedAttachments] = useState<
        DialogAttachment[]
    >([]);

    const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false);
    const [attachmentSearch, setAttachmentSearch] = useState('');

    const [attachmentsLoading, setAttachmentsLoading] = useState(false);
    const [uploadingAttachments, setUploadingAttachments] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');

    const loadedRef = useRef(false);
    const loadingPromiseRef = useRef<Promise<void> | null>(null);

    // Загрузка файлов пользователя
    const loadMyAttachments = useCallback(async () => {
        if (loadedRef.current) {
            return;
        }

        if (loadingPromiseRef.current) {
            return loadingPromiseRef.current;
        }

        setAttachmentsLoading(true);
        setAttachmentError('');

        const promise = (async () => {
            try {
                const response = await fetch('/api/attachments', {
                    credentials: 'include',
                });

                if (!response.ok) {
                    const body = await response.json().catch(() => null);

                    throw new Error(
                        body?.message || 'Не удалось загрузить мои файлы',
                    );
                }

                const data: DialogAttachment[] = await response.json();

                setMyAttachments(Array.isArray(data) ? data : []);
                loadedRef.current = true;
            } catch (error) {
                console.error('Ошибка загрузки файлов:', error);

                setAttachmentError(
                    error instanceof Error
                        ? error.message
                        : 'Не удалось загрузить мои файлы',
                );
            } finally {
                setAttachmentsLoading(false);
                loadingPromiseRef.current = null;
            }
        })();

        loadingPromiseRef.current = promise;

        return promise;
    }, []);

    // Открытие / закрытие picker
    const toggleAttachmentPicker = useCallback(() => {
        if (attachmentPickerOpen) {
            setAttachmentPickerOpen(false);
            return;
        }

        setAttachmentPickerOpen(true);
        void loadMyAttachments();
    }, [attachmentPickerOpen, loadMyAttachments]);

    const closeAttachmentPicker = useCallback(() => {
        setAttachmentPickerOpen(false);
    }, []);

    // Выбор или отмена выбора файла
    const toggleAttachment = useCallback((attachment: DialogAttachment) => {
        setSelectedAttachments((previous) => {
            const alreadySelected = previous.some(
                (item) => item.id === attachment.id,
            );

            if (alreadySelected) {
                return previous.filter(
                    (item) => item.id !== attachment.id,
                );
            }

            return [...previous, attachment];
        });
    }, []);

    // Удаление из выбранных
    const removeAttachment = useCallback((attachmentId: string) => {
        setSelectedAttachments((previous) =>
            previous.filter((item) => item.id !== attachmentId),
        );
    }, []);

    // Очистка после успешной отправки
    const clearSelectedAttachments = useCallback(() => {
        setSelectedAttachments([]);
    }, []);

    // Загрузка файлов с устройства
    const uploadFiles = useCallback(async (files: FileList | null) => {
        const filesToUpload = Array.from(files ?? []);

        if (filesToUpload.length === 0) {
            return;
        }

        setUploadingAttachments(true);
        setAttachmentError('');

        try {
            for (const file of filesToUpload) {
                if (file.size > MAX_FILE_SIZE) {
                    setAttachmentError(
                        `${file.name}: размер файла не должен превышать 15 MB`,
                    );
                    continue;
                }

                try {
                    const formData = new FormData();
                    formData.append('file', file);

                    const response = await fetch('/api/attachments', {
                        method: 'POST',
                        credentials: 'include',
                        body: formData,
                    });

                    if (!response.ok) {
                        const body = await response.json().catch(() => null);

                        throw new Error(
                            body?.message || 'Не удалось загрузить файл',
                        );
                    }

                    const attachment: DialogAttachment =
                        await response.json();

                    // Добавляем в список файлов
                    setMyAttachments((previous) => [
                        attachment,
                        ...previous.filter(
                            (item) => item.id !== attachment.id,
                        ),
                    ]);

                    loadedRef.current = true;

                    // Автоматически выбираем загруженный файл
                    setSelectedAttachments((previous) => [
                        ...previous.filter(
                            (item) => item.id !== attachment.id,
                        ),
                        attachment,
                    ]);
                } catch (error) {
                    console.error('Ошибка загрузки файла:', error);

                    setAttachmentError(
                        error instanceof Error
                            ? error.message
                            : `Не удалось загрузить ${file.name}`,
                    );
                }
            }
        } finally {
            setUploadingAttachments(false);
        }
    }, []);

    // Поиск по имени
    const filteredAttachments = useMemo(() => {
        const query = attachmentSearch.trim().toLowerCase();

        if (!query) {
            return myAttachments;
        }

        return myAttachments.filter((attachment) =>
            attachment.fileName.toLowerCase().includes(query),
        );
    }, [myAttachments, attachmentSearch]);

    return {
        myAttachments,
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
        loadMyAttachments,
    };
}