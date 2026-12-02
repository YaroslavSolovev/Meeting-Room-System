# Meeting Room Booking System

Демо-приложение для бронирования переговорных. Можно выбрать офис, посмотреть расписание комнаты, создать бронь и отменить её в разделе «Мои бронирования». Если время уже занято, сервер возвращает HTTP 409. Изменения приходят по WebSocket и обновляют расписание без перезагрузки страницы.

## Видеодемо

![Создание брони, обновление расписания во второй вкладке и конфликт при повторном бронировании](docs/demo/booking-demo.gif)

<details>
<summary>Смотреть видео (25 с)</summary>

https://github.com/user-attachments/assets/eff6093c-e2d7-44c9-952c-c1c0596f85ca

[Файл MP4 в репозитории](docs/demo/booking-demo.mp4)

</details>

## Скриншоты

| Переговорные | Мои бронирования |
| --- | --- |
| [<img src="docs/screenshots/rooms.webp" width="420" alt="Список переговорных с фильтрами и статусами доступности">](docs/screenshots/rooms.webp) | [<img src="docs/screenshots/my-bookings.webp" width="420" alt="Список предстоящих бронирований с датами и кнопками отмены">](docs/screenshots/my-bookings.webp) |

| Расписание комнаты | Создание брони |
| --- | --- |
| [<img src="docs/screenshots/schedule.webp" width="420" alt="Оснащение переговорной и дневное расписание с бронями">](docs/screenshots/schedule.webp) | [<img src="docs/screenshots/booking-dialog.webp" width="420" alt="Заполненная форма бронирования переговорной">](docs/screenshots/booking-dialog.webp) |

## Локальный запуск

Рекомендуется Node.js 24. Также подойдёт Node.js 22.13+ в ветке 22. Установите зависимости и запустите проект из корня репозитория:

```bash
npm run setup
npm run dev
```

`setup` устанавливает зависимости по lock-файлам. `dev` запускает Vite и Fastify в одном терминале. Откройте [http://localhost:5173](http://localhost:5173) или адрес, который напечатает Vite. Оба процесса останавливаются по `Ctrl+C`.

Для обычного локального запуска `.env` не нужен. Браузер обращается к REST по `/api/v1` и к WebSocket по `/api/v1/ws` на том же адресе, где открыт интерфейс. Vite направляет оба запроса на `http://127.0.0.1:3000`. Fastify хранит брони в памяти, авторизация демонстрационная. После перезапуска сервера восстанавливаются тестовые данные.

## Настройка API и WebSocket

Если порт API `3000` занят, укажите один порт сразу для Fastify и Vite:

```bash
PORT=3300 npm run dev
```

Для других случаев скопируйте [frontend/.env.example](frontend/.env.example) в `frontend/.env.local` и заполните нужные переменные.

| Переменная | Для чего нужна |
| --- | --- |
| `API_PROXY_TARGET` | Адрес сервера для прокси Vite в dev и preview, например `http://127.0.0.1:3300`. |
| `VITE_API_URL` | Базовый URL REST API с префиксом `/api/v1`, если браузер обращается к отдельному серверу напрямую. |
| `VITE_WS_URL` | URL WebSocket, если он не следует из `VITE_API_URL`. По умолчанию к пути API добавляется `/ws`, а схема становится `ws` или `wss`. |

Если разворачиваете frontend и API на разных адресах, разрешите origin фронтенда в `CORS_ORIGINS` на сервере. Для публикации на одном origin направляйте `/api/v1` на backend и сохраняйте поддержку WebSocket Upgrade. Настройки Fastify описаны в [server/README.md](server/README.md).

## Как проверить бронирование

1. На странице «Переговорные» выберите офис и откройте карточку комнаты.
2. Нажмите «Забронировать комнату», введите тему и выберите свободное время в будущем.
3. Подтвердите бронь. Она появится в расписании и в разделе «Мои бронирования».
4. Отмените созданную бронь в этом разделе. Список и расписание обновятся.

## Сборка и проверки

Команды выполняются из корня репозитория.

```bash
npm run build --prefix frontend
npm run build --prefix server
npm run lint --prefix frontend
npm run lint --prefix server
npm run typecheck --prefix server
npm test --prefix frontend -- --run
npm test --prefix server
```

Для просмотра собранного интерфейса запустите backend (`npm start --prefix server`) и Vite Preview (`npm run preview --prefix frontend`) в двух терминалах. Vite Preview использует тот же прокси API и WebSocket.

## Структура

- `frontend/` - React, TypeScript, Vite, Material UI и TanStack Query. Маршруты `/rooms`, `/rooms/:roomId` и `/bookings`.
- `server/` - Fastify, in-memory хранилище, REST API, WebSocket и Swagger UI по адресу `/documentation` на порту API.
- TanStack Query обновляет списки после создания или отмены брони, при событиях WebSocket и после восстановления соединения.
