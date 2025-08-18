import { describe, expect, it, beforeEach, afterEach } from '@jest/globals';
import { loadConfig } from '../../src/lib/config.js';
import fs from 'fs';
import path from 'path';

describe('Configuration', () => {
  const testConfigDir = path.join(process.cwd(), '.test-config');
  const testProjectConfig = path.join(process.cwd(), '.test-aiconrc');
  
  beforeEach(() => {
    // Clean up any existing test configs
    if (fs.existsSync(testConfigDir)) {
      fs.rmSync(testConfigDir, { recursive: true });
    }
    if (fs.existsSync(testProjectConfig)) {
      fs.unlinkSync(testProjectConfig);
    }
  });

  afterEach(() => {
    // Clean up test configs
    if (fs.existsSync(testConfigDir)) {
      fs.rmSync(testConfigDir, { recursive: true });
    }
    if (fs.existsSync(testProjectConfig)) {
      fs.unlinkSync(testProjectConfig);
    }
  });

  it('should load default configuration', () => {
    const config = loadConfig();
    
    expect(config).toBeDefined();
    expect(config.apiBase).toBe('http://localhost:3000');
    expect(config.outputDir).toBe('./Aicon');
    expect(config.apiKey).toBe('test_api_key'); // From test env
  });

  it('should override with environment variables', () => {
    const originalEnv = { ...process.env };
    
    process.env.AICON_API_BASE = 'https://custom-api.example.com';
    process.env.AICON_OUTPUT_DIR = './custom-output';
    process.env.AICON_API_KEY = 'custom_api_key';
    
    const config = loadConfig();
    
    expect(config.apiBase).toBe('https://custom-api.example.com');
    expect(config.outputDir).toBe('./custom-output');
    expect(config.apiKey).toBe('custom_api_key');
    
    // Restore original env
    process.env = originalEnv;
  });

  it('should load project config file', () => {
    const projectConfig = {
      apiKey: 'project_api_key',
      outputDir: './project-output'
    };
    
    fs.writeFileSync(testProjectConfig, JSON.stringify(projectConfig, null, 2));
    
    // Mock the current working directory to use our test config
    const originalCwd = process.cwd;
    const testCwd = path.dirname(testProjectConfig);
    process.cwd = () => testCwd;
    
    try {
      const config = loadConfig();
      
      expect(config.apiKey).toBe('project_api_key');
      expect(config.outputDir).toBe('./project-output');
    } finally {
      process.cwd = originalCwd;
    }
  });

  it('should validate required API key', () => {
    const originalEnv = { ...process.env };
    delete process.env.AICON_API_KEY;
    
    expect(() => loadConfig()).toThrow();
    
    // Restore original env
    process.env = originalEnv;
  });

  it('should validate API base URL format', () => {
    const originalEnv = { ...process.env };
    process.env.AICON_API_BASE = 'invalid-url';
    
    expect(() => loadConfig()).toThrow();
    
    // Restore original env
    process.env = originalEnv;
  });
});