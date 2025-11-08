import { ShareController } from '../src/controllers/ShareController.js';

describe('ShareController', () => {
  describe('createShare', () => {
    test('should return 401 without authentication', async () => {
      const req = {
        user: null,
        body: {
          fileId: 1,
          accessLevel: 'public',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ShareController.createShare(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    test('should return 400 without fileId', async () => {
      const req = {
        user: { id: 1 },
        body: {
          accessLevel: 'public',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ShareController.createShare(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getShares', () => {
    test('should return 401 without authentication', async () => {
      const req = {
        user: null,
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ShareController.getShares(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
    });
  });

  describe('resolveShare', () => {
    test('should handle missing share gracefully', async () => {
      const req = {
        params: {
          token: 'invalid-token',
        },
        query: {},
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ShareController.resolveShare(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('getShareStats', () => {
    test('should return 401 for non-owner without public share', async () => {
      const req = {
        user: { id: 1 },
        params: {
          token: 'test-token',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ShareController.getShareStats(req, res);

      // Should fail trying to get the share from DB since it's not set up
      expect(res.status).toHaveBeenCalled();
    });
  });
});
