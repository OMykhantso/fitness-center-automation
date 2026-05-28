# Scripts — Utility Scripts

Утиліти для управління проєктом та тестовими даними.

## Shell Scripts (root)

- **`start-all.sh`** — запустити всі сервіси одночасно (backend, web, mobile)
- **`start-backend.sh`** — запустити тільки backend
- **`start-web.sh`** — запустити тільки web
- **`start-mobile.sh`** — запустити тільки mobile (Expo)

## Usage

```bash
# Запустити все
./start-all.sh

# Або окремо
./start-backend.sh &
./start-web.sh &
./start-mobile.sh
```

## Backend Scripts (backend/scripts/)

Розташовані в `backend/scripts/` — утиліти для управління базою даних:

```bash
cd backend

# 1. Синхронізація тренерів з назвами інструкторів у заняттях
npx ts-node scripts/syncTrainersFromClasses.ts

# 2. Генерування 100+ українських користувачів
npx ts-node scripts/seedUkrainianUsers.ts

# 3. Генерування 200+ бронювань
npx ts-node scripts/generateBookings.ts

# 4. Генерування записів відвідувань
npx ts-node scripts/generateAttendance.ts

# 5. Генерування QR-кодів для користувачів
npx ts-node scripts/generateQRCodes.ts

# 6. Додавання телефонів до користувачів
npx ts-node scripts/addPhonesToUsers.ts

# 7. Встановлення користувача як адміністратора
npx ts-node scripts/makeAdmin.ts <user-id>

# 8. Встановлення користувача як тренера
npx ts-node scripts/makeTrainer.ts <user-id>
```

## Тестові дані

Всі скрипти генерують облікові записи з паролем: **`password123`**

**Поточна стан:**
- 118+ користувачів (включає адмінів, тренерів, звичайних)
- 15+ класів
- 200+ бронювань
- 84+ записів відвідувань

## Готові облікові записи

```
Admin:
  Email: admin@fitcenter.ua
  Password: password123

User:
  Email: user@fitcenter.ua
  Password: password123
```
