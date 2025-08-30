import React, { useState, useEffect } from 'react';
import { getBackendURL, getFrontendURL, findWorkingIP } from '../utils/networkUtils';

const ConnectivityTest = () => {
  const [testResults, setTestResults] = useState({});
  const [isTesting, setIsTesting] = useState(false);

  const testConnectivity = async () => {
    setIsTesting(true);
    const results = {};

    // Test backend connectivity
    try {
      const backendURL = getBackendURL();
      console.log('Testing backend:', backendURL);
      
      const response = await fetch(backendURL, { 
        method: 'HEAD',
        mode: 'no-cors'
      });
      results.backend = { success: true, url: backendURL };
    } catch (error) {
      results.backend = { success: false, error: error.message, url: getBackendURL() };
    }

    // Test frontend connectivity
    try {
      const frontendURL = getFrontendURL();
      console.log('Testing frontend:', frontendURL);
      
      const response = await fetch(frontendURL, { 
        method: 'HEAD',
        mode: 'no-cors'
      });
      results.frontend = { success: true, url: frontendURL };
    } catch (error) {
      results.frontend = { success: false, error: error.message, url: getFrontendURL() };
    }

    // Test different IP addresses
    try {
      const workingIP = await findWorkingIP();
      results.ipDetection = { success: true, ip: workingIP };
    } catch (error) {
      results.ipDetection = { success: false, error: error.message };
    }

    // Test socket connection
    try {
      const { io } = await import('socket.io-client');
      const socket = io(getBackendURL());
      
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Connection timeout')), 5000);
        
        socket.on('connect', () => {
          clearTimeout(timeout);
          socket.disconnect();
          resolve();
        });
        
        socket.on('connect_error', (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
      
      results.socket = { success: true };
    } catch (error) {
      results.socket = { success: false, error: error.message };
    }

    setTestResults(results);
    setIsTesting(false);
  };

  useEffect(() => {
    testConnectivity();
  }, []);

  const getStatusIcon = (success) => {
    return success ? '✅' : '❌';
  };

  const getStatusColor = (success) => {
    return success ? 'text-green-600' : 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">🔧 Connectivity Test</h1>
          <p className="text-xl text-gray-600">Testing mobile connectivity for the runner game</p>
        </div>

        <div className="card mb-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Network Information</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Current Hostname:</strong> {window.location.hostname}
            </div>
            <div>
              <strong>Current Port:</strong> {window.location.port || '3000'}
            </div>
            <div>
              <strong>Protocol:</strong> {window.location.protocol}
            </div>
            <div>
              <strong>User Agent:</strong> {navigator.userAgent.substring(0, 50)}...
            </div>
          </div>
        </div>

        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-gray-800">Test Results</h2>
            <button
              onClick={testConnectivity}
              disabled={isTesting}
              className="btn-primary"
            >
              {isTesting ? 'Testing...' : 'Run Tests'}
            </button>
          </div>

          {Object.keys(testResults).length > 0 && (
            <div className="space-y-4">
              {/* Backend Test */}
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{getStatusIcon(testResults.backend?.success)}</span>
                  <h3 className="text-lg font-semibold">Backend Connection</h3>
                </div>
                <div className={`ml-11 ${getStatusColor(testResults.backend?.success)}`}>
                  {testResults.backend?.success ? (
                    <div>
                      <p>✅ Backend is accessible</p>
                      <p className="text-sm text-gray-600">URL: {testResults.backend.url}</p>
                    </div>
                  ) : (
                    <div>
                      <p>❌ Backend connection failed</p>
                      <p className="text-sm text-gray-600">URL: {testResults.backend?.url}</p>
                      <p className="text-sm text-red-600">Error: {testResults.backend?.error}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Frontend Test */}
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{getStatusIcon(testResults.frontend?.success)}</span>
                  <h3 className="text-lg font-semibold">Frontend Connection</h3>
                </div>
                <div className={`ml-11 ${getStatusColor(testResults.frontend?.success)}`}>
                  {testResults.frontend?.success ? (
                    <div>
                      <p>✅ Frontend is accessible</p>
                      <p className="text-sm text-gray-600">URL: {testResults.frontend.url}</p>
                    </div>
                  ) : (
                    <div>
                      <p>❌ Frontend connection failed</p>
                      <p className="text-sm text-gray-600">URL: {testResults.frontend?.url}</p>
                      <p className="text-sm text-red-600">Error: {testResults.frontend?.error}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* IP Detection Test */}
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{getStatusIcon(testResults.ipDetection?.success)}</span>
                  <h3 className="text-lg font-semibold">IP Detection</h3>
                </div>
                <div className={`ml-11 ${getStatusColor(testResults.ipDetection?.success)}`}>
                  {testResults.ipDetection?.success ? (
                    <div>
                      <p>✅ Working IP detected</p>
                      <p className="text-sm text-gray-600">IP: {testResults.ipDetection.ip}</p>
                    </div>
                  ) : (
                    <div>
                      <p>❌ IP detection failed</p>
                      <p className="text-sm text-red-600">Error: {testResults.ipDetection?.error}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Socket Test */}
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{getStatusIcon(testResults.socket?.success)}</span>
                  <h3 className="text-lg font-semibold">Socket.IO Connection</h3>
                </div>
                <div className={`ml-11 ${getStatusColor(testResults.socket?.success)}`}>
                  {testResults.socket?.success ? (
                    <div>
                      <p>✅ Socket connection successful</p>
                    </div>
                  ) : (
                    <div>
                      <p>❌ Socket connection failed</p>
                      <p className="text-sm text-red-600">Error: {testResults.socket?.error}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Mobile Connection Instructions</h2>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">For Mobile Devices:</h3>
              <ol className="list-decimal list-inside space-y-2 text-blue-700">
                <li>Ensure your phone is on the same WiFi network as your PC</li>
                <li>Open your mobile browser</li>
                <li>Navigate to: <code className="bg-blue-100 px-2 py-1 rounded">http://192.168.0.106:3000</code></li>
                <li>If that doesn't work, try the other IP addresses shown above</li>
                <li>You should see the game selection page</li>
              </ol>
            </div>

            <div className="p-4 bg-green-50 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Troubleshooting:</h3>
              <ul className="list-disc list-inside space-y-2 text-green-700">
                <li>Check if both devices are on the same WiFi network</li>
                <li>Try turning off mobile data temporarily</li>
                <li>Check your PC's firewall settings</li>
                <li>Ensure both backend and frontend servers are running</li>
                <li>Try accessing the backend directly: <code className="bg-green-100 px-2 py-1 rounded">http://192.168.0.106:3001</code></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectivityTest;
