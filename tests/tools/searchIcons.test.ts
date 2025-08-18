import { describe, expect, it, jest } from '@jest/globals';
import { searchIconsTool } from '../../src/tools/searchIcons.js';

describe('searchIcons Tool', () => {
  let mockClient: any;

  beforeEach(() => {
    mockClient = {
      searchIcons: jest.fn()
    };
  });

  it('should register tool with correct metadata', () => {
    const [name, definition, handler] = searchIconsTool(mockClient);
    
    expect(name).toBe('search_icons');
    expect(definition.title).toBe('Search icons');
    expect(definition.description).toBe('Search icons by query/style/source.');
    expect(typeof handler).toBe('function');
  });

  it('should validate input schema', () => {
    const [, definition] = searchIconsTool(mockClient);
    const schema = definition.inputSchema;
    
    // Test required query field
    expect(() => schema.query.parse('test')).not.toThrow();
    expect(() => schema.query.parse('')).not.toThrow(); // Empty string is valid string
    expect(() => schema.query.parse(123)).toThrow();
    expect(() => schema.query.parse(null)).toThrow();
    
    // Test optional fields
    expect(() => schema.library.optional().parse('tabler')).not.toThrow();
    expect(() => schema.library.optional().parse(undefined)).not.toThrow();
    expect(() => schema.style.optional().parse('outline')).not.toThrow();
    expect(() => schema.count.optional().parse(10)).not.toThrow();
    expect(() => schema.count.optional().parse(0)).toThrow(); // Below minimum
    expect(() => schema.count.optional().parse(101)).toThrow(); // Above maximum
  });

  it('should call client with correct parameters', async () => {
    const [, , handler] = searchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { id: 'test:icon', svg: '<svg/>' }
    };
    mockClient.searchIcons.mockResolvedValue(mockResponse);

    const input = {
      query: 'home',
      library: 'tabler',
      style: 'outline',
      count: 5
    };

    await handler(input);

    expect(mockClient.searchIcons).toHaveBeenCalledWith(input);
  });

  it('should return formatted response', async () => {
    const [, , handler] = searchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { id: 'test:icon', svg: '<svg/>' }
    };
    mockClient.searchIcons.mockResolvedValue(mockResponse);

    const result = await handler({ query: 'home' });

    expect(result).toEqual({
      content: [{ 
        type: 'text', 
        text: JSON.stringify(mockResponse, null, 2) 
      }],
      structuredContent: mockResponse
    });
  });

  it('should handle client errors', async () => {
    const [, , handler] = searchIconsTool(mockClient);
    const error = new Error('API Error');
    mockClient.searchIcons.mockRejectedValue(error);

    await expect(handler({ query: 'test' })).rejects.toThrow('API Error');
  });

  it('should handle missing parameters', async () => {
    const [, , handler] = searchIconsTool(mockClient);
    mockClient.searchIcons.mockRejectedValue(new Error('Missing query'));

    await expect(handler({})).rejects.toThrow();
  });
});