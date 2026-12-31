import { Link } from 'react-router-dom';

import type {
    DialogHeaderProps,
} from '../types/dialog';

interface DialogHeaderExtendedProps extends DialogHeaderProps {
    searchOpen: boolean;
    onToggleSearch: () => void;
}

export default function DialogHeader({
    dialogId,
    dialogInfo,
    searchOpen,
    onToggleSearch,
}: DialogHeaderExtendedProps) {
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

            <button
                type="button"
                className={`dialog-search-button ${
                    searchOpen ? 'active' : ''
                }`}
                title="Поиск по сообщениям"
                aria-label="Поиск по сообщениям"
                onClick={onToggleSearch}
            >
                🔍
            </button>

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