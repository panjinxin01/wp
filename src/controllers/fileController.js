import fileService from '../services/fileService.js';

export const listFiles = async (req, res, next) => {
  try {
    const { path = '', includeHidden = false } = req.query;
    const userId = req.userId;

    const result = await fileService.listFiles(
      userId,
      path,
      includeHidden === 'true'
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const createFolder = async (req, res, next) => {
  try {
    const { path = '', name } = req.body;
    const userId = req.userId;

    const result = await fileService.createFolder(userId, path, name);

    res.status(201).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const renameItem = async (req, res, next) => {
  try {
    const { path, newName } = req.body;
    const userId = req.userId;

    const result = await fileService.renameItem(userId, path, newName);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const deleteFolder = async (req, res, next) => {
  try {
    const { path } = req.body;
    const userId = req.userId;

    const result = await fileService.deleteFolder(userId, path);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const deleteFile = async (req, res, next) => {
  try {
    const { path } = req.body;
    const userId = req.userId;

    const result = await fileService.deleteFile(userId, path);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const moveItem = async (req, res, next) => {
  try {
    const { sourcePath, destinationPath } = req.body;
    const userId = req.userId;

    const result = await fileService.moveItem(userId, sourcePath, destinationPath);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const downloadFile = async (req, res, next) => {
  try {
    const { path } = req.query;
    const userId = req.userId;

    const { stream, fileName, fileSize, mimeType } = await fileService.getFileStream(userId, path);

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', fileSize);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Cache-Control', 'no-cache');

    stream.pipe(res);

    stream.on('error', (error) => {
      console.error('Stream error:', error);
      if (!res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    next(error);
  }
};
