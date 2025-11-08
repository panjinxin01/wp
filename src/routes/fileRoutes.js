import express from 'express';
import {
  listFiles,
  createFolder,
  renameItem,
  deleteFolder,
  deleteFile,
  moveItem,
  downloadFile
} from '../controllers/fileController.js';
import {
  listFilesValidation,
  createFolderValidation,
  renameFolderValidation,
  deleteFolderValidation,
  deleteFileValidation,
  moveItemValidation,
  downloadFileValidation
} from '../utils/validation.js';

const router = express.Router();

router.get('/list', listFilesValidation, listFiles);

router.post('/folders', createFolderValidation, createFolder);

router.put('/rename', renameFolderValidation, renameItem);

router.delete('/folders', deleteFolderValidation, deleteFolder);

router.delete('/files', deleteFileValidation, deleteFile);

router.post('/move', moveItemValidation, moveItem);

router.get('/download', downloadFileValidation, downloadFile);

export default router;
