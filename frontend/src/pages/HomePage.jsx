import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Zap, Users, Trophy, Play, ArrowRight } from 'lucide-react';

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold text-gray-800 mb-6">Multiplayer Games Hub</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose your favorite game and challenge your friends! 
            From brain-teasing quizzes to action-packed running challenges.
          </p>
        </div>

        {/* Game Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Quiz Game Card */}
          <div className="card hover:shadow-xl transition-all duration-300 group cursor-pointer">
            <div className="text-center p-8">
              {/* Icon */}
              <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Brain className="w-12 h-12 text-white" />
              </div>
              
              {/* Title */}
              <h2 className="text-3xl font-bold text-gray-800 mb-4">Quiz Game</h2>
              
              {/* Description */}
              <p className="text-gray-600 mb-6 leading-relaxed">
                Test your knowledge with interactive multiplayer quizzes! 
                Host games on your TV/PC and let players join with their phones. 
                Answer questions, compete for high scores, and see who's the smartest!
              </p>
              
              {/* Features */}
              <div className="space-y-2 mb-8 text-left">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span>Up to 8 players</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span>Real-time scoring</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Play className="w-4 h-4 text-green-500" />
                  <span>QR code join system</span>
                </div>
              </div>
              
              {/* Action Button */}
              <button
                onClick={() => navigate('/quiz')}
                className="btn-primary text-lg px-8 py-4 w-full group-hover:bg-blue-600 transition-colors duration-300 flex items-center justify-center gap-2"
              >
                <span>Play Quiz Game</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
              </button>
            </div>
          </div>

          {/* Runner Game Card */}
          <div className="card hover:shadow-xl transition-all duration-300 group cursor-pointer">
            <div className="text-center p-8">
              {/* Icon */}
              <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Zap className="w-12 h-12 text-white" />
              </div>
              
              {/* Title */}
              <h2 className="text-3xl font-bold text-gray-800 mb-4">Runner Game</h2>
              
              {/* Description */}
                             <p className="text-gray-600 mb-6 leading-relaxed">
                 Compete in real-time 100m dash races with friends! 
                 Host races on your TV/PC and let players join with their phones. 
                 Swipe to control your runner and be the first to cross the finish line!
               </p>
              
              {/* Features */}
              <div className="space-y-2 mb-8 text-left">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Users className="w-4 h-4 text-green-500" />
                  <span>Multiplayer racing</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Zap className="w-4 h-4 text-green-500" />
                  <span>Swipe speed detection</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span>Real-time competition</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Play className="w-4 h-4 text-green-500" />
                  <span>100m dash challenges</span>
                </div>
              </div>
              
              {/* Action Button */}
              <button
                onClick={() => navigate('/runner')}
                className="btn-success text-lg px-8 py-4 w-full group-hover:bg-green-600 transition-colors duration-300 flex items-center justify-center gap-2"
              >
                <span>Play Runner Game</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
              </button>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-16 text-center">
          <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-8 max-w-3xl mx-auto">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">How to Play</h3>
            
            {/* Connectivity Test Link */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-800 mb-2">🔧 Having Connection Issues?</h4>
              <p className="text-sm text-blue-700 mb-3">
                If your phone can't connect to the game, use our connectivity test tool
              </p>
              <a
                href="/test"
                className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Run Connectivity Test
              </a>
            </div>
            <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-600">
              <div>
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-blue-600 font-bold">1</span>
                </div>
                <h4 className="font-semibold text-gray-800 mb-2">Choose Your Game</h4>
                <p>Select between Quiz Game for multiplayer fun or Runner Game for solo challenges</p>
              </div>
              <div>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-green-600 font-bold">2</span>
                </div>
                <h4 className="font-semibold text-gray-800 mb-2">Get Ready</h4>
                <p>Set up your game room or prepare your device for the action</p>
              </div>
              <div>
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-purple-600 font-bold">3</span>
                </div>
                <h4 className="font-semibold text-gray-800 mb-2">Play & Compete</h4>
                <p>Enjoy the game and try to beat your high scores!</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
