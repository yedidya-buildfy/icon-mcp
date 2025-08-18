import { describe, expect, it, beforeEach, afterEach } from '@jest/globals';
import { ensureDir, saveIcon } from '../../src/lib/storage.js';
import fs from 'fs';
import path from 'path';

describe('Storage', () => {
  const testDir = path.join(process.cwd(), 'test-storage');

  beforeEach(() => {
    // Clean up test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true });
    }
  });

  describe('ensureDir', () => {
    it('should create directory if it does not exist', () => {
      expect(fs.existsSync(testDir)).toBe(false);
      
      ensureDir(testDir);
      
      expect(fs.existsSync(testDir)).toBe(true);
      expect(fs.statSync(testDir).isDirectory()).toBe(true);
    });

    it('should not fail if directory already exists', () => {
      fs.mkdirSync(testDir);
      
      expect(() => ensureDir(testDir)).not.toThrow();
      expect(fs.existsSync(testDir)).toBe(true);
    });

    it('should create nested directories', () => {
      const nestedDir = path.join(testDir, 'nested', 'deep');
      
      ensureDir(nestedDir);
      
      expect(fs.existsSync(nestedDir)).toBe(true);
    });

    it('should handle invalid paths gracefully', () => {
      // Test with various invalid paths
      expect(() => ensureDir('')).toThrow();
      expect(() => ensureDir(null as any)).toThrow();
      expect(() => ensureDir(undefined as any)).toThrow();
    });
  });

  describe('saveIcon', () => {
    const svgContent = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>';
    const iconName = 'test-icon';

    beforeEach(() => {
      ensureDir(testDir);
    });

    it('should save SVG content to file', () => {
      const filePath = saveIcon(testDir, iconName, svgContent);
      
      expect(fs.existsSync(filePath)).toBe(true);
      expect(fs.readFileSync(filePath, 'utf-8')).toBe(svgContent);
      expect(path.extname(filePath)).toBe('.svg');
    });

    it('should sanitize file names', () => {
      const unsafeName = 'test/icon<>:"|?*';
      const filePath = saveIcon(testDir, unsafeName, svgContent);
      
      expect(fs.existsSync(filePath)).toBe(true);
      expect(path.basename(filePath)).toMatch(/^test.*\.svg$/);
      expect(path.basename(filePath)).not.toContain('/');
      expect(path.basename(filePath)).not.toContain('<');
    });

    it('should handle duplicate file names', () => {
      const filePath1 = saveIcon(testDir, iconName, svgContent);
      const filePath2 = saveIcon(testDir, iconName, svgContent + '<!-- modified -->');
      
      expect(fs.existsSync(filePath1)).toBe(true);
      expect(fs.existsSync(filePath2)).toBe(true);
      expect(filePath1).not.toBe(filePath2);
    });

    it('should preserve file extensions', () => {
      const pngContent = 'fake-png-data';
      const filePath = saveIcon(testDir, 'icon.png', pngContent);
      
      expect(path.extname(filePath)).toBe('.png');
      expect(fs.readFileSync(filePath, 'utf-8')).toBe(pngContent);
    });

    it('should handle empty content', () => {
      const filePath = saveIcon(testDir, iconName, '');
      
      expect(fs.existsSync(filePath)).toBe(true);
      expect(fs.readFileSync(filePath, 'utf-8')).toBe('');
    });

    it('should throw on invalid directory', () => {
      expect(() => saveIcon('/invalid/path/that/does/not/exist', iconName, svgContent))
        .toThrow();
    });

    it('should return absolute file path', () => {
      const filePath = saveIcon(testDir, iconName, svgContent);
      
      expect(path.isAbsolute(filePath)).toBe(true);
      expect(filePath).toContain(testDir);
    });
  });
});