#!/bin/bash
# Start Backend Server on Port 3000 (fixed)

PORT=3000

# Kill any existing process on this port
echo "🔍 Перевіримо порт $PORT..."
lsof -ti:$PORT | xargs kill -9 2>/dev/null || true
sleep 1

echo "🚀 Запускаємо Backend на portu $PORT..."
cd /Users/sasha/fitness-center-automation/backend

# Set PORT explicitly
export PORT=$PORT
npm run dev
