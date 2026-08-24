# IMPLEMENTATION_STATUS

Статус реализации MVP «Сухой туман» на момент завершения этой сессии
разработки. `docs/` в репозитории не содержал никаких материалов Vendotek/IoT
на момент начала работы — вся интеграция Vendotek построена как
Mock + типизированный контракт (см. ниже), без домыслов о реальном API.

## Реализовано

- **Аутентификация**: email/пароль, bcrypt-хэш, сессия — подписанный JWT
  (`jose`) в httpOnly/secure/sameSite-cookie, проверка в middleware и в
  layout защищённых страниц. Demo-пользователь создаётся seed-ом.
- **База данных**: PostgreSQL + Prisma, полная модель из §10-21 (`User`,
  `Machine`, `VendotekTerminal`, `Transaction`, `Container`, `Liquid`,
  `Sensor`, `Controller`, `SensorReading`, `MachineEvent`, `Notification`,
  `TelegramAccount`, `IntegrationLog`, `SystemSetting`), индексы по §75.
  Деньги — целые копейки, не float.
- **Аналитика**: `AnalyticsService` — выручка/продажи/средний чек/разбивка по
  оплате за день/неделю/месяц/год/произвольный период (только успешные
  транзакции), сравнение с предыдущим сопоставимым периодом (без фиктивного
  % при пустой базе).
- **Dashboard, Автоматы, Аналитика, Жидкости, Telegram, Настройки, /dev** —
  все страницы реализованы и работают на реальных данных из БД, с
  loading/empty/error состояниями, mobile-first (sidebar на desktop,
  bottom-nav + hamburger на mobile), тач-таргеты ≥44px.
- **Мультиавтоматность**: количество автоматов и ёмкостей не зафиксировано,
  добавление/архивирование через UI, история транзакций сохраняется после
  архивирования.
- **XKC-Y25 UI-правило**: везде показывается «Выше минимального уровня» /
  «Требуется пополнение», ни одного места с фиктивным процентом заполнения.
- **State machine уведомлений**: NORMAL↔LOW_LEVEL и ONLINE↔OFFLINE
  контроллера хранятся как текущий статус в БД → повторный одинаковый переход
  не создаёт повторного уведомления (тесты в `tests/unit/`).
- **Telegram**: `TelegramService` (mock-режим без токена), команды `/start
/status /today /week /month /year /machines`, ежедневный/месячный/годовой
  отчёты, webhook endpoint, настройки уведомлений и времени отчёта в UI.
- **IoT API**: `POST /api/v1/iot/heartbeat`, `POST /api/v1/iot/sensors` с
  аутентификацией по секрету (bcrypt-хэш, ротация из UI), debounce,
  offline-детект контроллера (настраиваемый порог).
- **REST API `/api/v1/*`**: machines, transactions, analytics, liquids,
  settings, vendotek (test-connection/sync), telegram (webhook,
  daily-report), iot (heartbeat, sensors, check-offline).
- **PWA**: manifest, service worker (cache-first для статики, сеть для
  данных), иконки, устанавливаемость.
- **Docker**: `Dockerfile` (multi-stage), `docker-compose.yml` (postgres +
  app + worker).
- **Тесты**: 17 unit-тестов (Vitest, отдельная тестовая БД) — аналитика,
  идемпотентность синхронизации, state machine, offline-детект,
  MockVendotekAdapter; 2 e2e-теста (Playwright) — сквозной путь пользователя
  и редирект неавторизованного доступа. Все проходят на момент коммита.
- **Безопасность**: секреты только в server-side env/БД (хэши), Zod-валидация
  на всех формах/эндпоинтах, Prisma защищает от SQL-инъекций, security-related
  cookies (httpOnly/secure/sameSite), API не отдаёт stack trace пользователю.

## Работает через Mock

- **Vendotek**: `MockVendotekAdapter` — 5 терминалов (4 online, 1 error),
  300+ транзакций за 30 дней с разными суммами/датами/способами
  оплаты/статусами. Приложение полностью функционально на этом адаптере
  (`DEMO_MODE=true`, значение по умолчанию).
- **Telegram**: без `TELEGRAM_BOT_TOKEN` сообщения не отправляются в реальный
  Telegram, а логируются в `IntegrationLog` — вся остальная логика
  (уведомления, отчёты, state machine) отрабатывает как в production.
- **IoT-контроллер**: физического устройства нет — `/dev`-симулятор
  (`lib/dev/simulator.ts`, недоступен при `DEMO_MODE=false`/production)
  позволяет вручную создавать продажи, менять состояние датчиков и
  online/offline статус контроллеров, проходя через ту же бизнес-логику,
  что и реальные IoT-события.

