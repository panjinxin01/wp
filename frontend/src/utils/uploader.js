import { ElMessage } from 'element-plus';
import api from '@/utils/api';

class FileUploader {
  constructor() {
    this.uploaders = new Map();
    this.uploadProgress = new Map();
  }

  initUploader(container, options = {}) {
    const uploaderId = Date.now().toString();
    
    // Import WebUploader dynamically
    if (typeof window.WebUploader === 'undefined') {
      ElMessage.error('WebUploader not loaded');
      return null;
    }

    const uploader = window.WebUploader.create({
      auto: false,
      swf: '/webuploader/Uploader.swf',
      server: `${api.defaults.baseURL}/files/upload`,
      pick: {
        id: container,
        multiple: options.multiple !== false
      },
      chunked: true,
      chunkSize: 2 * 1024 * 1024, // 2MB chunks
      chunkRetry: 3,
      threads: 3,
      fileSizeLimit: options.fileSizeLimit || 100 * 1024 * 1024 * 1024, // 100GB
      fileSingleSizeLimit: options.fileSingleSizeLimit || 10 * 1024 * 1024 * 1024, // 10GB
      resize: false,
      formData: {
        path: options.path || '/'
      },
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });

    // Event handlers
    uploader.on('fileQueued', (file) => {
      this.uploadProgress.set(file.id, {
        file,
        progress: 0,
        status: 'queued',
        speed: 0,
        remaining: 0
      });
      
      if (options.onFileQueued) {
        options.onFileQueued(file);
      }
    });

    uploader.on('uploadStart', (file) => {
      const progress = this.uploadProgress.get(file.id);
      if (progress) {
        progress.status = 'uploading';
        progress.startTime = Date.now();
      }
    });

    uploader.on('uploadProgress', (file, percentage) => {
      const progress = this.uploadProgress.get(file.id);
      if (progress) {
        progress.progress = Math.round(percentage * 100);
        const elapsed = (Date.now() - progress.startTime) / 1000;
        const uploaded = file.size * percentage;
        progress.speed = uploaded / elapsed;
        progress.remaining = progress.speed > 0 ? (file.size - uploaded) / progress.speed : 0;
      }
      
      if (options.onProgress) {
        options.onProgress(file, percentage);
      }
    });

    uploader.on('uploadSuccess', (file, response) => {
      const progress = this.uploadProgress.get(file.id);
      if (progress) {
        progress.status = 'completed';
        progress.progress = 100;
      }
      
      if (options.onSuccess) {
        options.onSuccess(file, response);
      }
    });

    uploader.on('uploadError', (file, reason) => {
      const progress = this.uploadProgress.get(file.id);
      if (progress) {
        progress.status = 'error';
        progress.error = reason;
      }
      
      if (options.onError) {
        options.onError(file, reason);
      }
    });

    uploader.on('uploadComplete', (file) => {
      if (options.onComplete) {
        options.onComplete(file);
      }
    });

    uploader.on('error', (type) => {
      let message = 'Upload error';
      switch (type) {
        case 'Q_EXCEED_NUM_LIMIT':
          message = 'Exceeded file number limit';
          break;
        case 'Q_EXCEED_SIZE_LIMIT':
          message = 'Exceeded file size limit';
          break;
        case 'Q_TYPE_DENIED':
          message = 'File type not allowed';
          break;
        case 'F_DUPLICATE':
          message = 'Duplicate file';
          break;
      }
      ElMessage.error(message);
      
      if (options.onError) {
        options.onError(null, type);
      }
    });

    this.uploaders.set(uploaderId, uploader);
    return uploaderId;
  }

  startUpload(uploaderId, files = null) {
    const uploader = this.uploaders.get(uploaderId);
    if (uploader) {
      if (files) {
        uploader.upload(files);
      } else {
        uploader.upload();
      }
    }
  }

  stopUpload(uploaderId, files = null) {
    const uploader = this.uploaders.get(uploaderId);
    if (uploader) {
      if (files) {
        uploader.stop(files);
      } else {
        uploader.stop();
      }
    }
  }

  removeFile(uploaderId, file) {
    const uploader = this.uploaders.get(uploaderId);
    if (uploader) {
      uploader.removeFile(file, true);
      this.uploadProgress.delete(file.id);
    }
  }

  getProgress(fileId) {
    return this.uploadProgress.get(fileId);
  }

  getAllProgress() {
    return Array.from(this.uploadProgress.values());
  }

  destroyUploader(uploaderId) {
    const uploader = this.uploaders.get(uploaderId);
    if (uploader) {
      uploader.destroy();
      this.uploaders.delete(uploaderId);
    }
  }

  updateUploadPath(uploaderId, path) {
    const uploader = this.uploaders.get(uploaderId);
    if (uploader) {
      uploader.option('formData', { path });
    }
  }
}

export default new FileUploader();