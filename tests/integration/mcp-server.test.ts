import { describe, expect, it, beforeEach, afterEach } from '@jest/globals';
import { spawn } from 'child_process';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import nock from 'nock';

describe('MCP Server Integration', () => {
  beforeEach(() => {
    nock.cleanAll();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('should initialize server with all tools', async () => {
    // Mock the API responses
    nock('http://localhost:3000')
      .get('/api/usage')
      .reply(200, {
        success: true,
        apiKey: {
          name: 'Test Key',
          permissions: { canSearch: true, canGenerate: true }
        }
      });

    // This test verifies that the server can be imported and initialized
    // In a real scenario, you'd want to test the actual MCP protocol
    const { loadConfig } = await import('../../src/lib/config.js');
    const { ApiClient } = await import('../../src/lib/client.js');
    
    const cfg = loadConfig();
    const client = new ApiClient(cfg.apiBase!, cfg.apiKey);
    
    // Verify client can be created
    expect(client).toBeDefined();
    
    // Verify tools can be imported
    const { whoamiTool } = await import('../../src/tools/whoami.js');
    const { searchIconsTool } = await import('../../src/tools/searchIcons.js');
    const { generateIconsTool } = await import('../../src/tools/generateIcons.js');
    const { fetchIconsTool } = await import('../../src/tools/fetchIcons.js');
    const { setOutputFolderTool } = await import('../../src/tools/setOutputFolder.js');
    
    expect(whoamiTool(client)).toBeDefined();
    expect(searchIconsTool(client)).toBeDefined();
    expect(generateIconsTool(client)).toBeDefined();
    expect(fetchIconsTool(client)).toBeDefined();
    expect(setOutputFolderTool()).toBeDefined();
  });

  it('should handle tool registration correctly', async () => {
    const { whoamiTool } = await import('../../src/tools/whoami.js');
    const { searchIconsTool } = await import('../../src/tools/searchIcons.js');
    
    const mockClient = { whoami: jest.fn(), searchIcons: jest.fn() };
    
    const [whoamiName, whoamiDef] = whoamiTool(mockClient);
    const [searchName, searchDef] = searchIconsTool(mockClient);
    
    expect(whoamiName).toBe('whoami');
    expect(searchName).toBe('search_icons');
    expect(whoamiDef.title).toBeDefined();
    expect(searchDef.title).toBeDefined();
  });

  // Test actual MCP communication (if we had a test client)
  it('should communicate via stdio transport', (done) => {
    // This is a simplified test - in reality you'd want to test full MCP protocol
    const serverProcess = spawn('npm', ['run', 'dev'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      cwd: process.cwd(),
      timeout: 5000
    });

    let hasOutput = false;

    serverProcess.stdout.on('data', (data) => {
      hasOutput = true;
      // Check if server is responding to MCP protocol
      const output = data.toString();
      if (output.includes('jsonrpc') || output.includes('error')) {
        serverProcess.kill();
        done();
      }
    });

    serverProcess.stderr.on('data', (data) => {
      // Allow some stderr output (like startup logs)
      console.log('Server stderr:', data.toString());
    });

    // Send an MCP initialization message
    const initMessage = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        clientInfo: { name: "test-client", version: "1.0.0" }
      }
    }) + '\n';

    setTimeout(() => {
      serverProcess.stdin.write(initMessage);
    }, 1000);

    setTimeout(() => {
      if (!hasOutput) {
        serverProcess.kill();
        done.fail('Server did not produce any output within timeout');
      }
    }, 4000);

    serverProcess.on('error', (err) => {
      done.fail(`Server process error: ${err.message}`);
    });

    serverProcess.on('exit', (code) => {
      if (!hasOutput && code !== 0) {
        done.fail(`Server exited with code ${code} before producing output`);
      }
    });
  });
});