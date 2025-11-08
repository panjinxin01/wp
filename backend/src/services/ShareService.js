import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { FileShare, File } from '../models/FileShare.js';

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
const SHARE_TOKEN_LENGTH = parseInt(process.env.SHARE_TOKEN_LENGTH || '32', 10);

export class ShareService {
  static async createShare(fileId, ownerId, options = {}) {
    const {
      accessLevel = 'private',
      password = null,
      expiryDays = parseInt(process.env.SHARE_DEFAULT_EXPIRY_DAYS || '7', 10),
    } = options;

    // Verify file exists and belongs to owner
    const file = await File.findById(fileId);
    if (!file || file.owner_id !== ownerId) {
      throw new Error('File not found or access denied');
    }

    // Generate unique token
    const token = this.generateToken();

    // Hash password if provided
    let passwordHash = null;
    if (accessLevel === 'password' && password) {
      passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    }

    // Calculate expiry date
    let expiryDate = null;
    if (expiryDays > 0) {
      expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + expiryDays);
    }

    const share = await FileShare.create({
      token,
      fileId,
      ownerId,
      accessLevel,
      passwordHash,
      expiryDate,
    });

    // Remove sensitive data from response
    return this.sanitizeShare(share);
  }

  static async getShareByToken(token) {
    const share = await FileShare.findByToken(token);
    if (!share) {
      throw new Error('Share not found');
    }

    // Check if expired
    if (await FileShare.isExpired(share)) {
      throw new Error('Share has expired');
    }

    return share;
  }

  static async validateShareAccess(share, providedPassword = null) {
    // Check expiry
    if (await FileShare.isExpired(share)) {
      throw new Error('Share has expired');
    }

    // Check access level
    if (share.access_level === 'public') {
      return true;
    }

    if (share.access_level === 'password') {
      if (!providedPassword || !share.password_hash) {
        throw new Error('Password required');
      }

      const isValid = await bcrypt.compare(providedPassword, share.password_hash);
      if (!isValid) {
        throw new Error('Invalid password');
      }

      return true;
    }

    // private - should not be accessible without proper auth
    throw new Error('Access denied');
  }

  static async recordShare(shareId) {
    await FileShare.updateHitCount(shareId);
  }

  static async getSharesByOwner(ownerId) {
    const shares = await FileShare.findByOwnerId(ownerId);
    return shares.map((share) => this.sanitizeShare(share));
  }

  static async updateShare(shareId, ownerId, updates) {
    const share = await FileShare.findById(shareId);
    if (!share || share.owner_id !== ownerId) {
      throw new Error('Share not found or access denied');
    }

    if (updates.accessLevel) {
      await FileShare.updateAccessLevel(shareId, updates.accessLevel);
    }

    if (updates.password !== undefined) {
      let passwordHash = null;
      if (updates.password) {
        passwordHash = await bcrypt.hash(updates.password, BCRYPT_ROUNDS);
      }
      await FileShare.updatePassword(shareId, passwordHash);
    }

    if (updates.expiryDays !== undefined) {
      let expiryDate = null;
      if (updates.expiryDays > 0) {
        expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + updates.expiryDays);
      }
      await FileShare.updateExpiry(shareId, expiryDate);
    }

    const updatedShare = await FileShare.findById(shareId);
    return this.sanitizeShare(updatedShare);
  }

  static async revokeShare(shareId, ownerId) {
    const share = await FileShare.findById(shareId);
    if (!share || share.owner_id !== ownerId) {
      throw new Error('Share not found or access denied');
    }

    await FileShare.delete(shareId);
  }

  static generateToken() {
    // Generate a random token using UUID
    return uuidv4().replace(/-/g, '').slice(0, SHARE_TOKEN_LENGTH);
  }

  static sanitizeShare(share) {
    const sanitized = {
      id: share.id,
      token: share.token,
      fileId: share.file_id,
      filename: share.filename,
      accessLevel: share.access_level,
      expiryDate: share.expiry_date,
      createdAt: share.created_at,
      updatedAt: share.updated_at,
      hitCount: share.hit_count,
      lastAccessed: share.last_accessed,
      isExpired: share.expiry_date ? new Date(share.expiry_date) < new Date() : false,
    };

    // Include file size if available
    if (share.file_size !== undefined) {
      sanitized.fileSize = share.file_size;
    }

    // Include password_required indicator but not the hash
    if (share.access_level === 'password') {
      sanitized.passwordRequired = true;
    }

    return sanitized;
  }
}
