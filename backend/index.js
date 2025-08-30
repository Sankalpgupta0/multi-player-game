const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0'; // Listen on all network interfaces

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Load quiz data
const quizData = JSON.parse(fs.readFileSync(path.join(__dirname, 'quizData.json'), 'utf8'));

// Game state storage
const rooms = new Map();
const players = new Map();

// Utility functions
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getRandomQuestions(count = 10) {
  const shuffled = [...quizData].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// API Routes
app.get('/api/quiz-data', (req, res) => {
  res.json(quizData);
});

app.get('/api/rooms/:roomCode', (req, res) => {
  const { roomCode } = req.params;
  const room = rooms.get(roomCode);
  if (room) {
    res.json({
      roomCode,
      players: room.players,
      gameState: room.gameState,
      currentQuestion: room.currentQuestion,
      scores: room.scores
    });
  } else {
    res.status(404).json({ error: 'Room not found' });
  }
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Create a new room
  socket.on('createRoom', () => {
    let roomCode;
    do {
      roomCode = generateRoomCode();
    } while (rooms.has(roomCode));

    const room = {
      roomCode,
      host: socket.id,
      players: [],
      gameState: 'waiting', // waiting, playing, finished
      questions: getRandomQuestions(10),
      currentQuestionIndex: 0,
      currentQuestion: null,
      scores: {},
      questionTimer: null,
      startTime: null
    };

    rooms.set(roomCode, room);
    socket.join(roomCode);
    
    console.log(`Room created: ${roomCode}`);
    socket.emit('roomCreated', { roomCode, questions: room.questions });
  });

  // Join a room
  socket.on('joinRoom', ({ roomCode, playerName }) => {
    const room = rooms.get(roomCode);
    
    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }

    if (room.gameState !== 'waiting') {
      socket.emit('error', { message: 'Game already in progress' });
      return;
    }

    if (room.players.length >= 8) {
      socket.emit('error', { message: 'Room is full' });
      return;
    }

    // Check if player name already exists
    if (room.players.some(p => p.name === playerName)) {
      socket.emit('error', { message: 'Player name already taken' });
      return;
    }

    const player = {
      id: socket.id,
      name: playerName,
      score: 0,
      currentAnswer: null,
      hasAnswered: false
    };

    room.players.push(player);
    room.scores[playerName] = 0;
    
    socket.join(roomCode);
    players.set(socket.id, { roomCode, playerName });

    // Broadcast to all players in the room
    io.to(roomCode).emit('playerJoined', {
      players: room.players,
      scores: room.scores
    });

    console.log(`Player ${playerName} joined room ${roomCode}`);
  });

  // Start the game
  socket.on('startGame', ({ roomCode }) => {
    const room = rooms.get(roomCode);
    
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Not authorized' });
      return;
    }

    if (room.players.length < 2) {
      socket.emit('error', { message: 'Need at least 2 players to start' });
      return;
    }

    room.gameState = 'playing';
    room.currentQuestionIndex = 0;
    room.currentQuestion = room.questions[0];
    room.startTime = Date.now();

    // Reset player states
    room.players.forEach(player => {
      player.currentAnswer = null;
      player.hasAnswered = false;
    });

    // Send first question to all players
    io.to(roomCode).emit('gameStarted', {
      question: room.currentQuestion,
      questionNumber: 1,
      totalQuestions: room.questions.length
    });

    // Start 10-second timer
    room.questionTimer = setTimeout(() => {
      handleQuestionTimeout(roomCode);
    }, 10000);

    console.log(`Game started in room ${roomCode}`);
  });

  // Submit answer
  socket.on('submitAnswer', ({ roomCode, answer }) => {
    const room = rooms.get(roomCode);
    const playerData = players.get(socket.id);
    
    if (!room || !playerData) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player || player.hasAnswered) return;

    player.currentAnswer = answer;
    player.hasAnswered = true;

    // Don't end question early - wait for full timer
    // This ensures all players see the same timing and answers are revealed together
    console.log(`Player ${playerData.playerName} answered: ${answer}`);
  });

  // Handle question timeout
  function handleQuestionTimeout(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;

    const currentQuestion = room.currentQuestion;
    const correctAnswer = currentQuestion.answer;

    // Calculate scores
    room.players.forEach(player => {
      if (player.currentAnswer === correctAnswer) {
        player.score += 10;
        room.scores[player.name] = player.score;
      }
    });

    // Send results to all players
    io.to(roomCode).emit('questionResults', {
      correctAnswer,
      scores: room.scores,
      players: room.players
    });

    // Wait 3 seconds before next question
    setTimeout(() => {
      nextQuestion(roomCode);
    }, 3000);
  }

  // Move to next question
  function nextQuestion(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;

    room.currentQuestionIndex++;
    
    if (room.currentQuestionIndex >= room.questions.length) {
      // Game over
      endGame(roomCode);
      return;
    }

    // Reset player states for next question
    room.players.forEach(player => {
      player.currentAnswer = null;
      player.hasAnswered = false;
    });

    room.currentQuestion = room.questions[room.currentQuestionIndex];
    room.startTime = Date.now();

    // Send next question
    io.to(roomCode).emit('nextQuestion', {
      question: room.currentQuestion,
      questionNumber: room.currentQuestionIndex + 1,
      totalQuestions: room.questions.length
    });

    // Start timer for next question
    room.questionTimer = setTimeout(() => {
      handleQuestionTimeout(roomCode);
    }, 10000);
  }

  // End the game
  function endGame(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;

    room.gameState = 'finished';
    
    // Sort players by score
    const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
    
    io.to(roomCode).emit('gameOver', {
      finalScores: sortedPlayers,
      scores: room.scores
    });

    console.log(`Game ended in room ${roomCode}`);
  }

  // Disconnect handling
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    
    const playerData = players.get(socket.id);
    if (playerData) {
      const room = rooms.get(playerData.roomCode);
      if (room) {
        // Remove player from room
        room.players = room.players.filter(p => p.id !== socket.id);
        delete room.scores[playerData.playerName];
        
        // If host left, end the game
        if (room.host === socket.id) {
          if (room.gameState === 'playing') {
            clearTimeout(room.questionTimer);
          }
          io.to(playerData.roomCode).emit('hostLeft', { message: 'Host left the game' });
          rooms.delete(playerData.roomCode);
        } else {
          // Update remaining players
          io.to(playerData.roomCode).emit('playerJoined', {
            players: room.players,
            scores: room.scores
          });
        }
      }
      
      players.delete(socket.id);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  console.log(`🌐 Accessible from your phone at: http://192.168.0.106:${PORT}`);
  console.log(`🎮 Quiz game server ready!`);
});
