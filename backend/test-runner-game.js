const io = require('socket.io-client');

// Test the runner game functionality
async function testRunnerGame() {
  console.log('🧪 Testing Runner Game Socket Events...\n');

  // Connect to the server
  const socket = io('http://localhost:3001');
  
  socket.on('connect', () => {
    console.log('✅ Connected to server');
    
    // Test 1: Create a runner room
    console.log('\n📝 Test 1: Creating runner room...');
    socket.emit('createRunnerRoom');
  });

  socket.on('roomCreated', (data) => {
    console.log('✅ Runner room created:', data.roomCode);
    
    // Test 2: Join the room as a player
    console.log('\n📝 Test 2: Joining room as player...');
    const playerSocket = io('http://localhost:3001');
    
    playerSocket.on('connect', () => {
      playerSocket.emit('joinRunnerRoom', { 
        roomCode: data.roomCode, 
        playerName: 'TestRacer' 
      });
    });

    playerSocket.on('playerJoined', (playerData) => {
      console.log('✅ Player joined:', playerData.players);
      
      // Test 3: Start the race
      console.log('\n📝 Test 3: Starting race...');
      socket.emit('startRunnerRace', { roomCode: data.roomCode });
    });

    playerSocket.on('raceStarted', () => {
      console.log('✅ Race started!');
      
      // Test 4: Update player progress
      console.log('\n📝 Test 4: Updating player progress...');
      playerSocket.emit('updateProgress', { 
        roomCode: data.roomCode, 
        distance: 25.5 
      });
    });

    playerSocket.on('playerProgress', (progressData) => {
      console.log('✅ Progress updated:', progressData.players);
      
      // Test 5: Complete the race
      console.log('\n📝 Test 5: Completing race...');
      playerSocket.emit('updateProgress', { 
        roomCode: data.roomCode, 
        distance: 100 
      });
    });

    playerSocket.on('raceFinished', (results) => {
      console.log('✅ Race finished!', results.finalResults);
      
      console.log('\n🎉 All tests passed! Runner game is working correctly.');
      
      // Clean up
      socket.disconnect();
      playerSocket.disconnect();
      process.exit(0);
    });
  });

  socket.on('error', (error) => {
    console.error('❌ Error:', error);
  });

  // Timeout after 10 seconds
  setTimeout(() => {
    console.log('⏰ Test timeout - something went wrong');
    socket.disconnect();
    process.exit(1);
  }, 10000);
}

// Run the test
testRunnerGame().catch(console.error);
