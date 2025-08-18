import { describe, expect, it, jest } from '@jest/globals';
import { generateIconsTool } from '../../src/tools/generateIcons.js';

describe('generateIcons Tool', () => {
  let mockClient: any;

  beforeEach(() => {
    mockClient = {
      generateIcons: jest.fn()
    };
  });

  it('should register tool with correct metadata', () => {
    const [name, definition, handler] = generateIconsTool(mockClient);
    
    expect(name).toBe('generate_icons');
    expect(definition.title).toBe('Generate icons');
    expect(definition.description).toBe('Generate custom icons using AI.');
    expect(typeof handler).toBe('function');
  });

  it('should validate input schema', () => {
    const [, definition] = generateIconsTool(mockClient);
    const schema = definition.inputSchema;
    
    // Test required subject field
    expect(() => schema.subject.parse('cat')).not.toThrow();
    expect(() => schema.subject.parse('')).not.toThrow(); // Empty string is valid
    expect(() => schema.subject.parse(123)).toThrow();
    expect(() => schema.subject.parse(null)).toThrow();
    
    // Test optional fields
    expect(() => schema.context.optional().parse('for app')).not.toThrow();
    expect(() => schema.context.optional().parse(undefined)).not.toThrow();
    expect(() => schema.style.optional().parse('outline')).not.toThrow();
    expect(() => schema.colors.optional().parse('black and white')).not.toThrow();
    expect(() => schema.background.optional().parse('white')).not.toThrow();
    expect(() => schema.name_hint.optional().parse('cat-icon')).not.toThrow();
  });

  it('should call client with correct parameters', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { 
        id: 'generated-123', 
        svg: '<svg/>', 
        imageUrl: 'https://example.com/image.png' 
      }
    };
    mockClient.generateIcons.mockResolvedValue(mockResponse);

    const input = {
      subject: 'cat',
      context: 'for pet app',
      style: 'outline',
      colors: 'black and white',
      background: 'transparent',
      name_hint: 'cat-outline'
    };

    await handler(input);

    expect(mockClient.generateIcons).toHaveBeenCalledWith(input);
  });

  it('should return formatted response', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { 
        id: 'generated-123', 
        svg: '<svg>cat icon</svg>', 
        imageUrl: 'https://example.com/image.png' 
      },
      prompt: 'Design a simple cat icon'
    };
    mockClient.generateIcons.mockResolvedValue(mockResponse);

    const result = await handler({ subject: 'cat' });

    expect(result).toEqual({
      content: [{ 
        type: 'text', 
        text: JSON.stringify(mockResponse, null, 2) 
      }],
      structuredContent: mockResponse
    });
  });

  it('should handle generation errors', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    const error = new Error('Generation failed');
    mockClient.generateIcons.mockRejectedValue(error);

    await expect(handler({ subject: 'cat' })).rejects.toThrow('Generation failed');
  });

  it('should handle timeout errors', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    const error = new Error('Request timeout');
    mockClient.generateIcons.mockRejectedValue(error);

    await expect(handler({ subject: 'cat' })).rejects.toThrow('Request timeout');
  });

  it('should handle missing subject', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    mockClient.generateIcons.mockRejectedValue(new Error('Subject is required'));

    await expect(handler({})).rejects.toThrow();
  });

  it('should handle complex generation parameters', async () => {
    const [, , handler] = generateIconsTool(mockClient);
    const mockResponse = {
      success: true,
      icon: { 
        id: 'generated-complex', 
        svg: '<svg>complex icon</svg>',
        imageUrl: 'https://example.com/complex.png'
      }
    };
    mockClient.generateIcons.mockResolvedValue(mockResponse);

    const complexInput = {
      subject: 'flying unicorn',
      context: 'for fantasy game UI',
      style: 'filled',
      colors: 'rainbow gradient',
      background: 'dark purple',
      name_hint: 'magical-unicorn-filled'
    };

    const result = await handler(complexInput);

    expect(mockClient.generateIcons).toHaveBeenCalledWith(complexInput);
    expect(result.structuredContent).toEqual(mockResponse);
  });
});