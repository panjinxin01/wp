<template>
  <el-dialog
    v-model="dialogVisible"
    title="Upload Files"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="upload-container">
      <div ref="uploadContainer" class="upload-area">
        <div class="upload-placeholder">
          <el-icon size="48" color="#c0c4cc">
            <UploadFilled />
          </el-icon>
          <p>Click or drag files here to upload</p>
          <p class="upload-hint">Support for chunked uploads with resume capability</p>
        </div>
      </div>
      
      <div v-if="uploadProgress.length > 0" class="upload-list">
        <h4>Upload Queue</h4>
        <div 
          v-for="progress in uploadProgress"
          :key="progress.file.id"
          class="upload-item"
        >
          <div class="upload-item-info">
            <div class="file-info">
              <el-icon>
                <Document v-if="progress.file.type !== 'folder'" />
                <Folder v-else />
              </el-icon>
              <span class="file-name">{{ progress.file.name }}</span>
              <span class="file-size">{{ formatFileSize(progress.file.size) }}</span>
            </div>
            <div class="upload-actions">
              <el-button 
                v-if="progress.status === 'uploading'"
                text 
                type="danger"
                @click="stopUpload(progress.file)"
              >
                <el-icon><VideoPlay /></el-icon>
              </el-button>
              <el-button 
                v-else-if="progress.status === 'paused'"
                text 
                type="primary"
                @click="resumeUpload(progress.file)"
              >
                <el-icon><VideoPlay /></el-icon>
              </el-button>
              <el-button 
                text 
                type="danger"
                @click="removeFile(progress.file)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
          
          <div class="upload-progress">
            <el-progress 
              :percentage="progress.progress" 
              :status="getProgressStatus(progress.status)"
              :show-text="false"
            />
            <div class="progress-info">
              <span class="progress-text">{{ progress.progress }}%</span>
              <span v-if="progress.status === 'uploading'" class="speed-info">
                {{ formatSpeed(progress.speed) }} - {{ formatTime(progress.remaining) }} remaining
              </span>
              <span v-else-if="progress.status === 'error'" class="error-text">
                Upload failed
              </span>
              <span v-else-if="progress.status === 'completed'" class="success-text">
                Upload completed
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">Cancel</el-button>
        <el-button 
          type="primary" 
          :disabled="hasUploadingFiles"
          @click="startUpload"
        >
          Start Upload
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { ElMessage } from 'element-plus';
import { 
  UploadFilled, Document, Folder, VideoPlay, Delete 
} from '@element-plus/icons-vue';
import uploader from '@/utils/uploader';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  currentPath: {
    type: String,
    default: '/'
  }
});

const emit = defineEmits(['update:modelValue', 'upload-complete']);

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const uploadContainer = ref();
const uploaderId = ref(null);
const uploadProgress = computed(() => uploader.getAllProgress());

const hasUploadingFiles = computed(() => {
  return uploadProgress.value.some(p => p.status === 'uploading');
});

const getProgressStatus = (status) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'error':
      return 'exception';
    default:
      return '';
  }
};

const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatSpeed = (bytesPerSecond) => {
  return formatFileSize(bytesPerSecond) + '/s';
};

const formatTime = (seconds) => {
  if (!seconds || seconds === Infinity) return '--';
  if (seconds < 60) return Math.round(seconds) + 's';
  if (seconds < 3600) return Math.round(seconds / 60) + 'm';
  return Math.round(seconds / 3600) + 'h';
};

const initUploader = () => {
  if (!uploadContainer.value) return;
  
  uploaderId.value = uploader.initUploader(uploadContainer.value, {
    multiple: true,
    path: props.currentPath,
    onFileQueued: (file) => {
      console.log('File queued:', file.name);
    },
    onProgress: () => {
      // Progress is handled by the uploader utility
    },
    onSuccess: (file) => {
      ElMessage.success(`${file.name} uploaded successfully`);
    },
    onError: (_, reason) => {
      ElMessage.error(`Upload failed: ${reason}`);
    },
    onComplete: () => {
      // Check if all uploads are complete
      const allComplete = uploadProgress.value.every(p => 
        p.status === 'completed' || p.status === 'error'
      );
      if (allComplete) {
        emit('upload-complete');
      }
    }
  });
};

const startUpload = () => {
  if (uploaderId.value) {
    uploader.startUpload(uploaderId.value);
  }
};

const stopUpload = (file) => {
  if (uploaderId.value) {
    uploader.stopUpload(uploaderId.value, file);
  }
};

const resumeUpload = (file) => {
  if (uploaderId.value) {
    uploader.startUpload(uploaderId.value, file);
  }
};

const removeFile = (file) => {
  if (uploaderId.value) {
    uploader.removeFile(uploaderId.value, file);
  }
};

const handleClose = () => {
  // Stop all uploads and clean up
  if (uploaderId.value) {
    uploader.stopUpload(uploaderId.value);
    uploader.destroyUploader(uploaderId.value);
    uploaderId.value = null;
  }
  dialogVisible.value = false;
};

// Watch for path changes
watch(() => props.currentPath, (newPath) => {
  if (uploaderId.value) {
    uploader.updateUploadPath(uploaderId.value, newPath);
  }
});

// Load WebUploader script
onMounted(() => {
  if (typeof window.WebUploader === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/webuploader@0.1.8/dist/webuploader.min.js';
    script.onload = () => {
      if (dialogVisible.value) {
        initUploader();
      }
    };
    document.head.appendChild(script);
  } else if (dialogVisible.value) {
    initUploader();
  }
});

onBeforeUnmount(() => {
  if (uploaderId.value) {
    uploader.destroyUploader(uploaderId.value);
  }
});

// Initialize uploader when dialog opens
watch(dialogVisible, (visible) => {
  if (visible && uploadContainer.value) {
    if (typeof window.WebUploader !== 'undefined') {
      initUploader();
    }
  }
});
</script>

<style scoped>
.upload-container {
  min-height: 200px;
}

.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  transition: border-color 0.2s;
  cursor: pointer;
}

.upload-area:hover {
  border-color: #409eff;
}

.upload-placeholder p {
  margin: 10px 0;
  color: #666;
}

.upload-hint {
  font-size: 12px;
  color: #999;
}

.upload-list {
  margin-top: 20px;
  max-height: 300px;
  overflow-y: auto;
}

.upload-list h4 {
  margin: 0 0 15px 0;
  font-size: 14px;
  color: #333;
}

.upload-item {
  padding: 15px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  margin-bottom: 10px;
}

.upload-item-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.file-name {
  font-weight: 500;
  color: #333;
}

.file-size {
  font-size: 12px;
  color: #999;
}

.upload-actions {
  display: flex;
  gap: 4px;
}

.upload-progress {
  margin-top: 8px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 5px;
  font-size: 12px;
}

.progress-text {
  color: #666;
  font-weight: 500;
}

.speed-info {
  color: #999;
}

.error-text {
  color: #f56c6c;
}

.success-text {
  color: #67c23a;
}

.dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>