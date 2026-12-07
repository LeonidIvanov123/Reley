
(() => {

    const MAX_NOTIFICATIONS = 50;
    const MESSAGE_SOUND_URL = '/sounds/message.mp3';

    const TYPING_HEARTBEAT_INTERVAL = 2000;

    let socket = null;
    let reconnectTimer = null;

    let typingDialogId = null;
    let typingHeartbeatTimer = null;

    const notifications = [];

    let unreadCount = 0;


    /*
     * ---------------------------------------------------------
     * DOM
     * ---------------------------------------------------------
     */

    function getBell() {
        return document.getElementById('notificationBell');
    }

    function getBadge() {
        return document.getElementById('notificationBadge');
    }

    function getList() {
        return document.getElementById('notificationList');
    }

    function getEmptyMessage() {
        return document.getElementById('notificationEmpty');
    }


    /*
     * ---------------------------------------------------------
     * Sound
     * ---------------------------------------------------------
     */

    const messageSound = new Audio(MESSAGE_SOUND_URL);
    messageSound.preload = 'auto';

    let soundUnlocked = false;

    function unlockSound() {

        if (soundUnlocked) {
            return;
        }

        messageSound.muted = true;

        const promise = messageSound.play();

        if (promise !== undefined) {

            promise
                .then(() => {

                    messageSound.pause();
                    messageSound.currentTime = 0;
                    messageSound.muted = false;
                    soundUnlocked = true;

                })
                .catch(() => {
                    messageSound.muted = false;
                });

        } else {

            messageSound.muted = false;
            soundUnlocked = true;
        }
    }


    function playMessageSound() {

        messageSound.currentTime = 0;

        messageSound
            .play()
            .catch(() => {
                // Браузер может запретить autoplay.
                // После первого действия пользователя звук будет доступен.
            });
    }


    document.addEventListener(
        'click',
        unlockSound,
        { once: true }
    );

    document.addEventListener(
        'keydown',
        unlockSound,
        { once: true }
    );


    /*
     * ---------------------------------------------------------
     * Notifications
     * ---------------------------------------------------------
     */

    function addNotification(event) {

        /*
         * Если пользователь уже находится в этом диалоге,
         * notification для него не показываем.
         */
        if (
            window.currentDialogId != null
            && String(window.currentDialogId) === String(event.dialogId)
        ) {
            return;
        }

        /*
         * NEW_MESSAGE содержит данные сообщения
         * внутри payload.
         */
        const payload =
            event.payload;

        if (!payload) {
            return;
        }

        const senderName =
            payload.senderName
            || payload.senderEmail
            || 'Пользователь';

        const notification = {

            id:
                payload.id
                ?? Date.now(),

            dialogId:
                event.dialogId
                ?? payload.dialogId,

            senderName,

            content:
                payload.content || '',

            createdAt:
                payload.createdAt
                || null
        };

        notifications.unshift(notification);

        if (notifications.length > MAX_NOTIFICATIONS) {
            notifications.pop();
        }

        unreadCount++;

        renderNotifications();
        updateBadge();

        playMessageSound();
    }


    function markNotificationsAsRead() {

        unreadCount = 0;

        updateBadge();
    }


    function updateBadge() {

        const badge = getBadge();

        if (!badge) {
            return;
        }

        if (unreadCount <= 0) {

            badge.hidden = true;
            badge.textContent = '';

            return;
        }

        badge.hidden = false;

        badge.textContent =
            unreadCount > 99
                ? '99+'
                : unreadCount;
    }


    function renderNotifications() {

        const list = getList();

        if (!list) {
            return;
        }

        list.innerHTML = '';

        const emptyMessage = getEmptyMessage();

        if (notifications.length === 0) {

            if (emptyMessage) {
                emptyMessage.hidden = false;
            }

            return;
        }

        if (emptyMessage) {
            emptyMessage.hidden = true;
        }

        notifications.forEach(notification => {

            const item =
                document.createElement('a');

            item.className =
                'notification-item';

            item.href =
                `/dialogs/${notification.dialogId}`;


            /*
             * Отправитель
             */

            const senderName =
                document.createElement('div');

            senderName.className =
                'notification-sender';

            senderName.textContent =
                notification.senderName;


            /*
             * Текст сообщения
             */

            const content =
                document.createElement('div');

            content.className =
                'notification-content';

            content.textContent =
                notification.content;


            /*
             * Время
             */

            const createdAt =
                document.createElement('div');

            createdAt.className =
                'notification-time';

            createdAt.textContent =
                formatDate(
                    notification.createdAt
                );


            item.appendChild(senderName);
            item.appendChild(content);
            item.appendChild(createdAt);

            list.appendChild(item);
        });
    }


    function formatDate(value) {

        if (!value) {
            return '';
        }

        const date =
            new Date(value);

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleString(
            'ru-RU',
            {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            }
        );
    }


    /*
     * ---------------------------------------------------------
     * Bell
     * ---------------------------------------------------------
     */

    function initBell() {

        const bell = getBell();

        if (!bell) {
            return;
        }

        bell.addEventListener(
            'click',
            event => {

                event.stopPropagation();

                const dropdown =
                    document.getElementById(
                        'notificationDropdown'
                    );

                if (!dropdown) {
                    return;
                }

                const isHidden =
                    dropdown.hidden;

                dropdown.hidden =
                    !isHidden;

                if (isHidden) {
                    markNotificationsAsRead();
                }
            }
        );
    }


    document.addEventListener(
        'click',
        event => {

            const dropdown =
                document.getElementById(
                    'notificationDropdown'
                );

            const bell =
                getBell();

            if (!dropdown || !bell) {
                return;
            }

            if (
                !dropdown.contains(event.target)
                && !bell.contains(event.target)
            ) {
                dropdown.hidden = true;
            }
        }
    );


    /*
     * ---------------------------------------------------------
     * Client WebSocket events
     * ---------------------------------------------------------
     */

    function sendClientEvent(type, dialogId) {

        if (
            !socket
            || socket.readyState !== WebSocket.OPEN
        ) {
            return false;
        }

        try {

            socket.send(
                JSON.stringify({
                    type: type,
                    dialogId: dialogId
                })
            );

            return true;

        } catch (error) {

            console.error(
                'Не удалось отправить WebSocket event',
                error
            );

            return false;
        }
    }


    /*
     * Начало набора текста.
     *
     * Повторные вызовы не отправляют TYPING.
     * Вместо этого работает heartbeat.
     */

    function startTyping(dialogId) {

        if (dialogId == null) {
            return;
        }

        /*
         * Если активен другой диалог,
         * сначала завершаем предыдущий.
         */

        if (
            typingDialogId !== null
            && String(typingDialogId) !== String(dialogId)
        ) {
            stopTyping(typingDialogId);
        }

        /*
         * Уже печатаем в этом диалоге.
         */

        if (
            typingDialogId !== null
            && String(typingDialogId) === String(dialogId)
        ) {
            return;
        }

        typingDialogId = dialogId;

        /*
         * Первое событие отправляем сразу.
         */

        sendClientEvent(
            'TYPING',
            typingDialogId
        );

        /*
         * Heartbeat поддерживает состояние набора
         * на сервере, пока пользователь печатает.
         */

        if (typingHeartbeatTimer === null) {

            typingHeartbeatTimer = setInterval(() => {

                if (typingDialogId === null) {
                    return;
                }

                sendClientEvent(
                    'TYPING',
                    typingDialogId
                );

            }, TYPING_HEARTBEAT_INTERVAL);
        }
    }


    /*
     * Завершение набора текста.
     */

    function stopTyping(dialogId) {

        if (typingDialogId === null) {
            return;
        }

        /*
         * Не позволяем остановить набор
         * в другом диалоге.
         */

        if (
            dialogId != null
            && String(typingDialogId) !== String(dialogId)
        ) {
            return;
        }

        const activeDialogId =
            typingDialogId;

        typingDialogId = null;

        if (typingHeartbeatTimer !== null) {

            clearInterval(typingHeartbeatTimer);

            typingHeartbeatTimer = null;
        }

        sendClientEvent(
            'STOP_TYPING',
            activeDialogId
        );
    }


    /*
     * При закрытии страницы пытаемся отправить STOP_TYPING.
     *
     * Если соединение уже закрывается, сервер всё равно
     * снимет состояние по своему таймауту.
     */

    window.addEventListener(
        'pagehide',
        () => {
            stopTyping(typingDialogId);
        }
    );


    /*
     * ---------------------------------------------------------
     * WebSocket
     * ---------------------------------------------------------
     */

    function connectWebSocket() {

        if (
            socket
            && (
                socket.readyState === WebSocket.OPEN
                || socket.readyState === WebSocket.CONNECTING
            )
        ) {
            return;
        }

        const protocol =
            window.location.protocol === 'https:'
                ? 'wss:'
                : 'ws:';

        const wsUrl =
            `${protocol}//${window.location.host}/ws`;

        socket = new WebSocket(wsUrl);

        socket.onopen = () => {

            console.debug(
                'WebSocket подключен'
            );

            /*
             * Если пользователь продолжает печатать
             * после переподключения, восстанавливаем
             * состояние на сервере.
             */

            if (typingDialogId !== null) {

                sendClientEvent(
                    'TYPING',
                    typingDialogId
                );
            }
        };

        socket.onmessage = event => {

            let wsEvent;

            try {

                wsEvent =
                    JSON.parse(event.data);

            } catch (error) {

                console.error(
                    'Не удалось разобрать WebSocket message',
                    error
                );

                return;
            }

            handleWebSocketEvent(wsEvent);
        };

        socket.onclose = () => {

            console.debug(
                'WebSocket отключен'
            );

            scheduleReconnect();
        };

        socket.onerror = error => {

            console.error(
                'WebSocket error',
                error
            );
        };
    }


    function handleWebSocketEvent(event) {

        switch (event.type) {

            case 'NEW_MESSAGE':
                handleNewMessage(event);
                break;

            case 'MESSAGE_READ':
                handleMessageRead(event);
                break;

            case 'MESSAGE_EDITED':
                handleMessageEdited(event);
                break;

            case 'MESSAGE_REACTION_CHANGED':
                handleMessageReactionChanged(event);
                break;

            case 'DIALOG_UPDATED':
                handleDialogUpdated(event);
                break;

            case 'USER_TYPING':
                handleUserTyping(event);
                break;

            case 'USER_STOP_TYPING':
                handleUserStopTyping(event);
                break;

            default:
                break;
        }
    }


    function handleNewMessage(event) {

        /*
         * Создаём notification только из NEW_MESSAGE.
         */

        addNotification(event);

        /*
         * Передаём событие странице.
         *
         * Это позволяет index.html сохранить
         * свою существующую логику.
         */

        document.dispatchEvent(
            new CustomEvent(
                'reley:new-message',
                {
                    detail: event
                }
            )
        );
    }


    function handleMessageRead(event) {

        document.dispatchEvent(
            new CustomEvent(
                'reley:message-read',
                {
                    detail: event
                }
            )
        );
    }


    function handleMessageEdited(event) {

        document.dispatchEvent(
            new CustomEvent(
                'reley:message-edited',
                {
                    detail: event
                }
            )
        );
    }


    function handleMessageReactionChanged(event) {

        document.dispatchEvent(
            new CustomEvent(
                'reley:message-reaction-changed',
                {
                    detail: event
                }
            )
        );
    }


    function handleDialogUpdated(event) {

        /*
         * Это НЕ notification.
         *
         * Просто передаём событие странице,
         * чтобы index.html обновил карточку диалога.
         */

        document.dispatchEvent(
            new CustomEvent(
                'reley:dialog-updated',
                {
                    detail: event
                }
            )
        );
    }


    /*
     * ---------------------------------------------------------
     * Typing events from server
     * ---------------------------------------------------------
     */

    function handleUserTyping(event) {

        document.dispatchEvent(
            new CustomEvent(
                'reley:user-typing',
                {
                    detail: event
                }
            )
        );
    }


    function handleUserStopTyping(event) {

        document.dispatchEvent(
            new CustomEvent(
                'reley:user-stop-typing',
                {
                    detail: event
                }
            )
        );
    }


    /*
     * ---------------------------------------------------------
     * Reconnect
     * ---------------------------------------------------------
     */

    function scheduleReconnect() {

        if (reconnectTimer !== null) {
            return;
        }

        reconnectTimer =
            setTimeout(() => {

                reconnectTimer = null;

                connectWebSocket();

            }, 3000);
    }


    /*
     * ---------------------------------------------------------
     * Public API
     * ---------------------------------------------------------
     */

    window.releyNotifications = {

        connect: connectWebSocket,

        add: addNotification,

        startTyping: startTyping,

        stopTyping: stopTyping,

        clear: () => {

            notifications.length = 0;
            unreadCount = 0;

            renderNotifications();
            updateBadge();
        },

        markAsRead: markNotificationsAsRead,

        getCount: () => unreadCount,

        getNotifications: () =>
            [...notifications]
    };


    /*
     * ---------------------------------------------------------
     * Init
     * ---------------------------------------------------------
     */

    function init() {

        initBell();
        renderNotifications();
        updateBadge();
        connectWebSocket();
    }

    if (
        document.readyState === 'loading'
    ) {

        document.addEventListener(
            'DOMContentLoaded',
            init
        );

    } else {
        init();
    }

})();

/* Кэширует js, css
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => {
                console.log(
                    'Reley Service Worker зарегистрирован:',
                    registration.scope
                );
            })
            .catch(error => {
                console.error(
                    'Ошибка регистрации Service Worker:',
                    error
                );
            });
    });
}
*/