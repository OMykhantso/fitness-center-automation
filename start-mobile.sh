#!/bin/bash
# Start Mobile Server on Port 8081 (fixed)

PORT=8081

# Kill any existing process on this port
echo "🔍 Перевіримо порт $PORT..."
lsof -ti:$PORT | xargs kill -9 2>/dev/null || true
sleep 1

echo "📱 Запускаємо Mobile Expo на порту $PORT..."
cd /Users/sasha/fitness-center-automation/mobile
npx expo start --web --port $PORT
