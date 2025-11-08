import fs from 'fs-extra';
import path from 'path';
import crypto from 'crypto';
import { Readable } from 'stream';

export const sanitizePath = (filePath) => {
  return path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, '');
};

export const validatePath = (basePath, targetPath) => {
  const normalizedBase = path.resolve(basePath);
  const normalizedTarget = path.resolve(basePath, targetPath);
  
  if (!normalizedTarget.startsWith(normalizedBase)) {
    throw new Error('Path traversal detected');
  }
  
  return normalizedTarget;
};

export const getUserStoragePath = (storageRoot, userId) => {
  return path.join(storageRoot, 'users', userId);
};

export const getTempChunkPath = (storageRoot, sessionId) => {
  return path.join(storageRoot, 'temp', 'chunks', sessionId);
};

export const calculateChecksum = async (filePath, algorithm = 'md5') => {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash(algorithm);
    const stream = fs.createReadStream(filePath);
    
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
};

export const calculateBufferChecksum = (buffer, algorithm = 'md5') => {
  return crypto.createHash(algorithm).update(buffer).digest('hex');
};

export const mergeChunks = async (chunkDir, outputPath, totalChunks) => {
  await fs.ensureDir(path.dirname(outputPath));
  
  const writeStream = fs.createWriteStream(outputPath);
  
  for (let i = 0; i < totalChunks; i++) {
    const chunkPath = path.join(chunkDir, `chunk-${i}`);
    
    if (!(await fs.pathExists(chunkPath))) {
      throw new Error(`Missing chunk ${i}`);
    }
    
    const chunkData = await fs.readFile(chunkPath);
    await new Promise((resolve, reject) => {
      writeStream.write(chunkData, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
  
  return new Promise((resolve, reject) => {
    writeStream.end(() => resolve());
    writeStream.on('error', reject);
  });
};

export const getFileStats = async (filePath) => {
  const stats = await fs.stat(filePath);
  return {
    size: stats.size,
    isDirectory: stats.isDirectory(),
    isFile: stats.isFile(),
    created: stats.birthtime,
    modified: stats.mtime,
    accessed: stats.atime
  };
};

export const listDirectory = async (dirPath, includeHidden = false) => {
  const entries = await fs.readdir(dirPath);
  const items = [];
  
  for (const entry of entries) {
    if (!includeHidden && entry.startsWith('.')) continue;
    
    const fullPath = path.join(dirPath, entry);
    const stats = await getFileStats(fullPath);
    
    items.push({
      name: entry,
      path: entry,
      type: stats.isDirectory ? 'directory' : 'file',
      size: stats.size,
      created: stats.created,
      modified: stats.modified
    });
  }
  
  return items.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
};

export const createReadStreamSafe = (filePath) => {
  return fs.createReadStream(filePath, {
    highWaterMark: 64 * 1024 // 64KB chunks
  });
};

export const validateFileType = (mimeType, allowedTypes) => {
  if (allowedTypes.includes('*')) return true;
  
  if (allowedTypes.includes(mimeType)) return true;
  
  const [type, subtype] = mimeType.split('/');
  const wildcardPattern = `${type}/*`;
  if (allowedTypes.includes(wildcardPattern)) return true;
  
  return false;
};

export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};
