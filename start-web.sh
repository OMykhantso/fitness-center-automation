#!/bin/bash
# Start Web Server on Port 5173 (fixed)

PORT=5173

# Kill any existing process on this port
echo "🔍 Перевіримо порт $PORT..."
lsof -ti:$PORT | xargs kill -9 2>/dev/null || true
sleep 1

echo "🌐 Запускаємо Web на порту $PORT..."
cd /Users/sasha/fitness-center-automation/web
npm run dev -- --port $PORT
