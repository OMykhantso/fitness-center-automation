# Backend — Express.js API

API сервер для Elite Fitness, побудований на Node.js + Express + TypeScript + Prisma + PostgreSQL.

## Швидкий старт

```bash
cd backend

# Встановлення залежностей
npm install

# Налаштування .env
cp .env.example .env
# Встановити DATABASE_URL та JWT_SECRET в .env

# Міграції бази даних
npx prisma migrate dev

# Seed тестових даних (опціонально)
npx prisma db seed

# Запуск dev-сервера (порт 3000)
npm run dev
```

## Структура

```
src/
├── server.ts           # точка входу
├── controllers/        # обробники запитів
├── routes/             # маршрути
├── middleware/         # middleware (auth, error handling)
└── types/              # TypeScript типи
prisma/
├── schema.prisma       # схема БД
└── migrations/         # міграції
scripts/                # утилітні скрипти
```

## API

- **Base URL:** `http://localhost:3000`
- Документація: див. кореневий `/docs/archived_markdowns/ROOT_README.md` для повного API reference

## Основні ендпойнти

- `POST /api/auth/register` — реєстрація
- `POST /api/auth/login` — вхід
- `GET /api/auth/me` — поточний користувач
- `GET /api/classes` — список класів
- `POST /api/bookings` — бронювання класу
- `GET /api/gym-check-ins/qr-code` — генерація QR для check-in

## Env змінні

- `DATABASE_URL` — строка підключення до PostgreSQL
- `JWT_SECRET` — секретний ключ для JWT
- `NODE_ENV` — `development` або `production`
- `PORT` — порт (за замовчуванням 3000)
