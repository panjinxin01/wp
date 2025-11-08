import { ShareService } from '../services/ShareService.js';

export class ShareController {
  static async createShare(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { fileId, accessLevel = 'private', password, expiryDays } = req.body;

      if (!fileId) {
        return res.status(400).json({ error: 'fileId is required' });
      }

      const share = await ShareService.createShare(fileId, userId, {
        accessLevel,
        password,
        expiryDays,
      });

      res.status(201).json(share);
    } catch (error) {
      console.error('Error creating share:', error);
      res.status(400).json({ error: error.message });
    }
  }

  static async getShares(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const shares = await ShareService.getSharesByOwner(userId);
      res.json(shares);
    } catch (error) {
      console.error('Error getting shares:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async updateShare(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { id } = req.params;
      const { accessLevel, password, expiryDays } = req.body;

      const share = await ShareService.updateShare(parseInt(id), userId, {
        accessLevel,
        password,
        expiryDays,
      });

      res.json(share);
    } catch (error) {
      console.error('Error updating share:', error);
      res.status(400).json({ error: error.message });
    }
  }

  static async revokeShare(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { id } = req.params;

      await ShareService.revokeShare(parseInt(id), userId);

      res.status(204).send();
    } catch (error) {
      console.error('Error revoking share:', error);
      res.status(400).json({ error: error.message });
    }
  }

  static async resolveShare(req, res) {
    try {
      const { token } = req.params;
      const { password } = req.query;

      const share = await ShareService.getShareByToken(token);

      // Validate access
      try {
        await ShareService.validateShareAccess(share, password);
      } catch (error) {
        if (error.message === 'Password required') {
          // Return metadata without content
          return res.json({
            id: share.id,
            token: share.token,
            filename: share.filename,
            accessLevel: share.access_level,
            passwordRequired: true,
          });
        }
        return res.status(403).json({ error: error.message });
      }

      // Record access
      await ShareService.recordShare(share.id);

      // Return share metadata
      res.json(ShareService.sanitizeShare(share));
    } catch (error) {
      console.error('Error resolving share:', error);
      res.status(404).json({ error: error.message });
    }
  }

  static async downloadShare(req, res) {
    try {
      const { token } = req.params;
      const { password } = req.query;

      const share = await ShareService.getShareByToken(token);

      // Validate access
      await ShareService.validateShareAccess(share, password);

      // Record access
      await ShareService.recordShare(share.id);

      // In a real implementation, this would stream the file
      // For now, we return a simulated download response
      res.json({
        message: 'File download initiated',
        token,
        filename: share.filename,
        fileId: share.file_id,
        // In production, implement actual file streaming here
        // res.download(filePath, filename);
      });
    } catch (error) {
      console.error('Error downloading share:', error);
      res.status(400).json({ error: error.message });
    }
  }

  static async getShareStats(req, res) {
    try {
      const { token } = req.params;

      const share = await ShareService.getShareByToken(token);

      // Only show stats to the owner or if it's a public share
      const userId = req.user?.id;
      if (share.owner_id !== userId && share.access_level !== 'public') {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({
        token: share.token,
        hitCount: share.hit_count,
        lastAccessed: share.last_accessed,
        createdAt: share.created_at,
      });
    } catch (error) {
      console.error('Error getting share stats:', error);
      res.status(404).json({ error: error.message });
    }
  }
}
