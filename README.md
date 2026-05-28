# Elite Fitness — коротка інструкція та структура проекту

Цей файл — єдиний активний `README.md` проєкту. Усі попередні `.md`-файли переміщені в `docs/archived_markdowns/` для збереження історії.

Мета: швидко зорієнтувати розробника або рев’юера в архітектурі, як запустити сервіси локально та де шукати детальну документацію.
## 📊 Матеріали для захисту/презентації

Готові матеріали для захисту проекту:
- **[SWOT Analysis](docs/SWOT_ANALYSIS.md)** — Повний SWOT-аналіз проекту
- **[Lean Canvas](docs/LEAN_CANVAS.md)** — Бізнес-модель на одному аркуші
- **[Pitch Speech](docs/PITCH_SPEECH.md)** — Виступ на 2 хвилини з питаннями
- **[Presentation Structure](docs/PRESENTATION_STRUCTURE.md)** — Структура 5-слайдової презентації
Коротка структура:

```
fitness-center-automation/
├── backend/              # Express.js API (порт 3000)
├── web/                  # React admin panel (Vite)
├── mobile/               # React Native (Expo)
├── desktop/              # Electron client
├── shared/               # Shared types & validators
├── infra/                # Docker & Kubernetes
├── scripts/              # Utility scripts
├── docs/                 # Documentation & archived markdowns
└── README.md             # Main documentation (this file)
```

Швидкий старт:

1. Встановлення залежностей (кореневий приклад):

```bash
git clone <repo-url>
cd fitness-center-automation

# Backend
cd backend && npm install

# Web
cd ../web && npm install

# Mobile
cd ../mobile && npm install
```

2. Налаштування бази даних (у `backend/`):

```bash
cp .env.example .env
# Встановити DATABASE_URL та JWT_SECRET
npx prisma migrate dev
npx prisma db seed
```

3. Запуск проекту (локально):

```bash
# Backend
cd backend && npm run dev

# Web
cd ../web && npm run dev

# Mobile (Expo)
cd ../mobile && npx expo start
```

Документація та плани:
- План реорганізації файлів: `/docs/archived_markdowns/RESTRUCTURE_PLAN_ACTIVE.md`.
- Архив markdown-файлів: `/docs/archived_markdowns/`.
- Детальна API-документація (архів): `/docs/archived_markdowns/ROOT_README.md`

Якщо потрібно, можу автоматично створити `backend/README.md`, `web/README.md`, `mobile/README.md` з короткими інструкціями.

---


## 🔧 Конфігурація

### API Base URL (mobile/config.js)

```javascript
// Змінюй тільки цей рядок якщо IP Mac змінився
const MAC_IP = "192.168.31.206";

export const API_BASE =
  Platform.OS === "web"
    ? "http://localhost:3000"
    : `http://${MAC_IP}:3000`;
```

#### Як знайти IP Mac

```bash
# macOS
ipconfig getifaddr en0

# Linux
hostname -I | awk '{print $1}'
```

#### Для різних середовищ

| Середовище | URL |
|-----------|-----|
| iOS Simulator | `http://localhost:3000` |
| Android Emulator | `http://10.0.2.2:3000` |
| Фізичний пристрій | `http://<IP_MAC>:3000` |
| Web | `http://localhost:3000` |

