import { useEffect, useState } from 'react';

import api from '../../../services/api/axios';

import type { DialogResponse } from '../types/dialog';

export function useDialogInfo(dialogId: string | undefined) {
    const [dialogInfo, setDialogInfo] = useState<DialogResponse | null>(null);
    const [loadingInfo, setLoadingInfo] = useState(true);

    useEffect(() => {
        if (!dialogId) {
            setDialogInfo(null);
            setLoadingInfo(false);
            return;
        }

        let cancelled = false;

        const loadDialogInfo = async () => {
            try {
                setLoadingInfo(true);

                const response = await api.get<DialogResponse>(
                    `/dialogs/${dialogId}`,
                );

                if (!cancelled) {
                    setDialogInfo(response.data);
                }

                await api.post(`/dialogs/${dialogId}/read`);
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        'Ошибка загрузки информации о диалоге:',
                        error,
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingInfo(false);
                }
            }
        };

        loadDialogInfo();

        return () => {
            cancelled = true;
        };
    }, [dialogId]);

    return {
        dialogInfo,
        loadingInfo,
    };
}