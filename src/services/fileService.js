import fs from 'fs-extra';
import path from 'path';
import config from '../config/index.js';
import {
  getUserStoragePath,
  validatePath,
  sanitizePath,
  listDirectory,
  getFileStats,
  createReadStreamSafe
} from '../utils/fileUtils.js';

class FileService {
  async listFiles(userId, targetPath = '', includeHidden = false) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const fullPath = validatePath(userStoragePath, targetPath);

    await fs.ensureDir(fullPath);

    const items = await listDirectory(fullPath, includeHidden);

    return {
      path: targetPath,
      items
    };
  }

  async createFolder(userId, targetPath, folderName) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const sanitizedPath = sanitizePath(path.join(targetPath, folderName));
    const fullPath = validatePath(userStoragePath, sanitizedPath);

    if (await fs.pathExists(fullPath)) {
      throw new Error('Folder already exists');
    }

    await fs.ensureDir(fullPath);

    return {
      message: 'Folder created successfully',
      path: path.relative(userStoragePath, fullPath)
    };
  }

  async renameItem(userId, itemPath, newName) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const oldFullPath = validatePath(userStoragePath, itemPath);

    if (!(await fs.pathExists(oldFullPath))) {
      throw new Error('Item not found');
    }

    const parentDir = path.dirname(oldFullPath);
    const newFullPath = path.join(parentDir, newName);

    if (await fs.pathExists(newFullPath)) {
      throw new Error('An item with this name already exists');
    }

    await fs.rename(oldFullPath, newFullPath);

    return {
      message: 'Item renamed successfully',
      oldPath: path.relative(userStoragePath, oldFullPath),
      newPath: path.relative(userStoragePath, newFullPath)
    };
  }

  async deleteFolder(userId, folderPath) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const fullPath = validatePath(userStoragePath, folderPath);

    if (fullPath === userStoragePath) {
      throw new Error('Cannot delete root storage directory');
    }

    if (!(await fs.pathExists(fullPath))) {
      throw new Error('Folder not found');
    }

    const stats = await fs.stat(fullPath);
    if (!stats.isDirectory()) {
      throw new Error('Path is not a directory');
    }

    await fs.remove(fullPath);

    return {
      message: 'Folder deleted successfully',
      path: path.relative(userStoragePath, fullPath)
    };
  }

  async deleteFile(userId, filePath) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const fullPath = validatePath(userStoragePath, filePath);

    if (!(await fs.pathExists(fullPath))) {
      throw new Error('File not found');
    }

    const stats = await fs.stat(fullPath);
    if (!stats.isFile()) {
      throw new Error('Path is not a file');
    }

    await fs.remove(fullPath);

    return {
      message: 'File deleted successfully',
      path: path.relative(userStoragePath, fullPath)
    };
  }

  async moveItem(userId, sourcePath, destinationPath) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const sourceFullPath = validatePath(userStoragePath, sourcePath);
    const destFullPath = validatePath(userStoragePath, destinationPath);

    if (!(await fs.pathExists(sourceFullPath))) {
      throw new Error('Source item not found');
    }

    if (sourceFullPath === destFullPath) {
      throw new Error('Source and destination are the same');
    }

    if (destFullPath.startsWith(sourceFullPath + path.sep)) {
      throw new Error('Cannot move a folder into itself');
    }

    const destParent = path.dirname(destFullPath);
    await fs.ensureDir(destParent);

    if (await fs.pathExists(destFullPath)) {
      throw new Error('Destination already exists');
    }

    await fs.move(sourceFullPath, destFullPath);

    return {
      message: 'Item moved successfully',
      sourcePath: path.relative(userStoragePath, sourceFullPath),
      destinationPath: path.relative(userStoragePath, destFullPath)
    };
  }

  async getFileStream(userId, filePath) {
    const userStoragePath = getUserStoragePath(config.storage.root, userId);
    const fullPath = validatePath(userStoragePath, filePath);

    if (!(await fs.pathExists(fullPath))) {
      throw new Error('File not found');
    }

    const stats = await fs.stat(fullPath);
    if (!stats.isFile()) {
      throw new Error('Path is not a file');
    }

    const fileStats = await getFileStats(fullPath);
    const stream = createReadStreamSafe(fullPath);

    return {
      stream,
      fileName: path.basename(fullPath),
      fileSize: fileStats.size,
      mimeType: this.getMimeType(fullPath)
    };
  }

  getMimeType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.txt': 'text/plain',
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json',
      '.pdf': 'application/pdf',
      '.zip': 'application/zip',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.mp4': 'video/mp4',
      '.mp3': 'audio/mpeg'
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }
}

export default new FileService();
