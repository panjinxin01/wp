import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/index.js';
import { UploadSession } from '../models/UploadSession.js';
import {
  getTempChunkPath,
  getUserStoragePath,
  mergeChunks,
  calculateChecksum,
  validateFileType,
  validatePath
} from '../utils/fileUtils.js';

class UploadService {
  constructor() {
    this.sessions = new Map();
    this.sessionLocks = new Map();
    this.cleanupTimer = null;
    this.startCleanupTimer();
  }

  async initializeUpload({ userId, fileName, fileSize, totalChunks, checksum, mimeType, targetPath = '' }) {
    if (!validateFileType(mimeType, config.storage.allowedFileTypes)) {
      throw new Error(`File type ${mimeType} is not allowed`);
    }

    if (fileSize > config.storage.maxFileSize) {
      throw new Error(`File size exceeds maximum allowed size of ${config.storage.maxFileSize} bytes`);
    }

    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + config.upload.sessionTimeout);
    
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const sanitizedTargetPath = path.join(userStoragePath, targetPath);
    
    validatePath(userStoragePath, sanitizedTargetPath);

    const session = new UploadSession({
      sessionId,
      userId,
      fileName,
      fileSize,
      totalChunks,
      checksum,
      mimeType,
      targetPath: sanitizedTargetPath,
      expiresAt
    });

    this.sessions.set(sessionId, session);
    this.sessionLocks.set(sessionId, false);

    const chunkDir = getTempChunkPath(config.storage.root, sessionId);
    await fs.ensureDir(chunkDir);

    return session.toJSON();
  }

  async uploadChunk({ sessionId, chunkIndex, chunkData }) {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      throw new Error('Upload session not found');
    }

    if (session.isExpired()) {
      await this.cleanupSession(sessionId);
      throw new Error('Upload session expired');
    }

    if (chunkIndex < 0 || chunkIndex >= session.totalChunks) {
      throw new Error(`Invalid chunk index: ${chunkIndex}`);
    }

    if (session.completedChunks.has(chunkIndex)) {
      return { message: 'Chunk already uploaded', alreadyExists: true };
    }

    const chunkDir = getTempChunkPath(config.storage.root, sessionId);
    const chunkPath = path.join(chunkDir, `chunk-${chunkIndex}`);

    while (this.sessionLocks.get(sessionId)) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    this.sessionLocks.set(sessionId, true);

    try {
      await fs.writeFile(chunkPath, chunkData);
      session.addCompletedChunk(chunkIndex);
      
      return {
        message: 'Chunk uploaded successfully',
        progress: session.getProgress()
      };
    } finally {
      this.sessionLocks.set(sessionId, false);
    }
  }

  async completeUpload(sessionId) {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      throw new Error('Upload session not found');
    }

    if (session.isExpired()) {
      await this.cleanupSession(sessionId);
      throw new Error('Upload session expired');
    }

    if (!session.isComplete()) {
      throw new Error(`Upload incomplete. ${session.completedChunks.size}/${session.totalChunks} chunks received`);
    }

    session.status = 'merging';

    const chunkDir = getTempChunkPath(config.storage.root, sessionId);
    const finalPath = path.join(session.targetPath, session.fileName);

    await fs.ensureDir(session.targetPath);

    await mergeChunks(chunkDir, finalPath, session.totalChunks);

    if (session.checksum) {
      const actualChecksum = await calculateChecksum(finalPath);
      if (actualChecksum !== session.checksum) {
        await fs.remove(finalPath);
        throw new Error('Checksum verification failed');
      }
    }

    session.status = 'completed';

    await this.cleanupSession(sessionId, false);

    return {
      message: 'File uploaded successfully',
      filePath: path.relative(getUserStoragePath(config.storage.root, session.userId), finalPath),
      fileName: session.fileName,
      fileSize: session.fileSize
    };
  }

  getUploadStatus(sessionId) {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      throw new Error('Upload session not found');
    }

    return session.toJSON();
  }

  async cancelUpload(sessionId) {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      throw new Error('Upload session not found');
    }

    await this.cleanupSession(sessionId);

    return { message: 'Upload cancelled successfully' };
  }

  async cleanupSession(sessionId, removeFromMap = true) {
    const chunkDir = getTempChunkPath(config.storage.root, sessionId);
    
    try {
      await fs.remove(chunkDir);
    } catch (error) {
      console.error(`Failed to cleanup session ${sessionId}:`, error);
    }

    if (removeFromMap) {
      this.sessions.delete(sessionId);
      this.sessionLocks.delete(sessionId);
    }
  }

  startCleanupTimer() {
    if (config.nodeEnv === 'test') {
      return;
    }
    
    this.cleanupTimer = setInterval(() => {
      const now = new Date();
      const expiredSessions = [];

      for (const [sessionId, session] of this.sessions.entries()) {
        if (session.isExpired() || session.status === 'completed') {
          expiredSessions.push(sessionId);
        }
      }

      expiredSessions.forEach(sessionId => {
        this.cleanupSession(sessionId).catch(err => {
          console.error(`Error cleaning up session ${sessionId}:`, err);
        });
      });

      if (expiredSessions.length > 0) {
        console.log(`Cleaned up ${expiredSessions.length} expired upload sessions`);
      }
    }, config.upload.cleanupInterval);
  }

  stopCleanupTimer() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }
}

export default new UploadService();
