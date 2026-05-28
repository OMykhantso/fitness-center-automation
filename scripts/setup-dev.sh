#!/bin/bash

# Fitness Center Automation - Development Setup Script
# This script sets up and runs all components of the application

set -e  # Exit on error

echo "🏋️  Fitness Center Automation - Development Setup"
echo "=================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo "📋 Checking prerequisites..."
if ! command_exists node; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi

if ! command_exists npm; then
    echo -e "${RED}❌ npm is not installed. Please install npm first.${NC}"
    exit 1
fi

if ! command_exists psql; then
    echo -e "${YELLOW}⚠️  PostgreSQL client not found. Make sure PostgreSQL is installed and running.${NC}"
fi

echo -e "${GREEN}✅ Prerequisites check passed${NC}"
echo ""

# Setup Backend
echo "🔧 Setting up Backend..."
cd backend

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env file not found. Creating from .env.example...${NC}"
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo -e "${YELLOW}⚠️  Please update .env with your actual configuration!${NC}"
    else
        echo -e "${RED}❌ .env.example not found. Please create .env manually.${NC}"
        exit 1
    fi
fi

echo "📦 Installing backend dependencies..."
npm install

echo "🗄️  Setting up database..."
npm run prisma:generate
npm run prisma:migrate || echo -e "${YELLOW}⚠️  Migration might have issues. Check your DATABASE_URL in .env${NC}"

echo "🔑 Generating QR codes for existing users..."
npm run generate-qr || echo -e "${YELLOW}⚠️  QR generation skipped (might be first run)${NC}"

echo -e "${GREEN}✅ Backend setup complete${NC}"
cd ..
echo ""

# Setup Web
echo "🌐 Setting up Web Application..."
cd web

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env file not found. Creating from .env.example...${NC}"
    if [ -f ".env.example" ]; then
        cp .env.example .env
    fi
fi

echo "📦 Installing web dependencies..."
npm install

echo -e "${GREEN}✅ Web application setup complete${NC}"
cd ..
echo ""

# Setup Mobile
echo "📱 Setting up Mobile Application..."
cd mobile

echo "📦 Installing mobile dependencies..."
npm install

echo -e "${GREEN}✅ Mobile application setup complete${NC}"
cd ..
echo ""

# Final instructions
echo ""
echo "=================================================="
echo -e "${GREEN}🎉 Setup Complete!${NC}"
echo "=================================================="
echo ""
echo "📚 Next steps:"
echo ""
echo "1. Configure your .env files:"
echo "   - backend/.env (DATABASE_URL, JWT_SECRET, etc.)"
echo "   - web/.env (VITE_API_URL)"
echo ""
echo "2. Start the applications:"
echo ""
echo "   ${YELLOW}Backend:${NC}"
echo "   cd backend && npm run dev"
echo ""
echo "   ${YELLOW}Web:${NC}"
echo "   cd web && npm run dev"
echo ""
echo "   ${YELLOW}Mobile:${NC}"
echo "   cd mobile && npm start"
echo ""
echo "3. Access the applications:"
echo "   - Backend API: http://localhost:3000"
echo "   - Web App: http://localhost:5173"
echo "   - Mobile: Scan QR code in Expo Go app"
echo ""
echo "📖 For more information:"
echo "   - Quick Start: QUICK_START_QR.md"
echo "   - QR System: QR_CHECKIN_README.md"
echo "   - Summary: IMPLEMENTATION_SUMMARY.md"
echo ""
echo "Happy coding! 🚀"
