#!/usr/bin/env node

// Complete MCP workflow test with working API key
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🎯 Complete MCP Workflow Test');
console.log('================================\n');

// Start the MCP server
const mcpServer = spawn('npm', ['run', 'dev'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  cwd: __dirname
});

let messageId = 1;
let workflowStep = 0;
const steps = [
  'Initialize MCP Server',
  'Create Aicon Folder', 
  'Generate Random Icon',
  'Verify SVG File Created',
  'Display Results'
];

function sendMessage(method, params = {}) {
  const message = {
    jsonrpc: "2.0",
    id: messageId++,
    method,
    params
  };
  
  console.log(`📤 ${steps[workflowStep] || 'Unknown'}: ${method}${params.name ? ` (${params.name})` : ''}`);
  mcpServer.stdin.write(JSON.stringify(message) + '\n');
}

function nextStep() {
  workflowStep++;
  if (workflowStep < steps.length) {
    console.log(`\n🔄 Step ${workflowStep + 1}: ${steps[workflowStep]}`);
  }
}

function runWorkflow() {
  console.log(`🚀 Step 1: ${steps[0]}`);
  
  // Step 1: Initialize the server
  sendMessage('initialize', {
    protocolVersion: "2024-11-05",
    capabilities: { tools: {} },
    clientInfo: { name: "full-workflow-test", version: "1.0.0" }
  });
  
  setTimeout(() => sendMessage('initialized'), 1000);
  
  setTimeout(() => {
    nextStep();
    sendMessage('tools/list');
  }, 2000);
  
  setTimeout(() => {
    nextStep();
    console.log('📁 Creating Aicon folder...');
    sendMessage('tools/call', {
      name: 'set_output_folder',
      arguments: { path: './Aicon' }
    });
  }, 3000);
  
  setTimeout(() => {
    nextStep();
    console.log('🎨 Generating random icon...');
    const randomIcons = [
      { subject: 'rocket', context: 'space app', style: 'outline', colors: 'blue and white' },
      { subject: 'coffee', context: 'cafe menu', style: 'filled', colors: 'brown and cream' },
      { subject: 'heart', context: 'health app', style: 'outline', colors: 'red and pink' },
      { subject: 'star', context: 'rating system', style: 'filled', colors: 'gold and yellow' },
      { subject: 'shield', context: 'security app', style: 'outline', colors: 'green and black' }
    ];
    
    const randomIcon = randomIcons[Math.floor(Math.random() * randomIcons.length)];
    
    console.log(`   Selected: ${randomIcon.subject} (${randomIcon.style} style)`);
    
    sendMessage('tools/call', {
      name: 'generate_icons',
      arguments: {
        ...randomIcon,
        name_hint: `${randomIcon.subject}-icon`
      }
    });
  }, 5000);
  
  setTimeout(() => {
    nextStep();
    console.log('📋 Checking results...');
    checkResults();
  }, 10000);
  
  setTimeout(() => {
    nextStep();
    console.log('🛑 Workflow complete!');
    mcpServer.kill();
    process.exit(0);
  }, 12000);
}

function checkResults() {
  try {
    if (fs.existsSync('./Aicon')) {
      console.log('✅ Aicon folder exists');
      
      const files = fs.readdirSync('./Aicon');
      console.log(`📄 Files found: ${files.length}`);
      
      const svgFiles = files.filter(f => f.endsWith('.svg'));
      console.log(`🎨 SVG files: ${svgFiles.length}`);
      
      if (svgFiles.length > 0) {
        svgFiles.forEach(file => {
          const filePath = path.join('./Aicon', file);
          const stats = fs.statSync(filePath);
          const content = fs.readFileSync(filePath, 'utf8');
          
          console.log(`\n📁 File: ${file}`);
          console.log(`📊 Size: ${stats.size} bytes`);
          console.log(`📅 Created: ${stats.birthtime.toLocaleString()}`);
          
          if (content.includes('<svg')) {
            console.log('✅ Valid SVG content detected');
            console.log(`📝 Preview: ${content.substring(0, 100)}...`);
          } else {
            console.log('❌ Invalid SVG content');
            console.log(`📝 Content: ${content.substring(0, 200)}`);
          }
        });
      } else {
        console.log('❌ No SVG files found');
      }
      
      console.log(`\n📂 Full folder contents: ${files.join(', ')}`);
    } else {
      console.log('❌ Aicon folder not found');
    }
  } catch (error) {
    console.error('❌ Error checking results:', error.message);
  }
}

// Handle MCP server output
mcpServer.stdout.on('data', (data) => {
  const lines = data.toString().split('\n').filter(line => line.trim());
  lines.forEach(line => {
    try {
      const response = JSON.parse(line);
      
      if (response.result) {
        if (response.result.content && response.result.content[0]) {
          const content = response.result.content[0].text;
          if (content) {
            try {
              const parsed = JSON.parse(content);
              
              if (parsed.saved_to) {
                console.log(`💾 ✅ Icon saved: ${parsed.saved_to}`);
              } else if (parsed.ok && parsed.path) {
                console.log(`📁 ✅ Folder set: ${parsed.path}`);
              } else if (parsed.error) {
                console.log(`❌ API Error: ${parsed.error}`);
              } else if (parsed.success === false) {
                console.log(`❌ Generation failed: ${parsed.error || 'Unknown error'}`);
              } else if (parsed.success && parsed.icon) {
                console.log(`🎨 ✅ Icon generated successfully!`);
                if (parsed.icon.svg) {
                  console.log(`📝 SVG content received (${parsed.icon.svg.length} chars)`);
                }
              }
            } catch (e) {
              // Not JSON, might be raw response
              if (content.includes('success') || content.includes('error')) {
                console.log(`📥 Response: ${content.substring(0, 100)}...`);
              }
            }
          }
        }
        
        if (response.result.tools) {
          console.log(`🔧 ✅ Found ${response.result.tools.length} tools available`);
        }
      } else if (response.error) {
        console.log(`❌ MCP Error: ${response.error.message}`);
      }
    } catch (e) {
      // Raw output from server
      if (!line.includes('npm') && !line.includes('tsx') && line.includes('📡')) {
        console.log(`📡 ${line}`);
      }
    }
  });
});

mcpServer.stderr.on('data', (data) => {
  console.log(`❌ Error: ${data}`);
});

mcpServer.on('close', (code) => {
  console.log(`\n🏁 MCP workflow completed (exit code: ${code})`);
  
  // Final summary
  console.log('\n📊 FINAL SUMMARY');
  console.log('================');
  checkResults();
});

mcpServer.on('error', (err) => {
  console.log(`❌ Failed to start MCP server: ${err.message}`);
});

// Start the workflow
runWorkflow();