### Backend (.env)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/fitcenter"
JWT_SECRET="your-secret-key-here"
PORT=3000
ANTHROPIC_API_KEY="sk-ant-..."
```

### Expo (mobile/app.json)

```json
{
  "expo": {
    "name": "Elite Fitness",
    "platforms": ["ios", "android", "web"],
    "sdkVersion": "54.0.0"
  }
}
```

---

## 🧩 Компоненти мобільного додатку

### Екрани (Screens)

#### HomeScreen
- Hero-секція з кнопкою «Переглянути тарифи ↓» (скролить до планів)
- Статистика центру (5000+ клієнтів, 25+ тренерів тощо)
- Список преміум-можливостей
- Картки абонементів (PlanCard)

#### ClassesScreen
- Список занять (6 типів) з розкладом
- Рівень складності, інструктор, кількість місць
- Кнопка «Записатись» → відкриває booking modal

#### BookingsScreen
- Список активних бронювань з бекенду
- Статуси: підтверджено / очікує
- Кнопка скасування

#### ProfileScreen
- **Незалогінений:** форма входу / реєстрації
- **Залогінений:** аватар, ім'я, бейдж типу абонементу, меню налаштувань

#### FitnessScreen *(screens/FitnessScreen.js)*
- Категорії тренувань
- Деталі вправ з відео (YouTube)

#### WorkoutPlanScreen *(screens/WorkoutPlanScreen.js)*
- Плани тренувань по дням
- YouTube-відео для кожної вправи

#### NutritionScannerScreen *(screens/NutritionScannerScreen.js)*
- Фото їжі через камеру або галерею
- Розпізнавання через LogMeal API
- Відображення КБЖВ (калорії, білки, жири, вуглеводи)

#### AIChatScreen *(у App.js)*
- Чат з AI-тренером
- Швидкі питання (Quick Actions)
- Авто-скролінг до нових повідомлень

#### QRScannerScreen *(screens/QRScannerScreen.js)*
- Сканування QR-коду камерою
- Режими Check-In / Check-Out
- Success/Error сповіщення

#### MyQRCodeScreen *(screens/MyQRCodeScreen.js)*
- Особистий QR-код користувача
- Статистика відвідувань
- Pull-to-refresh

### Компоненти (у App.js)

#### PlanCard
```javascript
<PlanCard plan={plan} onSelect={(id, duration, price) => ...} />
```
- Вибір тривалості: 1 / 6 / 12 місяців
- Відображення знижок для довших термінів
- Кнопка «Обрати»

#### PremiumGate
```javascript
<PremiumGate onUpgrade={handleSelectPlan} currentTab="nutrition" />
```
- Показується якщо функція вимагає Premium+
- Кнопки з цінами: «⭐ Преміум — 2 000₴/міс» та «👑 VIP — 3 500₴/міс»
- Посилання «Назад на головну»

#### MiniCalendar
```javascript
<MiniCalendar selectedDate={bookDate} onSelect={(date) => setBookDate(date)} />
```
- Вибір дати бронювання
- Заблоковані минулі дати
- Українська локалізація

### Стилі

```javascript
// Кнопки
s.btnPrimary      // Зелена основна кнопка
s.btnOutline      // Обведена кнопка
s.btnBook         // Маленька кнопка запису

// Картки
s.classCard       // Картка класу
s.bookingCard     // Картка бронювання
s.memberCard      // Картка абонементу

// Типографіка
s.pageTitle       // 26px bold
s.sectionTitle    // 24px bold
s.pageSubtitle    // 13px muted

// Таби
s.tabBar          // Bottom navigation
s.tabItem         // Елемент таба
s.tabLabel        // Текст таба
```

---

## 📷 QR-система відвідування

### Як це працює

```
Користувач відкриває QR в профілі
         ↓
Адмін сканує QR через камеру або веб
         ↓
POST /api/gym-check-ins/check-in { qrCode }
         ↓
Система фіксує час, рахує тривалість
         ↓
POST /api/gym-check-ins/check-out { qrCode }
```

### Генерація QR для існуючих користувачів

```bash
cd backend
npx ts-node scripts/generateQRCodes.ts
```

### Структура QR-коду

```
FITCENTER-{userId}-{randomString}
```

---

## 🗄️ База даних

### Основні таблиці (Prisma schema)

```prisma
model User {
  id             String   @id @default(cuid())
  email          String   @unique
  name           String
  password       String
  phone          String?
  role           Role     @default(USER)
  membershipType String   @default("BASIC")
  qrCode         String?  @unique
  createdAt      DateTime @default(now())
}

model Class {
  id         String   @id @default(cuid())
  name       String
  instructor String
  schedule   String
  capacity   Int
  level      String
  bookings   Booking[]
}

