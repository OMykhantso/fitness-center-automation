#!/bin/bash

# Fitness Center Automation - Start All Services
# This script starts all components in separate terminal tabs/windows

echo "🚀 Starting Fitness Center Automation..."
echo ""

# Check if we're on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🍎 Detected macOS - Opening in Terminal tabs..."
    
    # Backend
    osascript -e 'tell application "Terminal" to do script "cd '$PWD'/backend && npm run dev"'
    
    # Web
    sleep 2
    osascript -e 'tell application "Terminal" to do script "cd '$PWD'/web && npm run dev"'
    
    # Mobile (Expo Web on port 8081)
    sleep 2
    osascript -e 'tell application "Terminal" to do script "cd '$PWD'/mobile && npx expo start --web"'
    
    echo "✅ All services started in separate Terminal tabs"
    
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "🐧 Detected Linux - Starting services..."
    
    # Try to use gnome-terminal if available
    if command -v gnome-terminal >/dev/null 2>&1; then
        gnome-terminal --tab -- bash -c "cd $PWD/backend && npm run dev; exec bash"
        gnome-terminal --tab -- bash -c "cd $PWD/web && npm run dev; exec bash"
        gnome-terminal --tab -- bash -c "cd $PWD/mobile && npx expo start --web; exec bash"
        echo "✅ All services started in gnome-terminal tabs"
    else
        echo "⚠️  Please start services manually:"
        echo "   Terminal 1: cd backend && npm run dev"
        echo "   Terminal 2: cd web && npm run dev"
        echo "   Terminal 3: cd mobile && npx expo start --web"
    fi
    
else
    echo "⚠️  Unsupported OS. Please start services manually:"
    echo ""
    echo "Terminal 1 - Backend:"
    echo "  cd backend && npm run dev"
    echo ""
    echo "Terminal 2 - Web:"
    echo "  cd web && npm run dev"
    echo ""
    echo "Terminal 3 - Mobile (Web):"
    echo "  cd mobile && npx expo start --web"
fi

echo ""
echo "📱 Access points:"
echo "   Backend:     http://localhost:3000"
echo "   Web Admin:   http://localhost:5173"
echo "   Mobile App:  http://localhost:8081"
echo ""
echo "💡 To stop services: Press Ctrl+C in each terminal"
