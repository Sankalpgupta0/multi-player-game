// Network utilities for mobile connectivity
export function getServerIP() {
  // If we're on localhost, we need to use the local network IP
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    // Try to get the local network IP from the current connection
    return getLocalNetworkIP();
  }
  
  // If we're already on a network IP, use that
  return window.location.hostname;
}

export function getLocalNetworkIP() {
  // Common local network IPs - you can modify this list
  const commonIPs = [
    '192.168.0.106',  // Your current IP
    '192.168.1.100',  // Common router IP
    '192.168.0.100',  // Common router IP
    '10.0.0.100',     // Common router IP
    '172.16.0.100'    // Common router IP
  ];
  
  // For now, return the most likely IP
  // In a production app, you'd want to detect this dynamically
  return commonIPs[0];
}

export function getBackendURL() {
  const host = getServerIP();
  const port = '3001';
  return `http://${host}:${port}`;
}

export function getFrontendURL() {
  const host = getServerIP();
  const port = window.location.port || '3000';
  return `http://${host}:${port}`;
}

// Function to test connectivity to different IPs
export async function findWorkingIP() {
  const testIPs = [
    '192.168.0.106',
    '192.168.1.100',
    '192.168.0.100',
    '10.0.0.100'
  ];
  
  for (const ip of testIPs) {
    try {
      const response = await fetch(`http://${ip}:3001`, { 
        method: 'HEAD',
        mode: 'no-cors',
        timeout: 2000 
      });
      return ip;
    } catch (error) {
      console.log(`IP ${ip} not accessible:`, error.message);
    }
  }
  
  // Fallback to the first IP
  return testIPs[0];
}
