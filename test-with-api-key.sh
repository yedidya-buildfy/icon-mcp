#!/bin/bash

# Test script for MCP server with your API key
# Replace YOUR_API_KEY with the actual key from your admin panel

API_KEY="YOUR_API_KEY_HERE"
API_BASE="https://web-app-icons-5n3ooevt9-yedidyas-projects-efd91480.vercel.app"

echo "🧪 Testing MCP server with production API..."
echo "API Base: $API_BASE"
echo "API Key: ${API_KEY:0:10}..." # Show only first 10 characters for security

# Create config file
mkdir -p ~/.aicon
cat > ~/.aicon/config.json << EOF
{
  "apiKey": "$API_KEY",
  "apiBase": "$API_BASE"
}
EOF

echo "✅ Config created at ~/.aicon/config.json"

# Test the MCP server
echo "🚀 Starting MCP server test..."
npm run dev &
MCP_PID=$!

# Wait a moment for server to start
sleep 3

# Send test command
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | nc localhost 8080 2>/dev/null || echo "Note: Direct testing requires MCP client"

# Cleanup
kill $MCP_PID 2>/dev/null

echo "✅ Test complete! Check output above for any errors."
echo "📋 Next step: Install in Cursor IDE"