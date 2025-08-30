# Multiplayer Quiz Game

A free, self-hosted multiplayer quiz game similar to AirConsole where players join via mobile devices and play on a shared screen.

## ✨ Features

- **Real-time multiplayer gameplay** using Socket.IO
- **QR code generation** for easy player joining
- **Manual room code entry** for direct access
- **Responsive design** for both screen and mobile controllers
- **Live scoreboard** and leaderboard
- **Up to 8 players** per game session
- **10 questions per game** with countdown timers
- **Mobile controller experience** with haptic feedback

## 🏗️ Tech Stack

- **Frontend**: React.js, Tailwind CSS, React Router, Socket.IO Client
- **Backend**: Node.js, Express.js, Socket.IO
- **Real-time Communication**: Socket.IO
- **QR Code**: react-qr-code
- **Icons**: Lucide React

## 📁 Project Structure

```
game/
├── backend/
│   ├── index.js          # Main server with game logic
│   ├── quizData.json     # 30 quiz questions database
│   └── package.json      # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── ScreenPage.jsx    # PC/TV display page
│   │   │   └── JoinPage.jsx      # Mobile controller page
│   │   ├── App.jsx               # Main app component
│   │   └── index.css             # Tailwind CSS styles
│   ├── public/
│   ├── package.json              # Frontend dependencies
│   ├── tailwind.config.js        # Tailwind configuration
│   └── postcss.config.js         # PostCSS configuration
├── package.json                  # Root project configuration
├── setup.sh                     # macOS/Linux setup script
├── setup.bat                    # Windows setup script
└── README.md                    # This file
```

## 🚀 Quick Setup

### **One-Command Setup**
```bash
# macOS/Linux
./setup.sh

# Windows
setup.bat
```

### **Manual Setup**
```bash
npm run install-all
```

## 🎮 How to Play

### **1. Host Setup (PC/TV)**
- Open the game on PC/TV: `http://localhost:3000`
- **Create New Room**: Click "Create New Room" to generate a room code and QR code
- **Join Existing Room**: Enter a room code to join an existing game

### **2. Player Join (Mobile)**
- **Option A**: Scan the QR code with phone camera
- **Option B**: Manually enter the room code
- Enter your name and wait in the lobby

### **3. Gameplay**
- Host starts the game when ready
- Answer 10 multiple-choice questions with 10-second timers
- Real-time score updates and leaderboard
- Final results and rankings

## 🌐 Access URLs

- **PC/TV (Host)**: `http://localhost:3000`
- **Mobile (Controller)**: `http://192.168.0.106:3000` (your computer's IP)
- **Backend API**: `http://192.168.0.106:3001`

## 🔧 Network Setup

### **Same WiFi Network Required**
- Both devices must be on the same WiFi network
- Your computer's IP: `192.168.0.106`
- Ports 3000 and 3001 must be accessible

### **Firewall Settings**
- Allow Node.js through your firewall
- Or temporarily disable firewall for testing

## 📱 Mobile Controller Features

- **Touch-optimized interface** for mobile devices
- **Haptic feedback** on important events
- **Real-time synchronization** with main screen
- **Responsive design** for all screen sizes
- **Professional controller experience**

## 🎯 Game Features

- **30 pre-built quiz questions** covering various topics
- **Random question selection** for each game
- **Real-time multiplayer** with up to 8 players
- **Live scoreboard** and progress tracking
- **Countdown timers** for each question
- **Final leaderboard** with rankings

## 🚀 Start the Game

### **Option 1: Run Both (Recommended)**
```bash
npm run dev
```

### **Option 2: Run Separately**
```bash
# Terminal 1 - Backend
npm run backend

# Terminal 2 - Frontend  
npm run frontend
```

## 🔧 Customization

### **Add Your Own Questions**
Edit `backend/quizData.json` to add custom questions:
```json
{
  "question": "Your question here?",
  "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
  "answer": 1,
  "category": "Your Category"
}
```

### **Modify Styling**
Edit `frontend/src/index.css` for custom styles and colors.

### **Change Game Settings**
Modify `backend/index.js` for:
- Number of questions per game
- Timer duration
- Maximum players
- Scoring system

## 🌍 Deployment

### **Free Hosting Options**
- **Render**: Automatic deployment with free tier
- **Railway**: Easy deployment with GitHub integration
- **Heroku**: Classic hosting platform
- **Vercel**: Great for frontend deployment

### **Production Setup**
1. Build frontend: `npm run build`
2. Set environment variables
3. Deploy backend to hosting platform
4. Update frontend backend URL
5. Deploy frontend to CDN

## 🆘 Troubleshooting

### **Phone Can't Connect?**
1. **Check firewall settings** - most common issue
2. **Verify same WiFi network**
3. **Use phone as hotspot** as backup
4. **Try ngrok** for external access

### **Port Already in Use?**
```bash
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
```

### **Dependencies Issues?**
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## 📚 API Reference

### **Socket.IO Events**
- `createRoom` - Create new game room
- `joinRoom` - Player joins room
- `playerJoined` - Player list update
- `startGame` - Start quiz game
- `sendQuestion` - Send question to players
- `submitAnswer` - Player submits answer
- `updateScores` - Update scoreboard
- `gameOver` - Game ends

### **HTTP Endpoints**
- `GET /` - Screen page
- `GET /join/:roomCode` - Player join page
- `GET /api/quiz-data` - Quiz questions data

## 🤝 Contributing

Feel free to:
- Add new quiz questions
- Improve the UI/UX
- Add new game features
- Fix bugs and issues
- Enhance mobile experience

## 📄 License

MIT License - Feel free to use and modify!

---

**🎉 Enjoy your multiplayer quiz game!** 🎮
