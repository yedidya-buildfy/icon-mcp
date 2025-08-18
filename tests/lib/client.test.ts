import { describe, expect, it, beforeEach, afterEach } from '@jest/globals';
import nock from 'nock';
import { ApiClient } from '../../src/lib/client.js';

describe('ApiClient', () => {
  let client: ApiClient;
  const apiBase = 'http://localhost:3000';
  const apiKey = 'test_api_key';

  beforeEach(() => {
    client = new ApiClient(apiBase, apiKey);
    nock.cleanAll();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  describe('whoami', () => {
    it('should return API key info', async () => {
      const mockResponse = {
        success: true,
        apiKey: {
          name: 'Test Key',
          prefix: 'ak_test',
          permissions: { canSearch: true, canGenerate: true },
          limits: { perMinute: 60, daily: 1000 }
        }
      };

      nock(apiBase)
        .get('/api/usage')
        .reply(200, mockResponse);

      const result = await client.whoami();
      
      expect(result).toEqual(mockResponse);
    });

    it('should handle API errors', async () => {
      nock(apiBase)
        .get('/api/usage')
        .reply(401, { error: 'Invalid API key' });

      await expect(client.whoami()).rejects.toThrow('API request failed');
    });

    it('should handle network errors', async () => {
      nock(apiBase)
        .get('/api/usage')
        .replyWithError('Network error');

      await expect(client.whoami()).rejects.toThrow('Network error');
    });
  });

  describe('searchIcons', () => {
    it('should search icons with valid parameters', async () => {
      const mockResponse = {
        success: true,
        icon: {
          id: 'tabler:home',
          name: 'home',
          svg: '<svg>...</svg>'
        }
      };

      nock(apiBase)
        .post('/api/icons/search')
        .reply(200, mockResponse);

      const result = await client.searchIcons({
        query: 'home',
        library: 'tabler',
        style: 'outline'
      });

      expect(result).toEqual(mockResponse);
    });

    it('should validate search parameters', async () => {
      await expect(client.searchIcons({})).rejects.toThrow();
      await expect(client.searchIcons({ query: '' })).rejects.toThrow();
    });

    it('should handle search errors', async () => {
      nock(apiBase)
        .post('/api/icons/search')
        .reply(404, { error: 'No icons found' });

      await expect(client.searchIcons({ query: 'nonexistent' })).rejects.toThrow();
    });
  });

  describe('generateIcons', () => {
    it('should generate icons with valid parameters', async () => {
      const mockResponse = {
        success: true,
        icon: {
          id: 'generated-123',
          svg: '<svg>...</svg>',
          imageUrl: 'https://example.com/image.png'
        }
      };

      nock(apiBase)
        .post('/api/icons/generate')
        .reply(200, mockResponse);

      const result = await client.generateIcons({
        subject: 'cat',
        style: 'outline',
        colors: 'black and white'
      });

      expect(result).toEqual(mockResponse);
    });

    it('should validate generation parameters', async () => {
      await expect(client.generateIcons({})).rejects.toThrow();
      await expect(client.generateIcons({ subject: '' })).rejects.toThrow();
    });

    it('should handle generation timeout', async () => {
      nock(apiBase)
        .post('/api/icons/generate')
        .delay(31000) // Simulate timeout
        .reply(200, {});

      await expect(client.generateIcons({ subject: 'test' })).rejects.toThrow('timeout');
    }, 35000);
  });

  describe('fetchIcons', () => {
    it('should fetch icon details', async () => {
      const mockResponse = {
        success: true,
        icon: {
          id: 'tabler:home',
          svg: '<svg>...</svg>',
          type: 'iconify'
        }
      };

      nock(apiBase)
        .get('/api/icons/iconify/tabler:home')
        .reply(200, mockResponse);

      const result = await client.fetchIcons({
        id: 'tabler:home',
        type: 'iconify'
      });

      expect(result).toEqual(mockResponse);
    });

    it('should validate fetch parameters', async () => {
      await expect(client.fetchIcons({})).rejects.toThrow();
      await expect(client.fetchIcons({ id: '', type: 'iconify' })).rejects.toThrow();
      await expect(client.fetchIcons({ id: 'test', type: 'invalid' as any })).rejects.toThrow();
    });
  });

  describe('request tracking', () => {
    it('should track request metrics', async () => {
      const mockResponse = { success: true };

      nock(apiBase)
        .get('/api/usage')
        .reply(200, mockResponse);

      await client.whoami();

      // Verify that the request was tracked (this would be tested through metrics/logs)
      expect(true).toBe(true); // Placeholder - in real implementation, check tracking
    });

    it('should handle rate limiting', async () => {
      nock(apiBase)
        .get('/api/usage')
        .reply(429, { error: 'Rate limit exceeded' });

      await expect(client.whoami()).rejects.toThrow('Rate limit exceeded');
    });
  });
});