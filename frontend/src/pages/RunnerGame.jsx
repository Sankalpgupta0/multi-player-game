import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { ArrowLeft, Play, RotateCcw, Users, Trophy, Timer } from 'lucide-react';
import QRCode from 'react-qr-code';
import { getBackendURL, getFrontendURL } from '../utils/networkUtils';

const RunnerGame = () => {
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [roomCode, setRoomCode] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameState, setGameState] = useState('waiting'); // waiting, racing, finished
  const [raceTime, setRaceTime] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState('');
  
  const gameRef = useRef(null);
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);
  const lastTouchRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCountRef = useRef(0);
  const lastSwipeTimeRef = useRef(0);
  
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

  // Load high score from localStorage
  useEffect(() => {
    const savedHighScore = localStorage.getItem('runnerHighScore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore));
    }
  }, []);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    socket.on('roomCreated', ({ roomCode: code }) => {
      setRoomCode(code);
      setError('');
      setIsHost(true);
    });

    socket.on('playerJoined', ({ players: newPlayers }) => {
      // Mark all players as remote players for host display
      const updatedPlayers = newPlayers.map(player => ({
        ...player,
        isCurrentPlayer: false,
        distance: player.distance || 0,
        streak: player.streak || 0,
        momentum: player.momentum || 1
      }));
      setPlayers(updatedPlayers);
    });

    socket.on('countdown', ({ message, step, total, isGo }) => {
      setGameState('countdown');
      setError(message); // Temporarily use error state for countdown display
    });

    socket.on('raceStarted', ({ startTime }) => {
      setGameState('racing');
      setIsPlaying(true);
      setRaceTime(0);
      startTimeRef.current = startTime || Date.now();
      setError(''); // Clear countdown message
      
      // Reset all player positions for race start
      setPlayers(prev => prev.map(player => ({
        ...player,
        distance: 0,
        finishTime: null,
        position: null,
        streak: 0
      })));
    });

    socket.on('raceUpdate', ({ players: updatedPlayers, timestamp }) => {
      // Real-time race updates from all players
      setPlayers(prev => {
        return prev.map(existingPlayer => {
          const updatedPlayer = updatedPlayers.find(p => p.id === existingPlayer.id);
          return updatedPlayer ? {
            ...existingPlayer,
            ...updatedPlayer,
            lastUpdate: timestamp
          } : existingPlayer;
        });
      });
    });

    socket.on('playerFinished', ({ playerId, playerName, finishTime, position }) => {
      // Player crossed finish line
      setPlayers(prev => prev.map(player => 
        player.id === playerId 
          ? { ...player, finishTime, position, distance: 100 }
          : player
      ));
      console.log(`🏁 ${playerName} finished in position ${position}! Time: ${(finishTime / 1000).toFixed(2)}s`);
    });

    socket.on('raceFinished', ({ finalResults }) => {
      setGameState('finished');
      setIsPlaying(false);
      
      // Update players with final results
      setPlayers(finalResults.map(player => ({
        ...player,
        isCurrentPlayer: false
      })));
      
      // Update high score for fastest time
      const fastestTime = Math.min(...finalResults.filter(p => p.finishTime).map(p => p.finishTime));
      if (fastestTime && fastestTime < highScore) {
        setHighScore(fastestTime);
        localStorage.setItem('runnerHighScore', fastestTime.toString());
      }
    });

    socket.on('hostLeft', ({ message }) => {
      setError(message);
      setGameState('waiting');
      setRoomCode('');
      setPlayers([]);
      setIsHost(false);
    });

    return () => {
      socket.off('roomCreated');
      socket.off('playerJoined');
      socket.off('raceStarted');
      socket.off('raceUpdate');
      socket.off('playerFinished');
      socket.off('raceFinished');
      socket.off('hostLeft');
    };
  }, [socket, highScore]);

  // Game loop for race timing
  useEffect(() => {
    if (gameState !== 'racing') return;

    const gameLoop = () => {
      setRaceTime(Date.now() - startTimeRef.current);
      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameState]);

  const createRoom = () => {
    if (socket) {
      socket.emit('createRunnerRoom');
    }
  };

  const joinExistingRoom = () => {
    if (socket && joinRoomCode.trim()) {
      window.location.href = `/runner/${joinRoomCode.trim().toUpperCase()}`;
    }
  };

  const startRace = () => {
    if (socket && roomCode) {
      socket.emit('startRunnerRace', { roomCode });
    }
  };

  const resetGame = () => {
    setGameState('waiting');
    setRoomCode('');
    setJoinRoomCode('');
    setPlayers([]);
    setRaceTime(0);
    setError('');
    setIsHost(false);
    setIsPlaying(false);
  };

  const getJoinUrl = () => {
    if (roomCode) {
      const frontendURL = getFrontendURL();
      return `${frontendURL}/runner/${roomCode}`;
    }
    return '';
  };

  // Render the racing track with avatars
  const renderRacingTrack = () => {
    const trackHeight = 400;
    const laneHeight = trackHeight / Math.max(players.length, 1);
    
    return (
      <div className="relative w-full h-full bg-gradient-to-b from-green-100 to-blue-100 overflow-hidden">
        {/* Track background with lane markings */}
        <div className="absolute inset-0 race-track">
          {/* Lane dividers */}
          {players.map((_, index) => (
            <div
              key={index}
              className="absolute left-0 w-full border-b-2 border-dashed border-gray-300 track-lane"
              style={{ top: `${(index + 1) * laneHeight}px` }}
            />
          ))}
          
          {/* Start line */}
          <div className="absolute left-0 top-0 w-16 h-full bg-gradient-to-r from-white to-transparent flex items-center justify-center">
            <div className="text-center text-gray-700 font-bold text-sm">
              <div>START</div>
              <div className="text-xs">0m</div>
            </div>
          </div>
          
          {/* Distance markers with SMOOTS-style boost zones */}
          {[25, 50, 75].map((distance) => (
            <div
              key={distance}
              className="absolute top-0 w-12 h-full border-l-2 border-dashed border-gray-400 flex items-center justify-center"
              style={{ left: `${distance}%` }}
            >
              <div className="text-center text-gray-600 font-bold text-xs bg-white px-2 py-1 rounded">
                {distance}m
              </div>
              
              {/* Boost zone indicator */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-pulse">
                  <span className="text-white text-xs font-bold">⚡</span>
                </div>
              </div>
            </div>
          ))}
          
          {/* Finish line with celebration effects */}
          <div className="absolute right-0 top-0 w-20 h-full bg-gradient-to-l from-yellow-400 to-yellow-600 flex items-center justify-center finish-line">
            <div className="text-center text-white font-bold">
              <div className="text-lg">🏁</div>
              <div className="text-sm">FINISH</div>
              <div className="text-xs">100m</div>
            </div>
            
            {/* Celebration particles when players finish */}
            {players.some(p => p.distance >= 100) && (
              <div className="absolute inset-0 pointer-events-none">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 bg-yellow-300 rounded-full animate-bounce"
                    style={{
                      left: `${20 + (i * 10)}%`,
                      top: `${20 + (i * 15)}%`,
                      animationDelay: `${i * 0.2}s`
                    }}
                  ></div>
                ))}
              </div>
            )}
          </div>
        </div>
        
                 {/* Player avatars on the track */}
         {players.map((player, index) => (
           <div
             key={player.id}
             className="absolute transition-all duration-300 ease-out"
             style={{
               left: `${Math.min(player.distance, 100)}%`,
               top: `${(index * laneHeight) + (laneHeight / 2) - 20}px`,
               transform: 'translateX(-50%)'
             }}
           >
             {/* Speed trail effect */}
             {player.swipeSpeed > 300 && (
               <div className="absolute -left-8 top-1/2 transform -translate-y-1/2">
                 <div className="w-16 h-2 bg-gradient-to-r from-transparent via-yellow-400 to-transparent opacity-60 animate-pulse"></div>
               </div>
             )}
             
             {/* Streak indicator */}
             {player.streak > 3 && (
               <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                 <div className="text-xs bg-orange-500 text-white px-2 py-1 rounded-full animate-bounce">
                   {player.streak}🔥
                 </div>
               </div>
             )}
            {/* Runner avatar */}
            <div className="relative">
                           {/* Avatar body */}
             <div className={`w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg border-2 border-white runner-avatar ${
               gameState === 'racing' ? 'racing' : 
               player.distance >= 100 ? 'finished' : ''
             }`}>
               <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                 <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
               </div>
             </div>
              
              {/* Player name */}
              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                {player.name}
              </div>
              
              {/* Distance indicator */}
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-white bg-opacity-90 text-gray-800 text-xs px-2 py-1 rounded font-mono">
                {Math.floor(player.distance)}m
              </div>
              
              {/* Running animation */}
              {gameState === 'racing' && player.distance > 0 && (
                <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                  <div className="flex gap-1">
                    {[...Array(3)].map((_, i) => (
                      <div
                        key={i}
                        className="w-1 h-2 bg-gray-400 rounded-full animate-pulse"
                        style={{
                          animationDelay: `${i * 0.1}s`,
                          animationDuration: '0.5s'
                        }}
                      ></div>
                    ))}
                  </div>
                </div>
              )}
              
                             {/* Position indicator */}
               {gameState === 'racing' && (
                 <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-500 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white position-indicator">
                   {index + 1}
                 </div>
               )}
            </div>
          </div>
        ))}
        
                  {/* SMOOTS-style Race Leaderboard */}
          {gameState === 'racing' && (
            <div className="absolute top-4 right-4 bg-white bg-opacity-95 p-4 rounded-lg shadow-lg max-w-xs">
              <div className="text-center mb-3">
                <div className="text-lg font-bold text-gray-800 mb-1">🏆 Live Leaderboard</div>
                <div className="text-sm text-gray-600">
                  {players.filter(p => p.distance >= 100).length} / {players.length} finished
                </div>
              </div>
              
              <div className="space-y-2">
                {[...players]
                  .sort((a, b) => (b.distance || 0) - (a.distance || 0))
                  .slice(0, 5)
                  .map((player, index) => (
                    <div key={player.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-yellow-500 text-white' :
                          index === 1 ? 'bg-gray-400 text-white' :
                          index === 2 ? 'bg-orange-500 text-white' :
                          'bg-blue-500 text-white'
                        }`}>
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium text-gray-800">{player.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-green-600">
                          {Math.floor(player.distance)}m
                        </div>
                        {player.streak > 0 && (
                          <div className="text-xs text-orange-600">🔥{player.streak}</div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        
        {/* Race instructions */}
        {gameState === 'waiting' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center bg-white bg-opacity-90 p-6 rounded-lg shadow-lg max-w-md">
              <div className="text-6xl mb-4">🏃‍♂️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">100m Dash Race</h3>
              <p className="text-gray-600 mb-4">
                Players will join with their mobile devices and control their runners.
                <br />
                The race will be displayed here on your screen!
              </p>
              <div className="text-sm text-gray-500">
                Share the QR code with mobile players to join the race.
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render race results
  const renderRaceResults = () => {
    const sortedPlayers = [...players].sort((a, b) => a.finishTime - b.finishTime);
    
    return (
      <div className="card">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center flex items-center justify-center gap-2">
          <Trophy className="w-8 h-8 text-yellow-500" />
          Race Results
        </h2>
        <div className="space-y-4">
          {sortedPlayers.map((player, index) => (
            <div
              key={player.id}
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
              <div className="text-right">
                <div className="text-2xl font-bold text-primary-600">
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
    );
  };

  if (gameState === 'racing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Race Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">🏃‍♂️ 100m Dash Race</h1>
            <div className="flex justify-center items-center gap-4 text-lg text-gray-600">
              <span className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full">
                Room: {roomCode}
              </span>
              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full flex items-center gap-2">
                <Timer className="w-5 h-5" />
                {(raceTime / 1000).toFixed(2)}s
              </span>
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
                {players.length} Racers
              </span>
            </div>
          </div>

          {/* Racing Track */}
          <div className="card p-0 overflow-hidden mb-6">
            <div className="h-96">
              {renderRacingTrack()}
            </div>
          </div>

          {/* Player Status */}
          <div className="card">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6" />
              Racers ({players.length}/8)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {players.map((player, index) => (
                <div key={index} className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="font-medium text-gray-800">{player.name}</div>
                  <div className="text-lg font-bold text-primary-600">
                    {Math.floor(player.distance)}m
                  </div>
                  <div className="text-xs text-gray-500">
                    {player.finishTime ? `${(player.finishTime / 1000).toFixed(2)}s` : 'Racing...'}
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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
              <Trophy className="w-10 h-10 text-yellow-500" />
              Race Complete!
            </h1>
            <p className="text-xl text-gray-600">Final Results</p>
          </div>

          {/* Race Results */}
          {renderRaceResults()}

          {/* Action Buttons */}
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={resetGame}
              className="btn-primary flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              New Race
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn-secondary flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Games
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Games
            </button>
            
            <h1 className="text-2xl font-bold text-gray-800">🏃‍♂️ 100m Dash Race</h1>
            
            <div className="flex items-center gap-2">
              {!roomCode ? (
                <button
                  onClick={createRoom}
                  className="btn-primary flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Create Race
                </button>
              ) : (
                <button
                  onClick={startRace}
                  disabled={players.length < 2}
                  className="btn-success flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4" />
                  Start Race
                </button>
              )}
              
              <button
                onClick={resetGame}
                className="btn-secondary flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* High Score */}
        <div className="card mb-6 text-center">
          <div className="text-lg font-semibold text-gray-800 mb-2">🏆 Best Time</div>
          <div className="text-3xl font-bold text-yellow-600">
            {highScore > 0 ? `${(highScore / 1000).toFixed(2)}s` : 'No record yet'}
          </div>
        </div>

        {!roomCode ? (
          /* Create/Join Race Section */
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Create Race */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Host a Race</h2>
              <p className="text-gray-600 mb-6">
                Create a new race room and generate a QR code for mobile players to join.
                <br />
                <strong>You'll see the race on this screen!</strong>
              </p>
              <button
                onClick={createRoom}
                className="btn-primary text-lg px-8 py-4 w-full"
              >
                Create New Race
              </button>
            </div>

            {/* Join Existing Race */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Join a Race</h2>
              <p className="text-gray-600 mb-6">
                Enter a race code to join an existing competition
              </p>
              <div className="mb-4">
                <input
                  type="text"
                  value={joinRoomCode}
                  onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                  placeholder="Enter Race Code (e.g., ABC123)"
                  className="input-field text-center text-lg font-mono tracking-wider"
                  maxLength={6}
                />
              </div>
              <button
                onClick={joinExistingRoom}
                disabled={!joinRoomCode.trim()}
                className="btn-success text-lg px-8 py-4 w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                Join Race
              </button>
            </div>
          </div>
        ) : (
          /* Race Room Management */
          <div className="grid md:grid-cols-2 gap-8">
            {/* QR Code and Room Info */}
            <div className="card text-center">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Race Code</h2>
              <div className="text-6xl font-bold text-primary-600 mb-4 tracking-wider">
                {roomCode}
              </div>
              <p className="text-gray-600 mb-6">Share this code with mobile racers</p>
              
              <div className="bg-white p-6 rounded-lg inline-block mb-4">
                <QRCode
                  value={getJoinUrl()}
                  size={250}
                  level="M"
                  includeMargin={true}
                />
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-800 mb-2 flex items-center gap-2 justify-center">
                  <Users className="w-4 h-4" />
                  Mobile Racers
                </h4>
                <p className="text-sm text-green-700 mb-2">
                  Racers scan this QR code with their phones to join the race
                </p>
                <p className="text-xs text-green-600 font-mono">
                  {getJoinUrl()}
                </p>
              </div>
            </div>

            {/* Player Management */}
            <div className="card">
              <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Users className="w-6 h-6" />
                Racers ({players.length}/8)
              </h3>
              
              {players.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>Waiting for mobile racers to join...</p>
                  <p className="text-sm mt-2">Racers scan the QR code to join</p>
                </div>
              ) : (
                <div className="space-y-3 mb-6">
                  {players.map((player, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium text-gray-800">{player.name}</span>
                      <span className="text-primary-600 font-semibold">Ready</span>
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
                    onClick={startRace}
                    className="btn-success w-full flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5" />
                    Start Race
                  </button>
                )}
                
                <button
                  onClick={resetGame}
                  className="btn-secondary w-full flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  Reset Room
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Instructions */}
        <div className="mt-8 card">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 text-center">🏃‍♂️ How the Race Works</h3>
          <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-600">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-blue-600 font-bold">1</span>
              </div>
              <h4 className="font-semibold text-gray-800 mb-2">PC/TV Display</h4>
              <p>You'll see the race track with all runners moving in real-time</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-green-600 font-bold">2</span>
              </div>
              <h4 className="font-semibold text-gray-800 mb-2">Mobile Controllers</h4>
              <p>Players use their phones to control their runners by swiping</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-yellow-600 font-bold">3</span>
              </div>
              <h4 className="font-semibold text-gray-800 mb-2">Real-time Racing</h4>
              <p>Watch the race unfold on your screen as players compete!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RunnerGame;
