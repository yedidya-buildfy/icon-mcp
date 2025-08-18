import { jest } from '@jest/globals';

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.AICON_API_KEY = 'test_api_key';
process.env.AICON_API_BASE = 'http://localhost:3000';
process.env.AICON_OUTPUT_DIR = './test-output';

// Global test timeout
jest.setTimeout(10000);

// Mock console.error to reduce noise in tests
const originalError = console.error;
beforeEach(() => {
  console.error = jest.fn();
});

afterEach(() => {
  console.error = originalError;
  jest.clearAllMocks();
});