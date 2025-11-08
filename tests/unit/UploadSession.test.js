import { UploadSession } from '../../src/models/UploadSession.js';

describe('UploadSession', () => {
  test('should create upload session', () => {
    const session = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 10,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() + 3600000)
    });

    expect(session.sessionId).toBe('test-session-id');
    expect(session.userId).toBe('user123');
    expect(session.fileName).toBe('test.pdf');
    expect(session.status).toBe('pending');
  });

  test('should track completed chunks', () => {
    const session = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 3,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() + 3600000)
    });

    session.addCompletedChunk(0);
    expect(session.completedChunks.has(0)).toBe(true);
    expect(session.status).toBe('uploading');

    session.addCompletedChunk(1);
    session.addCompletedChunk(2);
    expect(session.isComplete()).toBe(true);
  });

  test('should calculate progress correctly', () => {
    const session = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 4,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() + 3600000)
    });

    session.addCompletedChunk(0);
    session.addCompletedChunk(1);

    const progress = session.getProgress();
    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(4);
    expect(progress.percentage).toBe('50.00');
  });

  test('should detect expiration', () => {
    const expiredSession = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 4,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() - 1000)
    });

    expect(expiredSession.isExpired()).toBe(true);

    const activeSession = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 4,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() + 3600000)
    });

    expect(activeSession.isExpired()).toBe(false);
  });

  test('should serialize to JSON', () => {
    const session = new UploadSession({
      sessionId: 'test-session-id',
      userId: 'user123',
      fileName: 'test.pdf',
      fileSize: 1024000,
      totalChunks: 2,
      checksum: 'abc123',
      mimeType: 'application/pdf',
      targetPath: '/user/documents',
      expiresAt: new Date(Date.now() + 3600000)
    });

    session.addCompletedChunk(0);

    const json = session.toJSON();
    expect(json.sessionId).toBe('test-session-id');
    expect(json.fileName).toBe('test.pdf');
    expect(json.progress.completed).toBe(1);
    expect(json.progress.total).toBe(2);
    expect(json.completedChunks).toEqual([0]);
  });
});
