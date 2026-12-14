# Frontend — Reley

Фронтенд-часть проекта Reley на **React 19**, **TypeScript**, **Vite** и **Tailwind CSS**.

## Структура

```
frontend/
├── src/
│   ├── components/
│   │   ├── ui/             # Базовые UI-компоненты (Button, Input, Card…)
│   │   └── layout/         # Layout-компоненты (Navbar, AppLayout)
│   ├── pages/              # Страницы приложения
│   ├── services/           # API-сервисы
│   ├── hooks/              # React-хуки
│   ├── types/              # TypeScript-типы
│   ├── utils/              # Вспомогательные функции
│   ├── store/              # Stores (зарезервировано)
│   └── assets/             # Статические ресурсы
├── index.html
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── package.json
```

## Начало работы

```bash
# Установка зависимостей
npm install

# Запуск в режиме разработки (http://localhost:5173)
npm run dev

# Сборка для продакшена
npm run build

# Предпросмотр собранной версии
npm run preview

# Проверка типов TypeScript
npx tsc --noEmit
```

## Переменные окружения

Создайте файл `.env` в корне `frontend/`:

```
VITE_API_BASE_URL=http://localhost:8890/api
```

## Доступные скрипты

| Скрипт | Описание |
|--------|----------|
| `npm run dev` | Запуск dev-сервера с HMR |
| `npm run build` | Продакшен-сборка (TypeScript + Vite) |
| `npm run preview` | Локальный предпросмотр сборки |
| `npm run lint` | Проверка линтером |

## Интеграция с бэкендом

Фронтенд взаимодействует с бэкендом через REST API по адресу, указанному в `VITE_API_BASE_URL`. Аутентификация реализована через JWT-токены, сохраняемые в `localStorage`.

Основные эндпоинты:
- `POST /auth/login` — вход
- `POST /auth/register` — регистрация
- `GET /users/me` — профиль текущего пользователя
- `GET /dialogs` — список диалогов
- `GET /dialogs/:id/messages` — сообщения диалога
- `POST /attachments` — загрузка вложений

## Лицензия

Apache License 2.0 — см. [LICENSE](../LICENSE).
