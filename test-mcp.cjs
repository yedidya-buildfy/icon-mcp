#!/usr/bin/env node

// Simple MCP client test script
const { spawn } = require('child_process');

console.log('🧪 Testing MCP Server...\n');

// Start the MCP server
const mcpServer = spawn('npm', ['run', 'dev'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  cwd: __dirname
});

let messageId = 1;

function sendMessage(method, params = {}) {
  const message = {
    jsonrpc: "2.0",
    id: messageId++,
    method,
    params
  };
  
  console.log(`📤 Sending: ${method}`);
  mcpServer.stdin.write(JSON.stringify(message) + '\n');
}

function setupServer() {
  // Initialize the server
  sendMessage('initialize', {
    protocolVersion: "2024-11-05",
    capabilities: {
      tools: {}
    },
    clientInfo: {
      name: "test-client",
      version: "1.0.0"
    }
  });
  
  setTimeout(() => {
    sendMessage('initialized');
  }, 1000);
  
  setTimeout(() => {
    sendMessage('tools/list');
  }, 2000);
  
  setTimeout(() => {
    console.log('\n🔍 Testing whoami tool...');
    sendMessage('tools/call', {
      name: 'whoami',
      arguments: {}
    });
  }, 3000);
  
  setTimeout(() => {
    console.log('\n🔍 Testing search_icons tool...');
    sendMessage('tools/call', {
      name: 'search_icons', 
      arguments: {
        query: 'home',
        library: 'tabler',
        style: 'outline'
      }
    });
  }, 4000);
  
  setTimeout(() => {
    console.log('\n🛑 Shutting down test...');
    mcpServer.kill();
    process.exit(0);
  }, 6000);
}

mcpServer.stdout.on('data', (data) => {
  const lines = data.toString().split('\n').filter(line => line.trim());
  lines.forEach(line => {
    try {
      const response = JSON.parse(line);
      console.log(`📥 Received: ${JSON.stringify(response, null, 2)}\n`);
    } catch (e) {
      console.log(`📥 Raw output: ${line}`);
    }
  });
});

mcpServer.stderr.on('data', (data) => {
  console.log(`❌ Error: ${data}`);
});

mcpServer.on('close', (code) => {
  console.log(`\n✅ MCP server test completed (exit code: ${code})`);
});

mcpServer.on('error', (err) => {
  console.log(`❌ Failed to start MCP server: ${err.message}`);
});

console.log('🚀 Starting MCP server...');
setupServer();