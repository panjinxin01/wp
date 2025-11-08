import express from 'express';
import multer from 'multer';
import config from '../config/index.js';
import {
  initializeUpload,
  uploadChunk,
  completeUpload,
  getUploadStatus,
  cancelUpload
} from '../controllers/uploadController.js';
import {
  initUploadValidation,
  uploadChunkValidation,
  completeUploadValidation,
  getUploadStatusValidation
} from '../utils/validation.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.storage.maxChunkSize
  }
});

router.post('/init', initUploadValidation, initializeUpload);

router.post('/:sessionId/chunk', uploadChunkValidation, upload.single('chunk'), uploadChunk);

router.post('/:sessionId/complete', completeUploadValidation, completeUpload);

router.get('/:sessionId/status', getUploadStatusValidation, getUploadStatus);

router.delete('/:sessionId', getUploadStatusValidation, cancelUpload);

export default router;