model Booking {
  id        String   @id @default(cuid())
  userId    String
  classId   String
  date      DateTime
  status    String   @default("pending")
  user      User     @relation(...)
  class     Class    @relation(...)
}

model GymCheckIn {
  id           String    @id @default(cuid())
  userId       String
  checkInTime  DateTime  @default(now())
  checkOutTime DateTime?
  duration     Int?      // хвилини
  method       String    @default("QR_CODE")
}

model Attendance {
  id           String   @id @default(cuid())
  userId       String
  classId      String
  date         DateTime
  present      Boolean
  checkInTime  DateTime?
}
```

### Корисні команди Prisma

```bash
cd backend

# Міграція після зміни схеми
npx prisma migrate dev --name <назва>

# Prisma Studio (GUI для бази)
npx prisma studio

# Оновити клієнт
npx prisma generate

# Запустити seed
npx prisma db seed
```

---

## 🔑 Управління користувачами

### Зробити користувача адміном

```bash
cd backend
npx ts-node scripts/makeAdmin.ts user@example.com
```

---

## 🚀 Запуск в продакшн

### Docker

```bash
cd infra/docker
docker-compose up -d
```

### Kubernetes

```bash
kubectl apply -f infra/k8s/deployment.yaml
```

---

## 🐛 Вирішення проблем

### «Network request failed» у мобільному

1. Переконайтесь що backend запущений: `lsof -ti :3000`
2. Оновіть `MAC_IP` в `mobile/config.js`
3. Пристрій та комп'ютер мають бути в одній WiFi мережі
4. Перевірте firewall

### Expo не запускається

```bash
# Очистити кеш
cd mobile && npx expo start --clear

# Якщо порт зайнятий
lsof -ti :8082 | xargs kill -9
npx expo start --port 8082
```

### Backend не стартує

```bash
# Перевірити чи PostgreSQL запущений
pg_isready

# Перевірити .env
cat backend/.env

# Перегенерувати Prisma Client
cd backend && npx prisma generate
```

### Metro bundler завис

```bash
pkill -9 -f "metro"
pkill -9 -f "expo"
cd mobile && npx expo start --clear
```

### TypeScript помилки в VS Code

Перезапустіть TypeScript сервер: `Cmd+Shift+P` → «TypeScript: Restart TS Server»

---

## 📊 Корисні команди

```bash
# ── Backend ──────────────────────────────
cd backend
npm run dev                          # Dev сервер (порт 3000)
npx prisma studio                    # GUI для БД
npx prisma migrate dev               # Нова міграція
npx ts-node scripts/generateQRCodes.ts  # Генерувати QR

# ── Mobile ───────────────────────────────
cd mobile
npx expo start --port 8082           # Expo dev сервер
npx expo start --clear               # З очисткою кешу

# ── Web ──────────────────────────────────
cd web
npm run dev                          # Dev сервер (порт 5173)
npm run build                        # Production build

# ── Перевірки ────────────────────────────
lsof -ti :3000                       # Чи працює backend
lsof -ti :8082                       # Чи працює Expo
ipconfig getifaddr en0               # IP Mac
```

---

## 🔐 Безпека

- JWT токени з терміном дії 7 днів
- bcrypt хешування паролів (salt rounds: 10)
- Role-based access control (USER / ADMIN)
- Унікальні QR-коди для кожного користувача
- Захист від подвійного check-in

---

## 🔮 Плани розвитку

- [ ] Push-сповіщення (Firebase)
- [ ] Apple Wallet / Google Pay
- [ ] Біометрична авторизація
- [ ] Графіки прогресу
- [ ] Автоматичний check-out
- [ ] SMS/Email повідомлення
- [ ] Інтеграція з Google Calendar
- [ ] Stripe оплата
- [ ] Мультимовність
- [ ] Dark/Light theme switch

---

**Версія:** 2.0.0 · **Оновлено:** Березень 2026 · **Статус:** In Development 🚧

*Зроблено з ❤️ для Elite Fitness Center*
