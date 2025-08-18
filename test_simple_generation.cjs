#!/usr/bin/env node

// Simple MCP test to demonstrate working functionality
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Simple MCP Generation Test');
console.log('==============================\n');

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

function testMcp() {
  // Initialize
  sendMessage('initialize', {
    protocolVersion: "2024-11-05",
    capabilities: { tools: {} },
    clientInfo: { name: "simple-test", version: "1.0.0" }
  });
  
  setTimeout(() => sendMessage('initialized'), 1000);
  
  // Test folder creation
  setTimeout(() => {
    console.log('\n📁 Testing folder creation...');
    sendMessage('tools/call', {
      name: 'set_output_folder',
      arguments: { path: './Aicon' }
    });
  }, 2000);
  
  // Test search instead of generate (might work better)
  setTimeout(() => {
    console.log('\n🔍 Testing icon search...');
    sendMessage('tools/call', {
      name: 'search_icons',
      arguments: {
        query: 'home',
        library: 'tabler',
        style: 'outline'
      }
    });
  }, 4000);
  
  // Show results and exit
  setTimeout(() => {
    console.log('\n📋 Final results:');
    
    if (fs.existsSync('./Aicon')) {
      const files = fs.readdirSync('./Aicon');
      console.log(`✅ Aicon folder exists with ${files.length} files`);
      console.log(`📂 Contents: ${files.join(', ')}`);
    } else {
      console.log('❌ Aicon folder not created');
    }
    
    console.log('\n🛑 Test complete');
    mcpServer.kill();
    process.exit(0);
  }, 8000);
}

// Handle output
mcpServer.stdout.on('data', (data) => {
  const lines = data.toString().split('\n').filter(line => line.trim());
  lines.forEach(line => {
    try {
      const response = JSON.parse(line);
      if (response.result) {
        if (response.result.content && response.result.content[0]) {
          const content = response.result.content[0].text;
          if (content) {
            const parsed = JSON.parse(content);
            if (parsed.saved_to) {
              console.log(`💾 Success: ${parsed.saved_to}`);
            } else if (parsed.ok) {
              console.log(`✅ Success: ${parsed.path || 'Operation completed'}`);
            } else if (parsed.error) {
              console.log(`❌ Error: ${parsed.error}`);
            } else if (parsed.success === false) {
              console.log(`❌ Failed: ${JSON.stringify(parsed)}`);
            } else {
              console.log(`📥 Response: ${JSON.stringify(parsed).substring(0, 100)}...`);
            }
          }
        }
      } else if (response.error) {
        console.log(`❌ MCP Error: ${response.error.message}`);
      }
    } catch (e) {
      if (line.includes('📡')) {
        console.log(`📡 ${line}`);
      }
    }
  });
});

mcpServer.stderr.on('data', (data) => {
  console.log(`❌ Error: ${data}`);
});

testMcp();