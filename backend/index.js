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
const runnerRooms = new Map(); // New: Runner game rooms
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

  // ===== QUIZ GAME EVENTS =====
  
  // Create a new quiz room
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
    
    console.log(`Quiz room created: ${roomCode}`);
    socket.emit('roomCreated', { roomCode, questions: room.questions });
  });

  // Join a quiz room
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
    players.set(socket.id, { roomCode, playerName, gameType: 'quiz' });

    // Broadcast to all players in the room
    io.to(roomCode).emit('playerJoined', {
      players: room.players,
      scores: room.scores
    });

    console.log(`Player ${playerName} joined quiz room ${roomCode}`);
  });

  // Start the quiz game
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

    console.log(`Quiz game started in room ${roomCode}`);
  });

  // Submit quiz answer
  socket.on('submitAnswer', ({ roomCode, answer }) => {
    const room = rooms.get(roomCode);
    const playerData = players.get(socket.id);
    
    if (!room || !playerData) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player || player.hasAnswered) return;

    player.currentAnswer = answer;
    player.hasAnswered = true;

    console.log(`Player ${playerData.playerName} answered: ${answer}`);
  });

  // ===== RUNNER GAME EVENTS =====
  
  // Create a new runner race room
  socket.on('createRunnerRoom', () => {
    let roomCode;
    do {
      roomCode = generateRoomCode();
    } while (runnerRooms.has(roomCode));

    const room = {
      roomCode,
      host: socket.id,
      players: [],
      gameState: 'waiting', // waiting, countdown, racing, finished
      startTime: null,
      raceTimer: null,
      finishedCount: 0,
      raceDistance: 100, // SMOOTS 100m dash
      countdownTimer: null,
      raceStarted: false
    };

    runnerRooms.set(roomCode, room);
    socket.join(roomCode);
    
    console.log(`🏃‍♂️ Runner room created: ${roomCode}`);
    socket.emit('roomCreated', { roomCode });
  });

  // Join a runner race room
  socket.on('joinRunnerRoom', ({ roomCode, playerName }) => {
    const room = runnerRooms.get(roomCode);
    
    if (!room) {
      socket.emit('error', { message: 'Race room not found' });
      return;
    }

    if (room.gameState !== 'waiting') {
      socket.emit('error', { message: 'Race already in progress' });
      return;
    }

    if (room.players.length >= 8) {
      socket.emit('error', { message: 'Race room is full' });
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
      distance: 0,
      finishTime: null,
      position: null,
      isCurrentPlayer: true
    };

    room.players.push(player);
    
    socket.join(roomCode);
    players.set(socket.id, { roomCode, playerName, gameType: 'runner' });

    // Broadcast to all players in the room
    io.to(roomCode).emit('playerJoined', {
      players: room.players
    });

    console.log(`Player ${playerName} joined runner room ${roomCode}`);
  });

  // Start the runner race with SMOOTS-style countdown
  socket.on('startRunnerRace', ({ roomCode }) => {
    const room = runnerRooms.get(roomCode);
    
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Not authorized' });
      return;
    }

    if (room.players.length < 1) {
      socket.emit('error', { message: 'Need at least 1 racer to start' });
      return;
    }

    // Start countdown sequence
    room.gameState = 'countdown';
    
    // Reset player states for race
    room.players.forEach(player => {
      player.distance = 0;
      player.finishTime = null;
      player.position = null;
      player.swipeSpeed = 0;
      player.swipeCount = 0;
      player.streak = 0;
      player.momentum = 1;
      player.lastUpdate = Date.now();
      player.lastSwipeTime = Date.now();
    });

    // SMOOTS-style countdown: "Ready... Set... GO!"
    let countdownStep = 0;
    const countdownMessages = ['Ready...', 'Set...', 'GO!'];
    
    const runCountdown = () => {
      if (countdownStep < countdownMessages.length) {
        const message = countdownMessages[countdownStep];
        const isGo = countdownStep === 2;
        
        io.to(roomCode).emit('countdown', {
          message,
          step: countdownStep + 1,
          total: countdownMessages.length,
          isGo
        });
        
        countdownStep++;
        
        if (countdownStep < countdownMessages.length) {
          room.countdownTimer = setTimeout(runCountdown, 1000);
        } else {
          // Start the actual race
          room.gameState = 'racing';
          room.startTime = Date.now();
          room.raceStarted = true;
          
          io.to(roomCode).emit('raceStarted', {
            startTime: room.startTime
          });
          
          console.log(`🏁 Runner race started in room ${roomCode} with ${room.players.length} racers`);
        }
      }
    };
    
    // Start countdown
    runCountdown();
    console.log(`💯 Countdown started for room ${roomCode}`);
  });

  // SMOOTS-style swipe input handling
  socket.on('swipeInput', ({ roomCode, swipeData }) => {
    const room = runnerRooms.get(roomCode);
    const playerData = players.get(socket.id);
    
    if (!room || !playerData || room.gameState !== 'racing') return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const currentTime = Date.now();
    const { velocity, direction, distance: swipeDistance } = swipeData;
    
    // SMOOTS-style physics calculations
    const timeDelta = (currentTime - (player.lastSwipeTime || currentTime)) / 1000;
    player.lastSwipeTime = currentTime;
    
    // Calculate momentum and speed based on swipe velocity
    const baseSpeed = Math.min(velocity * 0.02, 3); // Max 3m per swipe
    let speedMultiplier = 1;
    
    // Streak system (SMOOTS style)
    const timeSinceLastSwipe = currentTime - (player.lastUpdate || 0);
    if (timeSinceLastSwipe < 500 && velocity > 100) {
      player.streak = Math.min((player.streak || 0) + 1, 10);
      speedMultiplier = 1 + (player.streak * 0.1); // Up to 2x multiplier
    } else if (timeSinceLastSwipe > 1000) {
      player.streak = Math.max((player.streak || 0) - 1, 0);
    }
    
    // Apply momentum and calculate distance gain
    const distanceGain = baseSpeed * speedMultiplier;
    player.distance = Math.min(100, (player.distance || 0) + distanceGain);
    
    // Update stats
    player.swipeCount = (player.swipeCount || 0) + 1;
    player.currentSpeed = velocity;
    player.momentum = speedMultiplier;
    player.lastUpdate = currentTime;
    
    // Check for finish
    if (player.distance >= 100 && !player.finishTime) {
      player.finishTime = currentTime - room.startTime;
      room.finishedCount = (room.finishedCount || 0) + 1;
      player.finishPosition = room.finishedCount;
      
      // Emit finish event
      io.to(roomCode).emit('playerFinished', {
        playerId: player.id,
        playerName: player.name,
        finishTime: player.finishTime,
        position: player.finishPosition
      });
      
      // Check if race is complete
      if (room.finishedCount === room.players.length) {
        setTimeout(() => endRunnerRace(roomCode), 2000);
        return;
      }
    }
    
    // Send individual progress update
    socket.emit('progressUpdate', {
      distance: player.distance,
      speed: player.currentSpeed || 0,
      streak: player.streak || 0,
      momentum: player.momentum || 1,
      swipeCount: player.swipeCount || 0
    });
    
    // Broadcast to all players in room for live tracking
    const playersUpdate = room.players.map(p => ({
      id: p.id,
      name: p.name,
      distance: p.distance || 0,
      streak: p.streak || 0,
      position: p.finishPosition || 0,
      isFinished: !!p.finishTime
    }));
    
    io.to(roomCode).emit('raceUpdate', {
      players: playersUpdate,
      timestamp: currentTime
    });

    console.log(`🏃‍♂️ ${playerData.playerName}: ${player.distance.toFixed(1)}m, Speed: ${velocity}, Streak: ${player.streak || 0}`);
  });

  // End the runner race
  function endRunnerRace(roomCode) {
    const room = runnerRooms.get(roomCode);
    if (!room) return;

    room.gameState = 'finished';
    
    // Calculate final positions
    const sortedPlayers = [...room.players].sort((a, b) => {
      if (a.finishTime === null && b.finishTime === null) return 0;
      if (a.finishTime === null) return 1;
      if (b.finishTime === null) return -1;
      return a.finishTime - b.finishTime;
    });

    // Assign positions
    sortedPlayers.forEach((player, index) => {
      player.position = index + 1;
    });

    // Send final results
    io.to(roomCode).emit('raceFinished', {
      finalResults: sortedPlayers
    });

    console.log(`Runner race ended in room ${roomCode}`);
  }

  // ===== QUIZ GAME HELPER FUNCTIONS =====
  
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

  // End the quiz game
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

    console.log(`Quiz game ended in room ${roomCode}`);
  }

  // ===== DISCONNECT HANDLING =====
  
  // Disconnect handling
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    
    const playerData = players.get(socket.id);
    if (playerData) {
      // Handle quiz game disconnect
      if (playerData.gameType === 'quiz') {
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
      }
      
      // Handle runner game disconnect
      if (playerData.gameType === 'runner') {
        const room = runnerRooms.get(playerData.roomCode);
        if (room) {
          // Remove player from room
          room.players = room.players.filter(p => p.id !== socket.id);
          
          // If host left, end the race
          if (room.host === socket.id) {
            if (room.gameState === 'racing') {
              clearTimeout(room.raceTimer);
            }
            io.to(playerData.roomCode).emit('hostLeft', { message: 'Host left the race' });
            runnerRooms.delete(playerData.roomCode);
          } else {
            // Update remaining players
            io.to(playerData.roomCode).emit('playerJoined', {
              players: room.players
            });
          }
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
  console.log(`🏃‍♂️ Runner game server ready!`);
});
