import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Users, Play, Timer, Flag, Smartphone, Wifi, QrCode, Zap, Target, Award } from 'lucide-react';
import { getBackendURL } from '../utils/networkUtils';

const RunnerJoinPage = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  
  const [socket, setSocket] = useState(null);
  const [playerName, setPlayerName] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState('waiting'); // waiting, racing, finished
  const [currentDistance, setCurrentDistance] = useState(0);
  const [raceTime, setRaceTime] = useState(0);
  const [error, setError] = useState('');
  const [finalResults, setFinalResults] = useState([]);
  const [manualRoomCode, setManualRoomCode] = useState('');
  const [swipeCount, setSwipeCount] = useState(0);
  const [swipeSpeed, setSwipeSpeed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [otherPlayers, setOtherPlayers] = useState([]);
  const [comboMultiplier, setComboMultiplier] = useState(1);
  const [isInZone, setIsInZone] = useState(false);


  // Simulate haptic feedback for mobile
  const triggerHapticFeedback = () => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
  };

  // Connect to backend
  useEffect(() => {
    const backendURL = getBackendURL();
    console.log('Connecting to backend:', backendURL);
    const newSocket = io(backendURL);
    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    socket.on('error', ({ message }) => {
      setError(message);
      setTimeout(() => {
        navigate('/');
      }, 3000);
    });

    socket.on('playerJoined', ({ players: newPlayers }) => {
      // Mark the current player as isCurrentPlayer: true
      const updatedPlayers = newPlayers.map(player => ({
        ...player,
        isCurrentPlayer: player.id === socket.id
      }));
      setPlayers(updatedPlayers);
    });

    socket.on('raceStarted', () => {
      setGameState('racing');
      setCurrentDistance(0);
      setRaceTime(0);
      setSwipeCount(0);
      setSwipeSpeed(0);
      setStreak(0);
      setComboMultiplier(1);
      setOtherPlayers([]);
      triggerHapticFeedback();
    });

    socket.on('progressUpdate', ({ distance, speed, streak: currentStreak, momentum, swipeCount: count }) => {
      // Individual progress update for current player from server
      setCurrentDistance(distance);
      setSwipeSpeed(speed || 0);
      setSwipeCount(count || 0);
      setStreak(currentStreak || 0);
      setComboMultiplier(momentum || 1);
    });

    socket.on('raceUpdate', ({ players, timestamp }) => {
      // Live race updates from all players
      const otherPlayersData = players.filter(p => p.id !== socket.id);
      setOtherPlayers(otherPlayersData);
    });

    socket.on('playerFinished', ({ playerId, playerName, finishTime, position }) => {
      // Someone finished the race
      if (playerId === socket.id) {
        // Current player finished
        triggerHapticFeedback();
        setTimeout(() => triggerHapticFeedback(), 200);
      }
    });

    socket.on('raceFinished', ({ finalResults: results }) => {
      setGameState('finished');
      setFinalResults(results);
      triggerHapticFeedback();
    });

    return () => {
      socket.off('error');
      socket.off('playerJoined');
      socket.off('raceStarted');
      socket.off('playerProgress');
      socket.off('raceFinished');
    };
  }, [socket, navigate]);

  // Race timer
  useEffect(() => {
    if (gameState !== 'racing') return;

    const timer = setInterval(() => {
      setRaceTime(prev => prev + 100); // Update every 100ms for smooth display
    }, 100);

    return () => clearInterval(timer);
  }, [gameState]);

  const joinRoom = () => {
    if (playerName.trim() && socket) {
      socket.emit('joinRunnerRoom', { roomCode, playerName: playerName.trim() });
      setIsJoined(true);
      setError('');
      triggerHapticFeedback();
    }
  };

  const joinManualRoom = () => {
    if (manualRoomCode.trim() && playerName.trim()) {
      const roomCodeToJoin = manualRoomCode.trim().toUpperCase();
      window.location.href = `/runner/${roomCodeToJoin}`;
    }
  };

  // SMOOTS-style swipe detection system
  const [touchStartPos, setTouchStartPos] = useState({ x: 0, y: 0, time: 0 });
  const [isSwipeActive, setIsSwipeActive] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState(null);
  const swipeHistoryRef = useRef([]);
  const momentumRef = useRef(1);
  
  const handleTouchStart = (e) => {
    if (gameState !== 'racing') return;
    e.preventDefault();
    
    const touch = e.touches[0];
    const startTime = Date.now();
    
    setTouchStartPos({
      x: touch.clientX,
      y: touch.clientY,
      time: startTime
    });
    
    setIsSwipeActive(true);
    triggerHapticFeedback();
  };

  const handleTouchMove = (e) => {
    if (gameState !== 'racing' || !isSwipeActive) return;
    e.preventDefault();
    
    const touch = e.touches[0];
    const currentTime = Date.now();
    const deltaX = touch.clientX - touchStartPos.x;
    const deltaY = touch.clientY - touchStartPos.y;
    const deltaTime = currentTime - touchStartPos.time;
    
    // Minimum swipe distance (SMOOTS requires meaningful swipes)
    const swipeDistance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (swipeDistance < 20 || deltaTime < 50) return;
    
    // Calculate swipe velocity (pixels per second)
    const velocity = swipeDistance / (deltaTime / 1000);
    
    // Determine swipe direction (left/right)
    const direction = Math.abs(deltaX) > Math.abs(deltaY) 
      ? (deltaX > 0 ? 'right' : 'left')
      : (deltaY > 0 ? 'down' : 'up');
    
    // Only process horizontal swipes (SMOOTS style)
    if (direction === 'left' || direction === 'right') {
      processSwipe(velocity, direction, swipeDistance);
    }
    
    // Reset touch position for continuous swiping
    setTouchStartPos({
      x: touch.clientX,
      y: touch.clientY,
      time: currentTime
    });
  };

  const handleTouchEnd = (e) => {
    if (gameState !== 'racing') return;
    e.preventDefault();
    
    setIsSwipeActive(false);
    setSwipeDirection(null);
    
    // Momentum decay
    setTimeout(() => {
      setSwipeSpeed(prev => prev * 0.8);
    }, 100);
  };
  
  const processSwipe = (velocity, direction, distance) => {
    const currentTime = Date.now();
    
    // Add to swipe history for streak calculation
    swipeHistoryRef.current.push({
      velocity,
      direction,
      distance,
      time: currentTime
    });
    
    // Keep only recent swipes (last 2 seconds)
    swipeHistoryRef.current = swipeHistoryRef.current.filter(
      swipe => currentTime - swipe.time < 2000
    );
    
    // Calculate current swipe effectiveness
    const normalizedVelocity = Math.min(velocity / 10, 100); // Normalize to 0-100
    const currentSwipeSpeed = normalizedVelocity;
    
    // SMOOTS-style streak calculation
    const recentSwipes = swipeHistoryRef.current.filter(
      swipe => currentTime - swipe.time < 500
    );
    
    let currentStreak = 0;
    let speedBonus = 1;
    
    if (recentSwipes.length >= 2) {
      const avgVelocity = recentSwipes.reduce((sum, s) => sum + s.velocity, 0) / recentSwipes.length;
      if (avgVelocity > 500) {
        currentStreak = Math.min(recentSwipes.length, 10);
        speedBonus = 1 + (currentStreak * 0.1); // Up to 2x bonus
      }
    }
    
    // Update momentum
    momentumRef.current = speedBonus;
    
    // Calculate distance progression (SMOOTS physics)
    const baseDistanceGain = (currentSwipeSpeed / 100) * 2; // Base: 0-2m per swipe
    const finalDistanceGain = baseDistanceGain * speedBonus;
    const newDistance = Math.min(100, currentDistance + finalDistanceGain);
    
    // Update local state immediately for responsiveness
    setCurrentDistance(newDistance);
    setSwipeSpeed(currentSwipeSpeed);
    setSwipeCount(prev => prev + 1);
    setStreak(currentStreak);
    setSwipeDirection(direction);
    setComboMultiplier(speedBonus);
    setIsInZone(currentStreak > 0);
    
    // Send to server
    if (socket) {
      socket.emit('swipeInput', {
        roomCode,
        swipeData: {
          velocity: currentSwipeSpeed,
          direction,
          distance: finalDistanceGain,
          momentum: speedBonus,
          streak: currentStreak
        }
      });
    }
    
    // Enhanced haptic feedback
    if (currentStreak > 0) {
      triggerHapticFeedback();
      if (currentStreak > 3) {
        setTimeout(() => triggerHapticFeedback(), 100);
      }
    } else {
      triggerHapticFeedback();
    }
  };

  if (gameState === 'racing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Mobile Controller Header */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Smartphone className="w-5 h-5 text-green-600" />
              <span className="text-sm text-green-600 font-medium">MOBILE CONTROLLER</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">🏃‍♂️ Race Controller</h1>
            
            {/* Race Status */}
            <div className="mb-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                <Flag className="w-4 h-4" />
                Race in Progress
              </span>
            </div>
            
            <div className="flex items-center justify-center gap-4 text-lg">
              <div className="flex items-center gap-2">
                <Timer className="w-5 h-5" />
                <span className="font-bold text-gray-700">
                  {(raceTime / 1000).toFixed(2)}s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                <span className="font-bold text-green-600">
                  {Math.floor(currentDistance)}m
                </span>
              </div>
            </div>
          </div>

          {/* Progress Display */}
          <div className="card mb-6">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Your Progress</h3>
              <div className="text-3xl font-bold text-green-600 mb-2">
                {Math.floor(currentDistance)}m / 100m
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-green-400 to-blue-500 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${currentDistance}%` }}
                ></div>
              </div>
            </div>
            
            {/* SMOOTS-style Stats */}
            <div className="grid grid-cols-2 gap-4 text-center mb-4">
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{swipeCount}</div>
                <div className="text-sm text-blue-600">Swipes</div>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{Math.floor(swipeSpeed)}</div>
                <div className="text-sm text-orange-600">Speed</div>
              </div>
            </div>
            
            {/* Combo System */}
            <div className="text-center">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${
                comboMultiplier > 1.5 ? 'bg-purple-100 text-purple-800' :
                comboMultiplier > 1.2 ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-600'
              }`}>
                <span className="text-sm font-medium">Combo:</span>
                <span className="text-lg font-bold">{comboMultiplier.toFixed(1)}x</span>
                {isInZone && (
                  <span className="text-xs animate-pulse">🔥</span>
                )}
              </div>
              
              {streak > 0 && (
                <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full">
                  <span className="text-sm font-medium">Streak:</span>
                  <span className="text-lg font-bold">{streak}</span>
                  <span className="text-xs">⚡</span>
                </div>
              )}
            </div>
          </div>

          {/* Touch Controller */}
          <div className="card text-center mb-6">
            <div className="mb-4">
              <Zap className="w-12 h-12 text-yellow-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Touch Controller</h3>
              <p className="text-sm text-gray-600 mb-4">
                Swipe left and right to control your runner's speed.
                <br />
                Faster swiping = faster running!
              </p>
            </div>
            
            {/* Touch Area */}
            <div
              className="w-full h-40 bg-gradient-to-br from-blue-50 to-green-50 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer touch-none relative overflow-hidden touch-area mobile-controller"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Swipe speed indicator */}
              {swipeSpeed > 0 && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-200 to-transparent opacity-50 swipe-indicator"></div>
              )}
              
              <div className="text-center text-gray-500 relative z-10">
                <div className="text-lg font-medium mb-1">Touch & Swipe Here</div>
                <div className="text-sm">Move your finger left and right</div>
                {swipeSpeed > 0 && (
                  <div className="text-xs text-yellow-600 mt-2 font-bold">
                    Speed: {Math.floor(swipeSpeed)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Other Players */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Other Racers ({otherPlayers.length + 1}/8)
            </h3>
            <div className="space-y-2">
              {otherPlayers.map((player, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                  <span className="font-medium text-gray-800">{player.name}</span>
                  <div className="flex items-center gap-2">
                    {player.isFinished ? (
                      <span className="text-yellow-600 font-bold">
                        {player.position === 1 ? '🥇' : player.position === 2 ? '🥈' : '🥉'} {player.position}
                      </span>
                    ) : (
                      <span className="text-primary-600 font-semibold">
                        {Math.floor(player.distance)}m
                      </span>
                    )}
                  </div>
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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-2">
              <Award className="w-8 h-8 text-yellow-500" />
              Race Complete!
            </h1>
            <p className="text-lg text-gray-600">Final Results</p>
          </div>

          {/* Race Results */}
          <div className="card mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Race Results</h2>
            <div className="space-y-3">
              {finalResults.map((player, index) => (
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
                  <div className="text-right">
                    <div className="text-xl font-bold text-primary-600">
                      {player.finishTime ? `${(player.finishTime / 1000).toFixed(2)}s` : 'DNF'}
                    </div>
                    <div className="text-sm text-gray-500">
                      {player.distance.toFixed(1)}m
                    </div>
                  </div>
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
              Race Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
        <div className="max-w-md mx-auto">
          {/* Mobile Controller Welcome */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Smartphone className="w-8 h-8 text-green-600" />
              <span className="text-green-600 font-medium">MOBILE CONTROLLER</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Join 100m Dash Race</h1>
            <p className="text-lg text-gray-600">Your phone will become the racing controller!</p>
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
                    Race Code
                  </label>
                  <div className="text-2xl font-bold text-primary-600 text-center p-3 bg-gray-50 rounded-lg">
                    {roomCode}
                  </div>
                </div>
              </div>
            )}

            {/* Manual Race Code Entry */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Manual Entry
              </h3>
              <div className="mb-4">
                <label htmlFor="manualRoomCode" className="block text-sm font-medium text-gray-700 mb-2">
                  Race Code
                </label>
                <input
                  type="text"
                  id="manualRoomCode"
                  value={manualRoomCode}
                  onChange={(e) => setManualRoomCode(e.target.value.toUpperCase())}
                  placeholder="Enter race code (e.g., ABC123)"
                  className="input-field text-center text-lg font-mono tracking-wider"
                  maxLength={6}
                />
              </div>
              <button
                onClick={joinManualRoom}
                disabled={!manualRoomCode.trim()}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Join Race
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
                Join Race
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
      <div className="max-w-md mx-auto">
        {/* Mobile Controller Status */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Smartphone className="w-8 h-8 text-green-600" />
            <span className="text-green-600 font-medium">MOBILE CONTROLLER</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Waiting Room</h1>
          <p className="text-lg text-gray-600">Your phone is ready to race!</p>
        </div>

        {/* Room Info */}
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Race: {roomCode}</h2>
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
            Racers ({players.length}/8)
          </h3>
          
          {players.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>You're the first racer!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {players.map((player, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <span className="font-medium text-gray-800">{player.name}</span>
                  <span className="text-primary-600 font-semibold">Ready</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile Controller Tips */}
        <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
          <h4 className="font-medium text-green-800 mb-2 flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            Controller Ready
          </h4>
          <p className="text-sm text-green-700">
            Keep your phone unlocked and ready. When the race starts, you'll control your runner by swiping left and right!
          </p>
        </div>
      </div>
    </div>
  );
};

export default RunnerJoinPage;
