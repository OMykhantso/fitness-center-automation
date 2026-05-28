# Web — React Admin Panel

Веб-адмін панель на React 18 + TypeScript + Vite + Tailwind CSS для управління Elite Fitness.

## Швидкий старт

```bash
cd web

# Встановлення залежностей
npm install

# Запуск dev-сервера (порт 5173)
npm run dev
```

## Структура

```
src/
├── main.tsx           # точка входу
├── App.tsx            # головний компонент
├── components/        # переиспользуемые компоненты
├── pages/             # сторінки/маршрути
├── services/          # API клієнт
└── styles/            # глобальні стилі
public/               # статичні файли
```

## Маршрути

**Публічні:**
- `/` — головна сторінка (Hero, Features, Pricing)
- `/contact` — контакти
- `/admin/login` — вхід в адмін-панель

**Адмін-панель (захищені):**
- `/admin` — дашборд
- `/admin/members` — управління членами
- `/admin/classes` — управління класами
- `/admin/bookings` — управління бронюваннями
- `/admin/attendance` — журнал відвідування
- `/admin/ai` — AI-помічник

## Технології

- **React 18** — UI бібліотека
- **TypeScript** — типізація
- **Vite 5.4** — bundler
- **Tailwind CSS** — стилізація
- **React Router v6** — навігація
- **Axios** — HTTP клієнт
- **Lucide React** — іконки

## Сборка

```bash
# Production build
npm run build

# Перевірка типів
npm run type-check
```
