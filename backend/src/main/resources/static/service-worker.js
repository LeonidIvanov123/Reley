
const CACHE_NAME = 'reley-static-v1';

const STATIC_ASSETS = [
    '/css/dialog.css',
    '/css/header.css',
    '/js/notifications.js',
    '/js/dialog.js',
    '/icons/icon-192.png',
    '/icons/icon-512.png'
];

/*
 * Установка Service Worker.
 */
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_ASSETS))
            .then(() => self.skipWaiting())
    );
});

/*
 * Активация и удаление старых кэшей.
 */
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames
                        .filter(name =>
                            name.startsWith('reley-static-') &&
                            name !== CACHE_NAME
                        )
                        .map(name => caches.delete(name))
                );
            })
            .then(() => self.clients.claim())
    );
});

/*
 * Кэшируем только GET-запросы к статическим ресурсам.
 * HTML-страницы, API и WebSocket не кэшируем.
 */
self.addEventListener('fetch', event => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    // Только запросы к собственному origin.
    if (url.origin !== self.location.origin) {
        return;
    }

    // Не кэшируем API, страницы и WebSocket.
    if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/ws') ||
        url.pathname === '/' ||
        !url.pathname.match(/\.(css|js|png|jpg|jpeg|svg|webp|ico|woff2?)$/i)
    ) {
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(cachedResponse => {
                if (cachedResponse) {
                    return cachedResponse;
                }

                return fetch(request);
            })
    );
});
