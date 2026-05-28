#!/bin/bash
# Start ALL services with fixed ports - NO CONFLICTS!

echo "🎯 ELITE FITNESS - Automatic Startup"
echo "================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

PORTS=(3000 5173 8081)
SERVICES=("Backend" "Web" "Mobile")

# Check all ports first
echo "📋 Перевіримо портії..."
for port in "${PORTS[@]}"; do
  if lsof -ti:$port > /dev/null 2>&1; then
    echo -e "${RED}❌ Порт $port ЖЕ ЗАЙНЯТИЙ${NC}"
    echo "   Вбиваємо попередній процес..."
    lsof -ti:$port | xargs kill -9 2>/dev/null || true
    sleep 1
  else
    echo -e "${GREEN}✅ Порт $port вільний${NC}"
  fi
done

echo ""
echo "🚀 Запускаємо усі сервери з фіксованими портами..."
echo ""

# Kill all Node processes first
echo "🔄 Перезапускаємо Node процеси..."
killall -9 node 2>/dev/null || true
sleep 2

# Start Backend
echo -e "${BLUE}[1/3]${NC} 🔧 Backend на порту 3000..."
(
  export PORT=3000
  cd /Users/sasha/fitness-center-automation/backend
  npm run dev
) &
BACKEND_PID=$!
sleep 2

# Start Web
echo -e "${BLUE}[2/3]${NC} 🌐 Web на порту 5173..."
(
  cd /Users/sasha/fitness-center-automation/web
  npm run dev -- --port 5173
) &
WEB_PID=$!
sleep 2

# Start Mobile
echo -e "${BLUE}[3/3]${NC} 📱 Mobile на порту 8081..."
(
  cd /Users/sasha/fitness-center-automation/mobile
  npx expo start --web --port 8081
) &
MOBILE_PID=$!
sleep 2

echo ""
echo "================================="
echo -e "${GREEN}✅ ВСІ СЕРВЕРИ ЗАПУЩЕНІ!${NC}"
echo "================================="
echo ""
echo "🔗 Порти:"
echo "   🔧 Backend  → http://localhost:3000"
echo "   🌐 Web     → http://localhost:5173"
echo "   📱 Mobile  → http://localhost:8081"
echo ""
echo "📱 iOS Simulator → http://192.168.31.194:3000"
echo ""
echo "Натисніть Ctrl+C для зупинки всіх сервісів..."
echo ""

# Wait for any process to finish
wait
