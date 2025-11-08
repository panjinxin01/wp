export class UploadSession {
  constructor({
    sessionId,
    userId,
    fileName,
    fileSize,
    totalChunks,
    checksum,
    mimeType,
    targetPath,
    createdAt = new Date(),
    expiresAt,
    completedChunks = new Set(),
    status = 'pending'
  }) {
    this.sessionId = sessionId;
    this.userId = userId;
    this.fileName = fileName;
    this.fileSize = fileSize;
    this.totalChunks = totalChunks;
    this.checksum = checksum;
    this.mimeType = mimeType;
    this.targetPath = targetPath;
    this.createdAt = createdAt;
    this.expiresAt = expiresAt;
    this.completedChunks = completedChunks;
    this.status = status; // pending, uploading, merging, completed, failed
  }

  addCompletedChunk(chunkIndex) {
    this.completedChunks.add(chunkIndex);
    if (this.status === 'pending') {
      this.status = 'uploading';
    }
  }

  isComplete() {
    return this.completedChunks.size === this.totalChunks;
  }

  isExpired() {
    return new Date() > this.expiresAt;
  }

  getProgress() {
    return {
      completed: this.completedChunks.size,
      total: this.totalChunks,
      percentage: (this.completedChunks.size / this.totalChunks * 100).toFixed(2)
    };
  }

  toJSON() {
    return {
      sessionId: this.sessionId,
      userId: this.userId,
      fileName: this.fileName,
      fileSize: this.fileSize,
      totalChunks: this.totalChunks,
      mimeType: this.mimeType,
      targetPath: this.targetPath,
      createdAt: this.createdAt,
      expiresAt: this.expiresAt,
      status: this.status,
      progress: this.getProgress(),
      completedChunks: Array.from(this.completedChunks)
    };
  }
}
