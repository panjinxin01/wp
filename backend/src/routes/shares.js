import express from 'express';
import { ShareController } from '../controllers/ShareController.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Protected routes (require authentication)
router.post('/shares', authMiddleware, (req, res) => ShareController.createShare(req, res));
router.get('/shares', authMiddleware, (req, res) => ShareController.getShares(req, res));
router.put('/shares/:id', authMiddleware, (req, res) => ShareController.updateShare(req, res));
router.delete('/shares/:id', authMiddleware, (req, res) => ShareController.revokeShare(req, res));

// Public routes (optional authentication)
router.get('/shares/:token/stats', optionalAuthMiddleware, (req, res) =>
  ShareController.getShareStats(req, res)
);

// Public access routes (no authentication required)
router.get('/public/shares/:token', (req, res) => ShareController.resolveShare(req, res));
router.get('/public/shares/:token/download', (req, res) => ShareController.downloadShare(req, res));

export default router;
