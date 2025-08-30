import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import QRCode from 'react-qr-code';
import { Users, Play, Trophy, RefreshCw, Monitor, Smartphone, LogIn, Clock, ArrowLeft } from 'lucide-react';
import { getBackendURL, getFrontendURL } from '../utils/networkUtils';

const QuizGame = () => {
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [roomCode, setRoomCode] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState('waiting'); // waiting, playing, finished
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [scores, setScores] = useState({});
  const [finalScores, setFinalScores] = useState([]);
  const [error, setError] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);

  useEffect(() => {
    // Connect to backend using computer's IP address for mobile access
    const backendURL = getBackendURL();
    console.log('Connecting to backend:', backendURL);
    const newSocket = io(backendURL);
    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  // Countdown timer for questions
  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, gameState]);

  useEffect(() => {
    if (!socket) return;

    socket.on('roomCreated', ({ roomCode: code, questions }) => {
      setRoomCode(code);
      setTotalQuestions(questions.length);
      setError('');
      setIsHost(true);
    });

    socket.on('playerJoined', ({ players: newPlayers, scores: newScores }) => {
      setPlayers(newPlayers);
      setScores(newScores);
    });

    socket.on('gameStarted', ({ question, questionNumber: qNum, totalQuestions: total }) => {
      setGameState('playing');
      setCurrentQuestion(question);
      setQuestionNumber(qNum);
      setTotalQuestions(total);
      setTimeLeft(10);
    });

    socket.on('questionResults', ({ correctAnswer, scores: newScores, players: newPlayers }) => {
      setScores(newScores);
      setPlayers(newPlayers);
    });

    socket.on('nextQuestion', ({ question, questionNumber: qNum, totalQuestions: total }) => {
      setCurrentQuestion(question);
      setQuestionNumber(qNum);
      setTotalQuestions(total);
      setTimeLeft(10);
    });

    socket.on('gameOver', ({ finalScores: final, scores: newScores }) => {
      setGameState('finished');
      setFinalScores(final);
      setScores(newScores);
    });

    socket.on('hostLeft', ({ message }) => {
      setError(message);
      setGameState('waiting');
      setRoomCode('');
      setPlayers([]);
      setScores({});
      setIsHost(false);
    });

    return () => {
      socket.off('roomCreated');
      socket.off('playerJoined');
      socket.off('gameStarted');
      socket.off('questionResults');
      socket.off('nextQuestion');
      socket.off('gameOver');
      socket.off('hostLeft');
    };
  }, [socket]);

  const createRoom = () => {
    if (socket) {
      socket.emit('createRoom');
    }
  };

  const joinExistingRoom = () => {
    if (socket && joinRoomCode.trim()) {
      // Redirect to join page
      window.location.href = `/join/${joinRoomCode.trim().toUpperCase()}`;
    }
  };

  const startGame = () => {
    if (socket && roomCode) {
      socket.emit('startGame', { roomCode });
    }
  };

  const resetGame = () => {
    setGameState('waiting');
    setRoomCode('');
    setJoinRoomCode('');
    setPlayers([]);
    setScores({});
    setCurrentQuestion(null);
    setQuestionNumber(0);
    setFinalScores([]);
    setError('');
    setIsHost(false);
    setTimeLeft(10);
  };

  const getJoinUrl = () => {
    if (roomCode) {
      const frontendURL = getFrontendURL();
      return `${frontendURL}/join/${roomCode}`;
    }
    return '';
  };

  if (gameState === 'playing' && currentQuestion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Quiz Game</h1>
            <div className="flex justify-center items-center gap-4 text-lg text-gray-600">
              <span>Question {questionNumber} of {totalQuestions}</span>
              <span className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full">
                Room: {roomCode}
              </span>
            </div>
            
            {/* Countdown Timer */}
            <div className="mt-4 flex items-center justify-center gap-2">
              <Clock className={`w-5 h-5 ${timeLeft <= 3 ? 'text-error-600 animate-pulse' : 'text-gray-600'}`} />
              <span className="text-lg font-medium text-gray-700">
                Time Remaining: <span className={`font-bold ${timeLeft <= 3 ? 'text-error-600' : 'text-primary-600'}`}>{timeLeft}s</span>
              </span>
            </div>
          </div>

          {/* Question Card */}
          <div className="card mb-8">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
              {currentQuestion.question}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {currentQuestion.options.map((option, index) => (
                <div
                  key={index}
                  className="p-4 border-2 border-gray-200 rounded-lg text-center text-lg font-medium text-gray-700 hover:border-primary-300 transition-colors"
                >
                  {option}
                </div>
              ))}
            </div>

            {/* Game State Indicator */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg text-center">
              <div className="flex items-center justify-center gap-2 text-gray-600 mb-2">
                <Users className="w-5 h-5" />
                <span className="font-medium">Players Answering</span>
              </div>
              <p className="text-sm text-gray-500 mb-3">
                Waiting for all players to answer or timer to expire...
              </p>
              
              {/* Answer Progress */}
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(players.filter(p => p.hasAnswered).length / players.length) * 100}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500">
                {players.filter(p => p.hasAnswered).length} of {players.length} players answered
              </p>
            </div>
          </div>

          {/* Player Scores */}
          <div className="card">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6" />
              Players ({players.length}/8)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {players.map((player, index) => (
                <div key={index} className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="font-medium text-gray-800">{player.name}</div>
                  <div className="text-lg font-bold text-primary-600">{player.score}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
              <Trophy className="w-10 h-10 text-yellow-500" />
              Game Over!
            </h1>
            <p className="text-xl text-gray-600">Final Results</p>
          </div>

          {/* Final Leaderboard */}
          <div className="card mb-8">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">Final Leaderboard</h2>
            <div className="space-y-4">
              {finalScores.map((player, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-4 rounded-lg ${
                    index === 0 ? 'bg-yellow-50 border-2 border-yellow-200' :
                    index === 1 ? 'bg-gray-50 border-2 border-gray-200' :
                    index === 2 ? 'bg-orange-50 border-2 border-orange-200' :
                    'bg-white border border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-500' :
                      index === 2 ? 'bg-orange-500' :
                      'bg-blue-500'
                    }`}>
                      {index + 1}
                    </div>
                    <span className="text-lg font-medium text-gray-800">{player.name}</span>
                  </div>
                  <div className="text-2xl font-bold text-primary-600">{player.score}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4">
            <button
              onClick={resetGame}
              className="btn-primary flex items-center gap-2"
            >
              <RefreshCw className="w-5 h-5" />
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Monitor className="w-8 h-8 text-primary-600" />
            <span className="text-primary-600 font-medium text-lg">PC/TV DISPLAY</span>
          </div>
          <h1 className="text-5xl font-bold text-gray-800 mb-4">Multiplayer Quiz Game</h1>
          <p className="text-xl text-gray-600">Host a quiz game or join an existing room!</p>
          
          {/* Back Button */}
          <div className="mt-6">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors px-4 py-2 rounded-lg hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Games
            </button>
          </div>
        </div>

        {!roomCode ? (
          /* Create/Join Room Section */
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Create Room */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Host a Game</h2>
              <p className="text-gray-600 mb-6">
                Create a new room and generate a QR code for players to join
              </p>
              <button
                onClick={createRoom}
                className="btn-primary text-lg px-8 py-4 w-full"
              >
                Create New Room
              </button>
            </div>

            {/* Join Existing Room */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Join a Game</h2>
              <p className="text-gray-600 mb-6">
                Enter a room code to join an existing game
              </p>
              <div className="mb-4">
                <input
                  type="text"
                  value={joinRoomCode}
                  onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                  placeholder="Enter Room Code (e.g., ABC123)"
                  className="input-field text-center text-lg font-mono tracking-wider"
                  maxLength={6}
                />
              </div>
              <button
                onClick={joinExistingRoom}
                disabled={!joinRoomCode.trim()}
                className="btn-success text-lg px-8 py-4 w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <LogIn className="w-5 h-5" />
                Join Room
              </button>
            </div>
          </div>
        ) : (
          /* Room Management Section */
          <div className="grid md:grid-cols-2 gap-8">
            {/* QR Code and Room Info */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Room Code</h2>
              <div className="text-6xl font-bold text-primary-600 mb-4 tracking-wider">
                {roomCode}
              </div>
              <p className="text-gray-600 mb-6">Share this code with players</p>
              
              <div className="bg-white p-6 rounded-lg inline-block mb-4">
                <QRCode
                  value={getJoinUrl()}
                  size={250}
                  level="M"
                  includeMargin={true}
                />
              </div>
              
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2 justify-center">
                  <Smartphone className="w-4 h-4" />
                  Mobile Players
                </h4>
                <p className="text-sm text-blue-700 mb-2">
                  Players scan this QR code with their phones to join as controllers
                </p>
                <p className="text-xs text-blue-600 font-mono">
                  {getJoinUrl()}
                </p>
              </div>
            </div>

            {/* Player Management */}
            <div className="card">
              <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Users className="w-6 h-6" />
                Players ({players.length}/8)
              </h3>
              
              {players.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>Waiting for players to join...</p>
                  <p className="text-sm mt-2">Players scan the QR code to join</p>
                </div>
              ) : (
                <div className="space-y-3 mb-6">
                  {players.map((player, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium text-gray-800">{player.name}</span>
                      <span className="text-primary-600 font-semibold">{scores[player.name] || 0}</span>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                {players.length >= 2 && (
                  <button
                    onClick={startGame}
                    className="btn-success w-full flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5" />
                    Start Game
                  </button>
                )}
                
                <button
                  onClick={resetGame}
                  className="btn-secondary w-full flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" />
                  Reset Room
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizGame;
