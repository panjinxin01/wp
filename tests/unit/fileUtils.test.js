import {
  sanitizePath,
  validatePath,
  validateFileType,
  formatBytes,
  calculateBufferChecksum
} from '../../src/utils/fileUtils.js';

describe('File Utils', () => {
  describe('sanitizePath', () => {
    test('should normalize path', () => {
      expect(sanitizePath('folder/../file.txt')).toBe('file.txt');
    });

    test('should remove leading path traversal', () => {
      expect(sanitizePath('../../etc/passwd')).toBe('etc/passwd');
    });
  });

  describe('validatePath', () => {
    test('should allow valid path within base', () => {
      const base = '/home/user';
      const target = 'documents/file.txt';
      expect(validatePath(base, target)).toBe('/home/user/documents/file.txt');
    });

    test('should throw on path traversal', () => {
      const base = '/home/user';
      const target = '../../etc/passwd';
      expect(() => validatePath(base, target)).toThrow('Path traversal detected');
    });
  });

  describe('validateFileType', () => {
    test('should allow all types with wildcard', () => {
      expect(validateFileType('image/jpeg', ['*'])).toBe(true);
      expect(validateFileType('application/pdf', ['*'])).toBe(true);
    });

    test('should allow exact mime type match', () => {
      expect(validateFileType('image/jpeg', ['image/jpeg', 'image/png'])).toBe(true);
    });

    test('should allow wildcard pattern', () => {
      expect(validateFileType('image/jpeg', ['image/*'])).toBe(true);
      expect(validateFileType('image/png', ['image/*'])).toBe(true);
    });

    test('should reject non-matching types', () => {
      expect(validateFileType('video/mp4', ['image/jpeg', 'image/png'])).toBe(false);
    });
  });

  describe('formatBytes', () => {
    test('should format bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 Bytes');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1048576)).toBe('1 MB');
      expect(formatBytes(1073741824)).toBe('1 GB');
    });
  });

  describe('calculateBufferChecksum', () => {
    test('should calculate MD5 checksum', () => {
      const buffer = Buffer.from('hello world');
      const checksum = calculateBufferChecksum(buffer, 'md5');
      expect(checksum).toBe('5eb63bbbe01eeed093cb22bb8f5acdc3');
    });

    test('should calculate SHA256 checksum', () => {
      const buffer = Buffer.from('hello world');
      const checksum = calculateBufferChecksum(buffer, 'sha256');
      expect(checksum).toBe('b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9');
    });
  });
});
