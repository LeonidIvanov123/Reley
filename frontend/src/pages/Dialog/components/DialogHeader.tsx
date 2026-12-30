import { Link } from 'react-router-dom';

import type {
    DialogHeaderProps,
} from '../types/dialog';

export default function DialogHeader({
    dialogId,
    dialogInfo,
}: DialogHeaderProps) {
    return (
        <div className="dialog-header">
            <button
                className="dialog-back-button"
                onClick={() => window.history.back()}
            >
                ←
            </button>

            <div className="dialog-header-info">
                <div className="dialog-header-title">
                    {dialogInfo?.dialogName ||
                        dialogInfo?.otherUserEmail ||
                        'Диалог'}
                </div>
            </div>

            {dialogInfo?.isGroupChat && (
                <Link
                    to={`/dialogs/${dialogId}/settings`}
                    className="dialog-settings-button"
                    title="Настройки группы"
                >
                    ⚙
                </Link>
            )}
        </div>
    );
}