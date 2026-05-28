# Mobile — React Native + Expo

Мобільний додаток для клієнтів Elite Fitness, побудований на React Native + Expo.

## Швидкий старт

```bash
cd mobile

# Встановлення залежностей
npm install

# Запуск Expo (очиститися кеш)
npx expo start --clear

# Виберіть опцію:
# - w — веб (локально)
# - i — iOS симулятор
# - a — Android емулятор
# - s — зканувати QR на телефон (Expo Go app)
```

## Структура

```
├── App.js              # головний компонент
├── app.json            # конфіг Expo
├── screens/            # екрани застосунку
├── services/           # API клієнт та утиліти
├── hooks/              # React hooks
└── assets/             # зображення та іконки
```

## Екрани

- **Головна** — інформація про клуб, безпереспективні пользователи
- **Заняття** — розклад класів, запис
- **Записи** — мої бронювання
- **Тренування** — мої тренувальні програми
- **Харчування** — аналіз їжі (Premium+)
- **AI-Тренер** — чат з AI (Premium+)
- **Профіль** — дані користувача, налаштування

## Абонементи

- **Basic** — 1 200₴/міс (тренажерна зала, душові)
- **Premium ⭐** — 2 000₴/міс (+ AI-тренер, аналіз харчування)
- **VIP 👑** — 3 500₴/міс (+ персональний тренер, масаж)

## Основні функції

- ✅ Реєстрація / вхід (JWT)
- ✅ Запис на класи
- ✅ QR / NFC check-in / check-out
- ✅ Профіль та статистика
- ✅ AI-тренер (Premium+)
- ✅ Аналіз харчування (Premium+)

## Залежності

- **expo** — фреймворк
- **expo-camera** — доступ до камери
- **expo-barcode-scanner** — сканування QR
- **react-native-youtube-iframe** — відеопрогравач
- **axios** — HTTP клієнт
- **AsyncStorage** — локальне сховище

## Build & Deploy

```bash
# Web preview
npx expo start --web

# EAS Build (для iOS/Android)
npx eas build --platform ios
npx eas build --platform android
```
