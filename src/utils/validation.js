import { body, param, query, validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

export const initUploadValidation = [
  body('fileName')
    .trim()
    .notEmpty().withMessage('File name is required')
    .isLength({ max: 255 }).withMessage('File name too long'),
  body('fileSize')
    .isInt({ min: 1 }).withMessage('File size must be a positive integer'),
  body('totalChunks')
    .isInt({ min: 1 }).withMessage('Total chunks must be a positive integer'),
  body('checksum')
    .optional()
    .isString().withMessage('Checksum must be a string'),
  body('mimeType')
    .notEmpty().withMessage('MIME type is required'),
  body('targetPath')
    .optional()
    .isString().withMessage('Target path must be a string'),
  validate
];

export const uploadChunkValidation = [
  param('sessionId')
    .isUUID().withMessage('Invalid session ID'),
  body('chunkIndex')
    .optional({ checkFalsy: false })
    .custom((value) => {
      if (value === undefined) return true;
      const num = parseInt(value, 10);
      return !isNaN(num) && num >= 0;
    }).withMessage('Chunk index must be a non-negative integer'),
  validate
];

export const completeUploadValidation = [
  param('sessionId')
    .isUUID().withMessage('Invalid session ID'),
  validate
];

export const getUploadStatusValidation = [
  param('sessionId')
    .isUUID().withMessage('Invalid session ID'),
  validate
];

export const listFilesValidation = [
  query('path')
    .optional()
    .isString().withMessage('Path must be a string'),
  query('includeHidden')
    .optional()
    .isBoolean().withMessage('includeHidden must be a boolean'),
  validate
];

export const createFolderValidation = [
  body('path')
    .optional({ checkFalsy: false })
    .isString().withMessage('Path must be a string'),
  body('name')
    .trim()
    .notEmpty().withMessage('Folder name is required')
    .isLength({ max: 255 }).withMessage('Folder name too long')
    .matches(/^[^\/\\:*?"<>|]+$/).withMessage('Invalid folder name characters'),
  validate
];

export const renameFolderValidation = [
  body('path')
    .isString().withMessage('Path must be a string'),
  body('newName')
    .trim()
    .notEmpty().withMessage('New name is required')
    .isLength({ max: 255 }).withMessage('Name too long')
    .matches(/^[^\/\\:*?"<>|]+$/).withMessage('Invalid name characters'),
  validate
];

export const deleteFolderValidation = [
  body('path')
    .isString().withMessage('Path must be a string'),
  validate
];

export const deleteFileValidation = [
  body('path')
    .isString().withMessage('Path must be a string'),
  validate
];

export const downloadFileValidation = [
  query('path')
    .trim()
    .notEmpty().withMessage('Path is required'),
  validate
];

export const moveItemValidation = [
  body('sourcePath')
    .isString().withMessage('Source path must be a string')
    .notEmpty().withMessage('Source path is required'),
  body('destinationPath')
    .isString().withMessage('Destination path must be a string')
    .notEmpty().withMessage('Destination path is required'),
  validate
];
