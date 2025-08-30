#!/bin/bash

echo "🚀 Setting up Multiplayer Quiz Game..."
echo "======================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16 or higher is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install backend dependencies
echo "🔧 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "🎨 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the game:"
echo "1. Start the backend: npm run backend"
echo "2. Start the frontend: npm run frontend"
echo "3. Or run both: npm run dev"
echo ""
echo "The game will be available at:"
echo "- Screen Page (PC/TV): http://localhost:3000"
echo "- Backend API: http://localhost:3001"
echo ""
echo "🎮 Happy gaming!"
