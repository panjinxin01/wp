import uploadService from '../services/uploadService.js';

export const initializeUpload = async (req, res, next) => {
  try {
    const { fileName, fileSize, totalChunks, checksum, mimeType, targetPath } = req.body;
    const userId = req.userId;

    const session = await uploadService.initializeUpload({
      userId,
      fileName,
      fileSize,
      totalChunks,
      checksum,
      mimeType,
      targetPath
    });

    res.status(201).json({
      success: true,
      message: 'Upload session initialized',
      data: session
    });
  } catch (error) {
    next(error);
  }
};

export const uploadChunk = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { chunkIndex } = req.body;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file chunk provided'
      });
    }
    
    const chunkData = req.file.buffer;

    const result = await uploadService.uploadChunk({
      sessionId,
      chunkIndex: parseInt(chunkIndex, 10),
      chunkData
    });

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const completeUpload = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const result = await uploadService.completeUpload(sessionId);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

export const getUploadStatus = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const status = uploadService.getUploadStatus(sessionId);

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
};

export const cancelUpload = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const result = await uploadService.cancelUpload(sessionId);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};
