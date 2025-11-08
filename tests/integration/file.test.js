import request from 'supertest';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import app from '../../src/index.js';
import config from '../../src/config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEST_USER_ID = 'test-user-file-ops';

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

afterEach(async () => {
  await new Promise(resolve => setTimeout(resolve, 50));
});

describe('File Management Integration Tests', () => {
  test('should list files in directory', async () => {
    const response = await request(app)
      .get('/api/files/list')
      .set('X-User-Id', TEST_USER_ID);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.items).toBeInstanceOf(Array);
  });

  test('should create folder', async () => {
    const response = await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '',
        name: 'test-folder'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Folder created successfully');
  });

  test('should reject folder creation with invalid characters', async () => {
    const response = await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '',
        name: 'test/folder'
      });

    expect(response.status).toBe(400);
  });

  test('should rename folder', async () => {
    await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '',
        name: 'folder-to-rename'
      });

    const response = await request(app)
      .put('/api/files/rename')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: 'folder-to-rename',
        newName: 'renamed-folder'
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('should delete folder', async () => {
    await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '',
        name: 'folder-to-delete'
      });

    const response = await request(app)
      .delete('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: 'folder-to-delete'
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('should upload and delete file', async () => {
    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'file-to-delete.txt',
        fileSize: 10,
        totalChunks: 1,
        mimeType: 'text/plain'
      });

    const sessionId = initResponse.body.data.sessionId;

    await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', Buffer.from('Test data!'), 'chunk-0');

    await request(app)
      .post(`/api/uploads/${sessionId}/complete`)
      .set('X-User-Id', TEST_USER_ID);

    const deleteResponse = await request(app)
      .delete('/api/files/files')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: 'file-to-delete.txt'
      });

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.success).toBe(true);
  });

  test('should move file', async () => {
    await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '',
        name: 'move-destination'
      });

    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'file-to-move.txt',
        fileSize: 10,
        totalChunks: 1,
        mimeType: 'text/plain'
      });

    const sessionId = initResponse.body.data.sessionId;

    await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', Buffer.from('Move me!!!'), 'chunk-0');

    await request(app)
      .post(`/api/uploads/${sessionId}/complete`)
      .set('X-User-Id', TEST_USER_ID);

    const moveResponse = await request(app)
      .post('/api/files/move')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        sourcePath: 'file-to-move.txt',
        destinationPath: 'move-destination/file-to-move.txt'
      });

    expect(moveResponse.status).toBe(200);
    expect(moveResponse.body.success).toBe(true);
  });

  test('should download file with proper headers', async () => {
    const initResponse = await request(app)
      .post('/api/uploads/init')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        fileName: 'download-test.txt',
        fileSize: 12,
        totalChunks: 1,
        mimeType: 'text/plain'
      });

    const sessionId = initResponse.body.data.sessionId;
    const testContent = 'Hello World!';

    await request(app)
      .post(`/api/uploads/${sessionId}/chunk`)
      .set('X-User-Id', TEST_USER_ID)
      .field('chunkIndex', '0')
      .attach('chunk', Buffer.from(testContent), 'chunk-0');

    await request(app)
      .post(`/api/uploads/${sessionId}/complete`)
      .set('X-User-Id', TEST_USER_ID);

    const downloadResponse = await request(app)
      .get('/api/files/download')
      .query({ path: 'download-test.txt' })
      .set('X-User-Id', TEST_USER_ID);

    expect(downloadResponse.status).toBe(200);
    expect(downloadResponse.headers['content-type']).toBe('text/plain');
    expect(downloadResponse.headers['content-disposition']).toContain('download-test.txt');
    expect(downloadResponse.text).toBe(testContent);
  });

  test('should prevent path traversal attacks', async () => {
    const response = await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', TEST_USER_ID)
      .send({
        path: '../../etc',
        name: 'malicious'
      });

    expect(response.status).toBe(201);
    expect(response.body.path).toBe('etc/malicious');
  });

  test('should isolate user storage', async () => {
    const user1 = 'user1';
    const user2 = 'user2';

    await request(app)
      .post('/api/files/folders')
      .set('X-User-Id', user1)
      .send({
        path: '',
        name: 'user1-folder'
      });

    const listResponse = await request(app)
      .get('/api/files/list')
      .set('X-User-Id', user2);

    const folderNames = listResponse.body.data.items.map(item => item.name);
    expect(folderNames).not.toContain('user1-folder');
  });
});
