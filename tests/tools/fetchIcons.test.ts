import { describe, expect, it, jest } from '@jest/globals';
import { fetchIconsTool } from '../../src/tools/fetchIcons.js';

describe('fetchIcons Tool', () => {
  let mockClient: any;

  beforeEach(() => {
    mockClient = {
      fetchIcons: jest.fn()
    };
  });

  it('should register tool with correct metadata', () => {
    const [name, definition, handler] = fetchIconsTool(mockClient);
    
    expect(name).toBe('fetch_icons');
    expect(definition.title).toBe('Fetch icons');
    expect(definition.description).toBe('Download and save icons by ID.');
    expect(typeof handler).toBe('function');
  });

  it('should validate input schema', () => {
    const [, definition] = fetchIconsTool(mockClient);
    const schema = definition.inputSchema;
    
    // Test required fields
    expect(() => schema.id.parse('tabler:home')).not.toThrow();
    expect(() => schema.id.parse('')).not.toThrow(); // Empty string is valid
    expect(() => schema.id.parse(123)).toThrow();
    
    expect(() => schema.type.parse('iconify')).not.toThrow();
    expect(() => schema.type.parse('generated')).not.toThrow();
    expect(() => schema.type.parse('invalid')).toThrow();
    
    // Test optional fields
    expect(() => schema.format.optional().parse('svg')).not.toThrow();
    expect(() => schema.format.optional().parse('png')).not.toThrow();
    expect(() => schema.format.optional().parse('invalid')).toThrow();
    expect(() => schema.name_hint.optional().parse('my-icon')).not.toThrow();
  });

  it('should call client with correct parameters', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { 
        id: 'tabler:home', 
        svg: '<svg/>', 
        type: 'iconify',
        filePath: '/path/to/home.svg'
      }
    };
    mockClient.fetchIcons.mockResolvedValue(mockResponse);

    const input = {
      id: 'tabler:home',
      type: 'iconify' as const,
      format: 'svg' as const,
      name_hint: 'home-icon'
    };

    await handler(input);

    expect(mockClient.fetchIcons).toHaveBeenCalledWith(input);
  });

  it('should return formatted response with file path', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { 
        id: 'tabler:home', 
        svg: '<svg>home icon</svg>', 
        type: 'iconify',
        filePath: '/Users/test/Aicon/home.svg'
      }
    };
    mockClient.fetchIcons.mockResolvedValue(mockResponse);

    const result = await handler({ id: 'tabler:home', type: 'iconify' });

    expect(result).toEqual({
      content: [{ 
        type: 'text', 
        text: JSON.stringify(mockResponse, null, 2) 
      }],
      structuredContent: mockResponse
    });
  });

  it('should handle iconify icons', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: {
        id: 'lucide:star',
        name: 'star',
        library: 'lucide',
        svg: '<svg>star</svg>',
        type: 'iconify',
        filePath: '/path/to/star.svg'
      }
    };
    mockClient.fetchIcons.mockResolvedValue(mockResponse);

    const result = await handler({ 
      id: 'lucide:star', 
      type: 'iconify',
      format: 'svg'
    });

    expect(result.structuredContent).toEqual(mockResponse);
  });

  it('should handle generated icons', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: {
        id: 'https://im.runware.ai/generated/123.png',
        name: 'generated cat icon',
        svg: '<svg>cat</svg>',
        type: 'generated',
        filePath: '/path/to/cat.svg'
      }
    };
    mockClient.fetchIcons.mockResolvedValue(mockResponse);

    const result = await handler({ 
      id: 'https://im.runware.ai/generated/123.png', 
      type: 'generated'
    });

    expect(result.structuredContent).toEqual(mockResponse);
  });

  it('should handle PNG format downloads', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: {
        id: 'tabler:home',
        name: 'home',
        type: 'iconify',
        format: 'png',
        filePath: '/path/to/home.png'
      }
    };
    mockClient.fetchIcons.mockResolvedValue(mockResponse);

    const result = await handler({ 
      id: 'tabler:home', 
      type: 'iconify',
      format: 'png'
    });

    expect(result.structuredContent.icon.format).toBe('png');
    expect(result.structuredContent.icon.filePath).toContain('.png');
  });

  it('should handle fetch errors', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const error = new Error('Icon not found');
    mockClient.fetchIcons.mockRejectedValue(error);

    await expect(handler({ id: 'nonexistent:icon', type: 'iconify' }))
      .rejects.toThrow('Icon not found');
  });

  it('should handle network errors', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    const error = new Error('Network error');
    mockClient.fetchIcons.mockRejectedValue(error);

    await expect(handler({ id: 'tabler:home', type: 'iconify' }))
      .rejects.toThrow('Network error');
  });

  it('should handle invalid parameters', async () => {
    const [, , handler] = fetchIconsTool(mockClient);
    mockClient.fetchIcons.mockRejectedValue(new Error('Invalid parameters'));

    await expect(handler({ id: '', type: 'iconify' }))
      .rejects.toThrow();
  });
});