## Требует API Vendotek

- `lib/vendotek/real-adapter.ts` — методы `testConnection`, `getTerminals`,
  `getTerminalStatus`, `getTransactions`, `getErrors` не реализованы,
  каждый явно бросает ошибку с пометкой `REQUIRES API DOCUMENTATION`.
  В `docs/` не было найдено официальной документации Vendotek VN/TMS/VTK на
  момент разработки — URL, endpoint-ы, форматы запросов/ответов, коды ошибок,
  webhook-и **не придуманы**, согласно требованию проекта.
- После появления документации: реализовать методы `RealVendotekAdapter`,
  задать `VENDOTEK_API_URL`/`VENDOTEK_API_KEY`, `DEMO_MODE=false`. Ни
  frontend, ни `AnalyticsService`/`MachineService` менять не нужно — они
  зависят только от нормализованных типов `lib/vendotek/types.ts`.

## Требует физического теста

- **`sensorDebounceMs`** (по умолчанию 5000 мс) — точное значение debounce
  для XKC-Y25 на выбранном контроллере нужно откалибровать на реальном
  оборудовании (дребезг сигнала, длина кабеля, помехи).
- **`controllerOfflineThresholdMs`** (по умолчанию 600 000 мс / 10 мин) —
  зависит от реального интервала heartbeat выбранной прошивки/сети (Wi-Fi vs
  LTE), требует калибровки в поле.
- **Физическая схема контроллера** (§87): точный выбор ESP32-совместимого
  модуля/промышленного контроллера, питание, защита цифровых входов,
  гальваническая развязка, watchdog, OTA, буфер событий при потере связи —
  архитектурно предусмотрено (IoT API принимает `timestamp` для будущей
  досылки накопленных офлайн-событий), но сама firmware не реализована,
  согласно требованию проекта (§87, §97).
- **Docker-сборка образа** не была протестирована реальным `docker build` —
  в песочнице сессии разработки не было доступа к Docker daemon. Рекомендуется
  проверить сборку перед первым production-деплоем.

## Известные ограничения

- Multi-user/роли — модель (`User.role`) заложена, но UI/авторизация
  рассчитаны на одного владельца (сознательное ограничение MVP, §11, §89).
- Ежедневный отчёт по расписанию отправляется воркером (`scripts/worker.ts`),
  который хранит отметку «уже отправлено сегодня» в памяти процесса — при
  перезапуске воркера ровно в минуту совпадения возможна повторная отправка.
  Для строгой idempotency в production рекомендуется перенести отметку в БД.
- Загрузка через `next dev`/`next build` умеренно долгая на первом
  прогреве (нормально для Next.js App Router с большим числом маршрутов).
- Раздел «Ёмкости»/«Датчики»/«Контроллеры» в Настройках — базовый CRUD
  (добавление/активация), без drag-n-drop или batch-операций — не требовалось
  для MVP.

## Команды запуска

```bash
npm install
cp .env.example .env
docker compose up -d postgres
npm run db:migrate:dev
npm run db:seed
npm run dev
```

Demo-вход: `owner@dryfog.local` / `dryfog2026`.

Проверки:

```bash
npm run lint
npm run test       # требует применённых миграций к БД из .env.test
npm run build
npm run test:e2e   # требует npm run build и БД из .env с seed-данными
```

## Deployment

```bash
npm run build && npm run start
# или
docker compose up -d --build
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed   # опционально, только для demo
```

Перед production: `DEMO_MODE=false`, новый `AUTH_SECRET`, реальные
`TELEGRAM_BOT_TOKEN`/`IOT_SECRET`/`CRON_SECRET`, HTTPS, запущенный `worker`
(или внешний cron на `/api/v1/iot/check-offline` и
`/api/v1/telegram/daily-report`).

## Следующие шаги

1. Получить и изучить официальную API-документацию Vendotek → реализовать
   `RealVendotekAdapter`.
2. Выбрать и протестировать физический IoT-контроллер + датчики XKC-Y25 →
   откалибровать `sensorDebounceMs` и `controllerOfflineThresholdMs`,
   реализовать firmware с локальным буфером событий на случай потери связи.
3. Настроить реального Telegram-бота (`TELEGRAM_BOT_TOKEN`,
   `setWebhook` на `/api/v1/telegram/webhook`, опционально
   `TELEGRAM_WEBHOOK_SECRET`).
4. Проверить `docker build`/`docker compose up --build` в целевом окружении
   деплоя.
5. По мере роста числа пользователей — расширить `User.role` до полноценной
   multi-user модели с правами доступа (архитектурно заложено, не
   реализовано в MVP согласно §11, §89).
