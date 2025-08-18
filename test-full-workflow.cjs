#!/usr/bin/env node

// Full workflow test for MCP Server with icon generation
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Full MCP Workflow...\n');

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
  
  console.log(`📤 Sending: ${method}${params.name ? ` (${params.name})` : ''}`);
  mcpServer.stdin.write(JSON.stringify(message) + '\n');
}

function setupAndTest() {
  console.log('🚀 Starting MCP server...');
  
  // Initialize the server
  sendMessage('initialize', {
    protocolVersion: "2024-11-05",
    capabilities: { tools: {} },
    clientInfo: { name: "test-client", version: "1.0.0" }
  });
  
  setTimeout(() => sendMessage('initialized'), 1000);
  
  setTimeout(() => {
    console.log('\n📁 Step 1: Creating Aicon folder...');
    sendMessage('tools/call', {
      name: 'set_output_folder',
      arguments: { path: './Aicon' }
    });
  }, 2000);
  
  setTimeout(() => {
    console.log('\n🎨 Step 2: Generating icon...');
    sendMessage('tools/call', {
      name: 'generate_icons',
      arguments: {
        subject: 'home',
        context: 'web app',
        style: 'outline',
        colors: 'black and white',
        name_hint: 'home-icon'
      }
    });
  }, 4000);
  
  setTimeout(() => {
    console.log('\n✅ Step 3: Checking results...');
    // Check if Aicon folder was created
    if (fs.existsSync('./Aicon')) {
      console.log('✅ Aicon folder created successfully!');
      const files = fs.readdirSync('./Aicon');
      console.log(`📄 Files in Aicon: ${files.join(', ')}`);
      
      // Check for SVG files
      const svgFiles = files.filter(f => f.endsWith('.svg'));
      if (svgFiles.length > 0) {
        console.log(`🎉 SVG icons found: ${svgFiles.join(', ')}`);
        
        // Read first SVG content
        const svgPath = path.join('./Aicon', svgFiles[0]);
        const svgContent = fs.readFileSync(svgPath, 'utf8');
        console.log(`📋 SVG Content Preview (first 200 chars): ${svgContent.substring(0, 200)}...`);
      } else {
        console.log('❌ No SVG files found');
      }
    } else {
      console.log('❌ Aicon folder not found');
    }
  }, 8000);
  
  setTimeout(() => {
    console.log('\n🛑 Shutting down test...');
    mcpServer.kill();
    process.exit(0);
  }, 10000);
}

mcpServer.stdout.on('data', (data) => {
  const lines = data.toString().split('\n').filter(line => line.trim());
  lines.forEach(line => {
    try {
      const response = JSON.parse(line);
      if (response.result && response.result.content) {
        const content = response.result.content[0]?.text;
        if (content) {
          const parsed = JSON.parse(content);
          if (parsed.saved_to) {
            console.log(`💾 Icon saved to: ${parsed.saved_to}`);
          } else if (parsed.ok && parsed.path) {
            console.log(`📁 Folder set to: ${parsed.path}`);
          } else if (parsed.error) {
            console.log(`❌ API Error: ${parsed.error}`);
          }
        }
      }
      console.log(`📥 MCP Response: ${response.result ? 'Success' : response.error?.message || 'Unknown'}`);
    } catch (e) {
      if (!line.includes('npm') && !line.includes('tsx')) {
        console.log(`📥 Raw: ${line}`);
      }
    }
  });
});

mcpServer.stderr.on('data', (data) => {
  console.log(`❌ Error: ${data}`);
});

mcpServer.on('close', (code) => {
  console.log(`\n✅ MCP workflow test completed (exit code: ${code})`);
});

mcpServer.on('error', (err) => {
  console.log(`❌ Failed to start MCP server: ${err.message}`);
});

setupAndTest();