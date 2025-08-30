import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ScreenPage from './pages/ScreenPage';
import JoinPage from './pages/JoinPage';
import './index.css';

function App() {
  return (
    <Router>
      <div className="App min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Routes>
          <Route path="/" element={<ScreenPage />} />
          <Route path="/join/:roomCode" element={<JoinPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
