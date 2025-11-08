import request from 'supertest';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import app from '../../src/index.js';
import config from '../../src/config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEST_USER_ID = 'test-user-integration';

beforeAll(async () => {
  await fs.ensureDir(config.storage.root);
});

afterAll(async () => {
  try {
    await fs.remove(config.storage.root);
  } catch (error) {
    console.log('Cleanup warning:', error.message);
  }
});

describe('Upload Integration Tests', () => {
  test('should initialize upload session', async () => {
    const response = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'test-file.txt',
        fileSize: 1000,
        totalChunks: 2,
        checksum: 'abc123',
        mimeType: 'text/plain',
        targetPath: 'documents'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.sessionId).toBeDefined();
    expect(response.body.data.fileName).toBe('test-file.txt');
  });

  test('should reject upload without authentication', async () => {
    const response = await request(app)
      .post('/api/uploads/init')
      .send({
        fileName: 'test-file.txt',
        fileSize: 1000,
        totalChunks: 2,
        mimeType: 'text/plain'
      });

    expect(response.status).toBe(401);
  });

  test('should complete multipart upload workflow', async () => {
    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'complete-test.txt',
        fileSize: 20,
        totalChunks: 2,
        mimeType: 'text/plain'
      });

    expect(initResponse.status).toBe(201);
    const sessionId = initResponse.body.data.sessionId;

    const chunk1 = Buffer.from('Hello ');
    await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', chunk1, 'chunk-0');

    const chunk2 = Buffer.from('World!');
    await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '1')
      .attach('chunk', chunk2, 'chunk-1');

    const statusResponse = await request(app)
      .get(`/api/uploads/${sessionId}/status`)
      .set('X-User-Id', TEST_USER_ID);

    expect(statusResponse.body.data.progress.completed).toBe(2);

    const completeResponse = await request(app)
      .post(`/api/uploads/${sessionId}/complete`)
      .set('X-User-Id', TEST_USER_ID);

    expect(completeResponse.status).toBe(200);
    expect(completeResponse.body.success).toBe(true);
    expect(completeResponse.body.fileName).toBe('complete-test.txt');
  });

  test('should reject invalid file type', async () => {
    const response = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'bad-file.exe',
        fileSize: 1000,
        totalChunks: 1,
        mimeType: 'application/x-msdownload'
      });

    expect(response.status).toBe(500);
  });

  test('should handle duplicate chunk uploads', async () => {
    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'duplicate-chunk-test.txt',
        fileSize: 10,
        totalChunks: 1,
        mimeType: 'text/plain'
      });

    const sessionId = initResponse.body.data.sessionId;
    const chunk = Buffer.from('Test data');

    const firstUpload = await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', chunk, 'chunk-0');

    expect(firstUpload.status).toBe(200);

    const secondUpload = await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', chunk, 'chunk-0');

    expect(secondUpload.status).toBe(200);
    expect(secondUpload.body.alreadyExists).toBe(true);
  });

  test('should cancel upload session', async () => {
    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'cancel-test.txt',
        fileSize: 1000,
        totalChunks: 2,
        mimeType: 'text/plain'
      });

    const sessionId = initResponse.body.data.sessionId;

    const cancelResponse = await request(app)
      .delete(`/api/uploads/${sessionId}`)
      .set('X-User-Id', TEST_USER_ID);

    expect(cancelResponse.status).toBe(200);
    expect(cancelResponse.body.success).toBe(true);

    const statusResponse = await request(app)
      .get(`/api/uploads/${sessionId}/status`)
      .set('X-User-Id', TEST_USER_ID);

    expect(statusResponse.status).toBe(500);
  });
});
