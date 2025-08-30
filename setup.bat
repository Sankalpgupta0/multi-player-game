@echo off
echo 🚀 Setting up Multiplayer Quiz Game...
echo ======================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

echo ✅ Node.js version: 
node --version

REM Install root dependencies
echo 📦 Installing root dependencies...
call npm install

REM Install backend dependencies
echo 🔧 Installing backend dependencies...
cd backend
call npm install
cd ..

REM Install frontend dependencies
echo 🎨 Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo ✅ Setup complete!
echo.
echo To start the game:
echo 1. Start the backend: npm run backend
echo 2. Start the frontend: npm run frontend
echo 3. Or run both: npm run dev
echo.
echo The game will be available at:
echo - Screen Page (PC/TV): http://localhost:3000
echo - Backend API: http://localhost:3001
echo.
echo 🎮 Happy gaming!
pause
