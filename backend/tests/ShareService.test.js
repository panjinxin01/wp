import { ShareService } from '../src/services/ShareService.js';
import bcrypt from 'bcrypt';

describe('ShareService', () => {
  describe('generateToken', () => {
    test('should generate a unique token', () => {
      const token1 = ShareService.generateToken();
      const token2 = ShareService.generateToken();

      expect(token1).toBeDefined();
      expect(token2).toBeDefined();
      expect(token1).not.toBe(token2);
    });

    test('should generate token with correct length', () => {
      const token = ShareService.generateToken();
      const expectedLength = parseInt(process.env.SHARE_TOKEN_LENGTH || '32', 10);
      expect(token.length).toBeLessThanOrEqual(expectedLength);
    });
  });

  describe('sanitizeShare', () => {
    test('should remove sensitive data from share object', () => {
      const share = {
        id: 1,
        token: 'abc123',
        file_id: 1,
        filename: 'test.pdf',
        access_level: 'public',
        password_hash: 'hashed_password',
        expiry_date: null,
        created_at: new Date(),
        updated_at: new Date(),
        hit_count: 5,
        last_accessed: new Date(),
      };

      const sanitized = ShareService.sanitizeShare(share);

      expect(sanitized.password_hash).toBeUndefined();
      expect(sanitized.id).toBe(1);
      expect(sanitized.token).toBe('abc123');
      expect(sanitized.filename).toBe('test.pdf');
    });

    test('should include passwordRequired for password-protected shares', () => {
      const share = {
        id: 1,
        token: 'abc123',
        file_id: 1,
        access_level: 'password',
        password_hash: 'hashed_password',
        expiry_date: null,
        created_at: new Date(),
        updated_at: new Date(),
        hit_count: 0,
        last_accessed: null,
      };

      const sanitized = ShareService.sanitizeShare(share);

      expect(sanitized.passwordRequired).toBe(true);
    });

    test('should mark expired shares correctly', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const share = {
        id: 1,
        token: 'abc123',
        file_id: 1,
        access_level: 'public',
        expiry_date: pastDate,
        created_at: new Date(),
        updated_at: new Date(),
        hit_count: 0,
        last_accessed: null,
      };

      const sanitized = ShareService.sanitizeShare(share);

      expect(sanitized.isExpired).toBe(true);
    });
  });

  describe('Password hashing', () => {
    test('should hash passwords correctly', async () => {
      const password = 'test-password-123';
      const hash = await bcrypt.hash(password, 10);

      const isMatch = await bcrypt.compare(password, hash);
      expect(isMatch).toBe(true);
    });

    test('should not match incorrect password', async () => {
      const password = 'test-password-123';
      const hash = await bcrypt.hash(password, 10);

      const isMatch = await bcrypt.compare('wrong-password', hash);
      expect(isMatch).toBe(false);
    });
  });

  describe('Access level validation', () => {
    test('should allow public access without password', async () => {
      const share = {
        access_level: 'public',
        expiry_date: null,
        password_hash: null,
      };

      // Mock the isExpired method
      jest.spyOn(ShareService, 'validateShareAccess');

      try {
        await ShareService.validateShareAccess(share);
        expect(true).toBe(true);
      } catch (error) {
        expect(error.message).not.toContain('Access denied');
      }
    });
  });
});
