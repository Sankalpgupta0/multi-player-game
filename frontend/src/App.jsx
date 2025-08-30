import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import QuizGame from './pages/QuizGame';
import RunnerGame from './pages/RunnerGame';
import RunnerJoinPage from './pages/RunnerJoinPage';
import JoinPage from './pages/JoinPage';
import ConnectivityTest from './pages/ConnectivityTest';
import './index.css';

function App() {
  return (
    <Router>
      <div className="App min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quiz" element={<QuizGame />} />
          <Route path="/runner" element={<RunnerGame />} />
          <Route path="/runner/:roomCode" element={<RunnerJoinPage />} />
          <Route path="/join/:roomCode" element={<JoinPage />} />
          <Route path="/test" element={<ConnectivityTest />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
