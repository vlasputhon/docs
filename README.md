# Сухой туман — Аналитика

Веб-приложение для владельца сети вендинговых автоматов «Сухой туман»:
выручка, продажи, средний чек, способы оплаты, состояние автоматов и
жидкостей, уведомления и отчёты в Telegram, IoT-мониторинг датчиков уровня.

Полноценный MVP: frontend + backend + база данных + аналитика + Telegram-бот

- IoT API + PWA + тесты + Docker.

## Содержание

- [Архитектура](#архитектура)
- [Технологический стек](#технологический-стек)
- [Быстрый старт](#быстрый-старт)
- [Переменные окружения](#переменные-окружения)
- [База данных](#база-данных)
- [Vendotek](#vendotek)
- [Telegram](#telegram)
- [IoT](#iot)
- [PWA](#pwa)
- [Docker](#docker)
- [Тестирование](#тестирование)
- [Deployment](#deployment)

## Архитектура

Два независимых контура (MASTER PROMPT §90):

```
Контур продаж:  Vendotek → VendotekAdapter → Backend → DB → Analytics → Telegram/Web
Контур IoT:     XKC-Y25 → Controller → Backend (IoT API) → DB → Web/Telegram
```

Frontend **никогда** не обращается к Vendotek напрямую — только через backend
(`lib/vendotek/service.ts`), который использует `VendotekAdapter`
(`lib/vendotek/types.ts`). Бизнес-логика зависит только от нормализованных
доменных типов, а не от полей реального API Vendotek.

```
app/
  (auth)/login/            Страница входа
  (dashboard)/             Защищённые страницы (сессия проверяется в layout + middleware)
    page.tsx                 Главная
    automats/                Список / карточка / добавление автомата
    analytics/                Аналитика с периодами и сравнением
    liquids/                  Состояние ёмкостей
    telegram/                  Настройки уведомлений и история
    settings/                   Vendotek / Telegram / Автоматы / Ёмкости / Контроллеры / Система / Профиль
    dev/                         Dev-симулятор (только DEMO_MODE, не production)
  api/v1/                   Публичный REST API + IoT/Telegram webhook эндпоинты

lib/
  auth/                     Сессии (JWT в httpOnly cookie), пароли (bcrypt)
  db/prisma.ts              Синглтон PrismaClient
  vendotek/                 VendotekAdapter, MockVendotekAdapter, RealVendotekAdapter (заготовка), сервис синхронизации
  iot/                      Приём heartbeat/показаний датчиков, debounce, offline-детект
  liquids/                  Ёмкости, жидкости, state machine LOW_LEVEL↔NORMAL
  machines/                 CRUD автоматов, агрегированный статус
  analytics/                Расчёт выручки/продаж/среднего чека/сравнения периодов
  notifications/            Создание уведомлений + отправка в Telegram
  telegram/                 Bot API клиент, команды, ежедневные/месячные/годовые отчёты
  dev/simulator.ts          Функции dev-симулятора (только DEMO_MODE)
  settings/                 Системные настройки (key-value)
  validation/                Zod-схемы форм

prisma/
  schema.prisma             Модель данных (индексы — см. §75 мастер-промпта)
  seed.ts                   Demo-данные: 5 автоматов, 22 ёмкости, 300+ транзакций

components/
  ui/                       Базовые примитивы (Button, Card, Badge, Select, Sheet, Tabs, Switch…)
  layout/                   Sidebar (desktop), MobileTopBar/BottomNav
  dashboard/                MetricCard, PeriodSelector, PaymentBreakdown, RevenueChart, states
  machines/ liquids/ settings/ telegram/ dev/   Компоненты соответствующих разделов

tests/
  unit/                     Vitest — аналитика, идемпотентность, state machine, offline-детект, mock Vendotek
  e2e/                      Playwright — сквозной путь пользователя

scripts/worker.ts           Фоновый воркер (offline-контроллеры + ежедневный отчёт по расписанию)
```

## Технологический стек

Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS v4 · Radix UI ·
Recharts · PostgreSQL · Prisma 6 · Zod · React Hook Form · bcryptjs + jose
(сессии) · Telegram Bot API · Vitest · Playwright · Docker.

> Почему не Next.js 16 / Prisma 7 / next-auth v5, хотя это «последние»
> версии? На момент разработки они вносят breaking changes, слабо
> задокументированные в общедоступных источниках на момент реализации.
> Выбраны последние **стабильные и хорошо задокументированные** версии
> (осознанное инженерное решение, не забывчивость).

## Быстрый старт

```bash
npm install
cp .env.example .env
docker compose up -d postgres
npm run db:migrate:dev   # применяет миграции к DATABASE_URL из .env
npm run db:seed          # demo-данные: 5 автоматов, 22 ёмкости, 300+ транзакций
npm run dev
```

Откройте http://localhost:3000 → перенаправит на `/login`.

**Demo-вход:** `owner@dryfog.local` / `dryfog2026`

## Переменные окружения

См. [`.env.example`](./.env.example) — там же комментарии к каждой
переменной. Ключевые:

| Переменная                                               | Назначение                                                             |
| -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`                                           | Строка подключения PostgreSQL                                          |
| `AUTH_SECRET`                                            | Подпись сессионных JWT-cookie (обязательно сменить в production)       |
| `TELEGRAM_BOT_TOKEN`                                     | Токен бота. Не задан → mock-режим (сообщения только логируются)        |
| `VENDOTEK_API_URL` / `VENDOTEK_API_KEY`                  | Реальный API Vendotek. Не заданы → используется Mock                   |
| `IOT_SECRET` / `CRON_SECRET`                             | Секреты служебных эндпоинтов для внешнего планировщика                 |
| `DEMO_MODE`                                              | `true` → MockVendotekAdapter + доступен `/dev`. В production — `false` |
| `APP_TIMEZONE`                                           | Таймзона для расчёта периодов (по умолчанию `Europe/Moscow`)           |
| `CONTROLLER_OFFLINE_THRESHOLD_MS` / `SENSOR_DEBOUNCE_MS` | Настраиваются также через UI (Настройки → Система)                     |

Секреты (`AUTH_SECRET`, `TELEGRAM_BOT_TOKEN`, `VENDOTEK_API_KEY`,
контроллерные токены) **никогда** не попадают во frontend, localStorage или
Git — только server-side env vars / БД (хэши).

## База данных

PostgreSQL + Prisma. Модель (см. `prisma/schema.prisma`): `User`, `Machine`,
`VendotekTerminal`, `Transaction`, `Container`, `Liquid`, `Sensor`,
`Controller`, `SensorReading`, `MachineEvent`, `Notification`,
`TelegramAccount`, `IntegrationLog`, `SystemSetting`.

Деньги хранятся как целые копейки (`Int`), не float (`lib/money.ts`).

```bash
npm run db:migrate:dev   # новая миграция в разработке
npm run db:migrate       # применить существующие миграции (production/CI)
npm run db:seed
npm run db:studio        # Prisma Studio
```

## Vendotek

**В `docs/` на момент реализации не обнаружено официальной API-документации
Vendotek VN/TMS/VTK** (REQUIRES API DOCUMENTATION). Согласно требованиям
проекта, ничего не придумано: URL, endpoint-ы, поля запроса/ответа реального
API не реализованы.

Вместо этого:

- `lib/vendotek/types.ts` — нормализованный доменный контракт (`VendotekAdapter`)
- `lib/vendotek/mock-adapter.ts` — `MockVendotekAdapter`, на котором полностью
  работает приложение в `DEMO_MODE=true` (5 терминалов, 300+ транзакций за 30 дней,
  разные способы оплаты/статусы)
- `lib/vendotek/real-adapter.ts` — заготовка `RealVendotekAdapter` с тем же
  контрактом и `TODO REQUIRES API DOCUMENTATION` на каждом методе
- `lib/vendotek/factory.ts` — единственная точка переключения Mock ↔ Real

Когда появится документация: реализовать методы `RealVendotekAdapter`,
задать `VENDOTEK_API_URL`/`VENDOTEK_API_KEY`, выставить `DEMO_MODE=false`.
Frontend и бизнес-логика при этом не меняются.

Синхронизация идемпотентна: `Transaction.externalId` имеет `UNIQUE`-индекс,
upsert не создаёт дублей (см. `lib/vendotek/service.ts`, тест
`tests/unit/transaction-idempotency.test.ts`).

## Telegram

`lib/telegram/service.ts` — низкоуровневая отправка (mock-режим без
`TELEGRAM_BOT_TOKEN` — сообщения только логируются, остальная система
продолжает работать, §103).

Команды бота (`lib/telegram/commands.ts`): `/start /status /today /week
/month /year /machines`. Webhook: `POST /api/v1/telegram/webhook` (настройте
`setWebhook` на этот URL; опционально `TELEGRAM_WEBHOOK_SECRET` для проверки
заголовка `X-Telegram-Bot-Api-Secret-Token`).

Ежедневный отчёт: время хранится в `TelegramAccount.dailyReportTime`
(по умолчанию `08:30`), отправляется воркером (`scripts/worker.ts`) либо
вручную из UI (`/telegram` → «Отправить отчёт сейчас»), либо через
`POST /api/v1/telegram/daily-report` с заголовком `x-cron-secret`.

Уведомления о низком уровне жидкости и офлайн-контроллерах используют state
machine (текущий статус хранится в БД), поэтому один и тот же переход не
дублирует уведомления (§46) — см.
`tests/unit/low-level-state-machine.test.ts`.

## IoT

Независимый контур, не зависящий от Vendotek (§47). Конкретный физический
контроллер не зафиксирован (ASSUMPTION: ESP32-совместимое промышленное
решение — REQUIRES HARDWARE TEST).

```
POST /api/v1/iot/heartbeat   { controllerId, secret, timestamp, firmwareVersion?, status? }
POST /api/v1/iot/sensors     { controllerId, secret, timestamp, sensors: [{ sensorId, state }] }
```

- Аутентификация — `controllerId` (deviceId) + секрет, хэш секрета хранится
  через bcrypt (`Controller.authTokenHash`). Ротация — «Настройки → Контроллеры
  → Ротация секрета».
- Debounce (`sensorDebounceMs`, настраивается в БД/UI) — быстро
  повторяющиеся противоречивые показания игнорируются как дребезг сигнала.
  Точное значение — REQUIRES HARDWARE TEST.
- Контроллер без heartbeat дольше `controllerOfflineThresholdMs` помечается
  `OFFLINE` (`checkOfflineControllers`, вызывается воркером раз в минуту либо
  вручную через `POST /api/v1/iot/check-offline` с заголовком `x-iot-secret`).
- XKC-Y25 — дискретный датчик контрольного уровня, **не измеряет процент**.
  UI никогда не показывает "73%" — только «Выше минимального уровня» /
  «Требуется пополнение» (§31).

Пока физического контроллера нет — используйте `/dev` (только при
`DEMO_MODE=true`, недоступен в production) для симуляции heartbeat, показаний
датчиков, offline/online контроллера и тестовых продаж.

## PWA

`public/manifest.webmanifest`, `public/sw.js` (cache-first для статики,
API/страницы всегда из сети), иконки в `public/icons/`. Регистрация — клиентский
компонент `components/pwa/register-sw.tsx`, подключён в корневом layout.
Установка на телефон — через меню браузера «Добавить на главный экран».

## Docker

```bash
docker compose up -d postgres     # только БД для разработки
# или полный стек:
docker compose up -d --build      # postgres + app + worker
```

`docker-compose.yml` поднимает `postgres`, `app` (Next.js) и `worker`
(фоновая проверка offline-контроллеров + ежедневные отчёты по расписанию).
После первого старта выполните миграции и seed внутри контейнера `app`:

```bash
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed
```

> Сборка Docker-образа не была проверена в среде разработки (нет доступа к
> Docker daemon в песочнице) — перед первым запуском в production
> рекомендуется собрать образ локально и убедиться, что build проходит.

## Тестирование

```bash
npm run test        # Vitest — модульные/интеграционные тесты (требуют тестовую БД)
npm run test:e2e     # Playwright — сквозной путь пользователя (требует собранное приложение)
```

Unit-тесты используют отдельную БД `DATABASE_URL` из `.env.test` (не путать
с dev-базой). Перед первым запуском примените к ней миграции:

```bash
createdb dryfog_test   # или через docker/psql
DATABASE_URL="postgresql://user:pass@localhost:5432/dryfog_test" npx prisma migrate deploy
npm run test
```

Покрыто (§79-81): расчёт аналитики (revenue/salesCount/averageCheck/оплаты),
отсутствие фиктивного % сравнения без базы, идемпотентность синхронизации
Vendotek, state machine LOW_LEVEL↔NORMAL и отсутствие повторных уведомлений,
детект offline-контроллера, MockVendotekAdapter (детерминированность,
уникальность externalId, объём данных).

E2E (`npm run test:e2e`) поднимает production-сборку на порту 3100 и
проверяет путь: логин → главная → автоматы → карточка автомата → аналитика →
жидкости → настройки, а также редирект неавторизованного пользователя на
`/login`.

## Deployment

```bash
npm run build
npm run start
```

или через Docker (см. выше). Обязательно перед production:

- `DEMO_MODE=false` (отключает Mock Vendotek и `/dev`)
- новый случайный `AUTH_SECRET`
- реальные `TELEGRAM_BOT_TOKEN`, `IOT_SECRET`, `CRON_SECRET`
- HTTPS перед приложением (reverse proxy / платформа деплоя)
- внешний планировщик (cron) на `POST /api/v1/iot/check-offline` и
  `POST /api/v1/telegram/daily-report` **либо** запущенный `worker`-сервис

Подробности по объёму реализации, что реально работает, а что требует
API-документации Vendotek или тестов на физическом оборудовании — см.
[`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md).
