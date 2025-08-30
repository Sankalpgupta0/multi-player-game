import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Users, Play, Trophy, Clock, CheckCircle, XCircle, Smartphone, Wifi, QrCode } from 'lucide-react';
import { getBackendURL } from '../utils/networkUtils';

const JoinPage = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  
  const [socket, setSocket] = useState(null);
  const [playerName, setPlayerName] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState('waiting'); // waiting, playing, finished
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [scores, setScores] = useState({});
  const [finalScores, setFinalScores] = useState([]);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const [error, setError] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [manualRoomCode, setManualRoomCode] = useState('');
  const [showManualEntry, setShowManualEntry] = useState(false);

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Simulate haptic feedback for mobile
  const triggerHapticFeedback = () => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
  };

  useEffect(() => {
    const backendURL = getBackendURL();
    console.log('Connecting to backend:', backendURL);
    const newSocket = io(backendURL);
    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('error', ({ message }) => {
      setError(message);
      setTimeout(() => {
        navigate('/');
      }, 3000);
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
      setSelectedAnswer(null);
      setHasAnswered(false);
      setTimeLeft(10);
      setShowResults(false);
      triggerHapticFeedback();
    });

    socket.on('questionResults', ({ correctAnswer: correct, scores: newScores, players: newPlayers }) => {
      setCorrectAnswer(correct);
      setScores(newScores);
      setPlayers(newPlayers);
      setShowResults(true);
      triggerHapticFeedback();
      
      setTimeout(() => {
        setShowResults(false);
      }, 3000);
    });

    socket.on('nextQuestion', ({ question, questionNumber: qNum, totalQuestions: total }) => {
      setCurrentQuestion(question);
      setQuestionNumber(qNum);
      setTotalQuestions(total);
      setSelectedAnswer(null);
      setHasAnswered(false);
      setTimeLeft(10);
      setCorrectAnswer(null);
      triggerHapticFeedback();
    });

    socket.on('gameOver', ({ finalScores: final, scores: newScores }) => {
      setGameState('finished');
      setFinalScores(final);
      setScores(newScores);
      triggerHapticFeedback();
    });

    return () => {
      socket.off('error');
      socket.off('playerJoined');
      socket.off('gameStarted');
      socket.off('questionResults');
      socket.off('nextQuestion');
      socket.off('gameOver');
    };
  }, [socket, navigate]);

  // Timer countdown
  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
        if (timeLeft <= 3) {
          triggerHapticFeedback();
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, gameState]);

  const joinRoom = () => {
    if (playerName.trim() && socket) {
      socket.emit('joinRoom', { roomCode, playerName: playerName.trim() });
      setIsJoined(true);
      setError('');
      triggerHapticFeedback();
    }
  };

  const joinManualRoom = () => {
    if (manualRoomCode.trim() && playerName.trim()) {
      const roomCodeToJoin = manualRoomCode.trim().toUpperCase();
      window.location.href = `/join/${roomCodeToJoin}`;
    }
  };

  const submitAnswer = (answerIndex) => {
    if (hasAnswered || !socket) return;
    
    setSelectedAnswer(answerIndex);
    setHasAnswered(true);
    socket.emit('submitAnswer', { roomCode, answer: answerIndex });
    triggerHapticFeedback();
  };

  const getAnswerClass = (index) => {
    if (!showResults) {
      return selectedAnswer === index 
        ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200' 
        : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50';
    }
    
    if (index === correctAnswer) {
      return 'border-success-500 bg-success-50 ring-2 ring-success-200';
    }
    
    if (selectedAnswer === index && index !== correctAnswer) {
      return 'border-error-500 bg-error-50 ring-2 ring-error-200';
    }
    
    return 'border-gray-200';
  };

  const getAnswerIcon = (index) => {
    if (!showResults) {
      // Show checkmark for selected answer while waiting
      if (selectedAnswer === index) {
        return <CheckCircle className="w-6 h-6 text-primary-600" />;
      }
      return null;
    }
    
    if (index === correctAnswer) {
      return <CheckCircle className="w-6 h-6 text-success-600" />;
    }
    
    if (selectedAnswer === index && index !== correctAnswer) {
      return <XCircle className="w-6 h-6 text-error-600" />;
    }
    
    return null;
  };

  if (gameState === 'playing' && currentQuestion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Mobile Controller Header */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Smartphone className="w-5 h-5 text-primary-600" />
              <span className="text-sm text-primary-600 font-medium">MOBILE CONTROLLER</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Question {questionNumber}</h1>
            
            {/* Status Indicator */}
            <div className="mb-3">
              {!hasAnswered ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                  <Clock className="w-4 h-4" />
                  Choose your answer
                </span>
              ) : !showResults ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                  <Clock className="w-4 h-4 animate-pulse" />
                  Waiting for timer
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  <CheckCircle className="w-4 h-4" />
                  Results shown
                </span>
              )}
            </div>
            
            <div className="flex items-center justify-center gap-2 text-lg">
              <Clock className="w-5 h-5" />
              <span className={`font-bold ${timeLeft <= 3 ? 'text-error-600 animate-pulse' : 'text-gray-600'}`}>
                {timeLeft}s
              </span>
            </div>
          </div>

          {/* Question */}
          <div className="card mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 text-center leading-relaxed">
              {currentQuestion.question}
            </h2>
            
            {/* Answer Options - Mobile Optimized */}
            <div className="space-y-3">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => submitAnswer(index)}
                  disabled={hasAnswered}
                  className={`w-full p-4 border-2 rounded-lg text-left transition-all duration-200 active:scale-95 ${getAnswerClass(index)} ${
                    hasAnswered ? 'cursor-default opacity-75' : 'cursor-pointer hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-800 text-base leading-tight">{option}</span>
                    {getAnswerIcon(index)}
                  </div>
                  {hasAnswered && selectedAnswer === index && (
                    <div className="mt-2 text-xs text-primary-600 font-medium">
                      ✓ Your answer (locked)
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Waiting Message */}
            {hasAnswered && !showResults && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200 text-center">
                <div className="flex items-center justify-center gap-2 text-blue-700">
                  <Clock className="w-4 h-4 animate-pulse" />
                  <span className="text-sm font-medium">
                    Waiting for others... {timeLeft}s remaining
                  </span>
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  Your answer is locked in. Wait for the timer to see results!
                </p>
              </div>
            )}
          </div>

          {/* Player Status - Compact for Mobile */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Players ({players.length}/8)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {players.map((player, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                  <span className="font-medium text-gray-800 truncate">{player.name}</span>
                  <span className="text-primary-600 font-semibold">{player.score}</span>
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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-2">
              <Trophy className="w-8 h-8 text-yellow-500" />
              Game Over!
            </h1>
            <p className="text-lg text-gray-600">Final Results</p>
          </div>

          {/* Final Leaderboard */}
          <div className="card mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Final Leaderboard</h2>
            <div className="space-y-3">
              {finalScores.map((player, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    index === 0 ? 'bg-yellow-50 border-2 border-yellow-200' :
                    index === 1 ? 'bg-gray-50 border-2 border-gray-200' :
                    index === 2 ? 'bg-orange-50 border-2 border-orange-200' :
                    'bg-white border border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-white text-sm ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-500' :
                      index === 2 ? 'bg-orange-500' :
                      'bg-blue-500'
                    }`}>
                      {index + 1}
                    </div>
                    <span className="text-lg font-medium text-gray-800">{player.name}</span>
                  </div>
                  <div className="text-xl font-bold text-primary-600">{player.score}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Button */}
          <div className="text-center">
            <button
              onClick={() => navigate('/')}
              className="btn-primary"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Mobile Controller Welcome */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Smartphone className="w-8 h-8 text-primary-600" />
              <span className="text-primary-600 font-medium">MOBILE CONTROLLER</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Join Quiz Game</h1>
            <p className="text-lg text-gray-600">Your phone will become the game controller!</p>
          </div>

          {/* Join Options */}
          <div className="card mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Join Options</h2>
            
            {/* QR Code Join */}
            {roomCode && (
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <QrCode className="w-5 h-5" />
                  QR Code Join
                </h3>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Room Code
                  </label>
                  <div className="text-2xl font-bold text-primary-600 text-center p-3 bg-gray-50 rounded-lg">
                    {roomCode}
                  </div>
                </div>
              </div>
            )}

            {/* Manual Room Code Entry */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Manual Entry
              </h3>
              <div className="mb-4">
                <label htmlFor="manualRoomCode" className="block text-sm font-medium text-gray-700 mb-2">
                  Room Code
                </label>
                <input
                  type="text"
                  id="manualRoomCode"
                  value={manualRoomCode}
                  onChange={(e) => setManualRoomCode(e.target.value.toUpperCase())}
                  placeholder="Enter room code (e.g., ABC123)"
                  className="input-field text-center text-lg font-mono tracking-wider"
                  maxLength={6}
                />
              </div>
              <button
                onClick={joinManualRoom}
                disabled={!manualRoomCode.trim()}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Join Room
              </button>
            </div>
          </div>

          {/* Player Name Form */}
          {roomCode && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center">Enter Your Name</h3>
              <div className="mb-4">
                <label htmlFor="playerName" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  id="playerName"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  className="input-field"
                  maxLength={20}
                  autoFocus
                />
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <button
                onClick={joinRoom}
                disabled={!playerName.trim()}
                className="btn-success w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Join Game
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-md mx-auto">
        {/* Mobile Controller Status */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Smartphone className="w-8 h-8 text-primary-600" />
            <span className="text-primary-600 font-medium">MOBILE CONTROLLER</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Waiting Room</h1>
          <p className="text-lg text-gray-600">Your phone is ready to control the game!</p>
        </div>

        {/* Room Info */}
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Room: {roomCode}</h2>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 text-lg text-gray-600 mb-4">
              <Play className="w-6 h-6 animate-pulse" />
              <span>Waiting for host...</span>
            </div>
          </div>
        </div>

        {/* Players List */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Players ({players.length}/8)
          </h3>
          
          {players.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>You're the first player!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {players.map((player, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <span className="font-medium text-gray-800">{player.name}</span>
                  <span className="text-primary-600 font-semibold">{scores[player.name] || 0}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile Controller Tips */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            Controller Ready
          </h4>
          <p className="text-sm text-blue-700">
            Keep your phone unlocked and ready. When the game starts, you'll see questions and can tap to answer!
          </p>
        </div>
      </div>
    </div>
  );
};

export default JoinPage;
