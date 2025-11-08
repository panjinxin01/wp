<template>
  <div class="file-manager">
    <el-container>
      <!-- Header -->
      <el-header class="file-manager-header">
        <div class="header-left">
          <h1>File Manager</h1>
        </div>
        <div class="header-right">
          <el-button type="primary" @click="showUploadDialog = true">
            <el-icon><Upload /></el-icon>
            Upload Files
          </el-button>
          <el-dropdown @command="handleUserMenu">
            <el-button text>
              {{ authStore.user?.name || 'User' }}
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">Logout</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-container>
        <!-- Sidebar -->
        <el-aside width="250px" class="file-manager-sidebar">
          <div class="sidebar-content">
            <div class="sidebar-section">
              <h3>Quick Access</h3>
              <div class="quick-access-items">
                <div 
                  class="quick-access-item"
                  :class="{ active: fileManagerStore.currentPath === '/' }"
                  @click="fileManagerStore.navigateToFolder('/')"
                >
                  <el-icon><Folder /></el-icon>
                  <span>Home</span>
                </div>
                <div 
                  class="quick-access-item"
                  @click="showCreateFolderDialog"
                >
                  <el-icon><FolderAdd /></el-icon>
                  <span>New Folder</span>
                </div>
              </div>
            </div>
            
            <div class="sidebar-section">
              <h3>Storage</h3>
              <div class="storage-info">
                <el-progress 
                  :percentage="storagePercentage" 
                  :show-text="false"
                  :stroke-width="8"
                />
                <div class="storage-text">
                  {{ formatFileSize(storageUsed) }} of {{ formatFileSize(storageTotal) }} used
                </div>
              </div>
            </div>
          </div>
        </el-aside>

        <!-- Main Content -->
        <el-main class="file-manager-main">
          <!-- Breadcrumb -->
          <div class="breadcrumb-container">
            <el-breadcrumb separator="/">
              <el-breadcrumb-item 
                v-for="item in fileManagerStore.breadcrumbItems"
                :key="item.path"
                :to="{ path: '/', query: { path: item.path } }"
                @click.prevent="fileManagerStore.navigateToFolder(item.path)"
              >
                {{ item.name }}
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>

          <!-- Toolbar -->
          <div class="toolbar">
            <div class="toolbar-left">
              <el-button-group>
                <el-button 
                  :type="fileManagerStore.viewMode === 'grid' ? 'primary' : ''"
                  @click="fileManagerStore.viewMode = 'grid'"
                >
                  <el-icon><Grid /></el-icon>
                </el-button>
                <el-button 
                  :type="fileManagerStore.viewMode === 'list' ? 'primary' : ''"
                  @click="fileManagerStore.viewMode = 'list'"
                >
                  <el-icon><List /></el-icon>
                </el-button>
              </el-button-group>
              
              <el-button 
                v-if="fileManagerStore.currentPath !== '/'"
                @click="fileManagerStore.navigateUp"
              >
                <el-icon><ArrowUp /></el-icon>
                Up
              </el-button>
            </div>
            
            <div class="toolbar-right">
              <el-dropdown @command="fileManagerStore.toggleSort">
                <el-button text>
                  Sort by {{ fileManagerStore.sortBy }}
                  <el-icon class="el-icon--right">
                    <ArrowUp v-if="fileManagerStore.sortOrder === 'asc'" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="name">Name</el-dropdown-item>
                    <el-dropdown-item command="size">Size</el-dropdown-item>
                    <el-dropdown-item command="modified">Modified</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>

          <!-- File Grid/List -->
          <div v-loading="fileManagerStore.loading" class="file-container">
            <!-- Grid View -->
            <div v-if="fileManagerStore.viewMode === 'grid'" class="file-grid">
              <div 
                v-for="item in fileManagerStore.sortedItems"
                :key="item.path"
                class="file-item"
                :class="{ selected: isSelected(item) }"
                @click="toggleSelection(item)"
                @dblclick="handleItemDoubleClick(item)"
              >
                <div class="file-icon">
                  <el-icon size="48">
                    <Folder v-if="item.type === 'folder'" />
                    <Document v-else />
                  </el-icon>
                </div>
                <div class="file-name" :title="item.name">
                  {{ item.name }}
                </div>
                <div class="file-info">
                  {{ item.type === 'folder' ? 'Folder' : formatFileSize(item.size) }}
                </div>
              </div>
            </div>

            <!-- List View -->
            <div v-else class="file-list">
              <el-table 
                style="width: 100%"
                :data="fileManagerStore.sortedItems"
                @selection-change="handleSelectionChange"
              >
                <el-table-column type="selection" width="55" />
                <el-table-column label="Name" min-width="200">
                  <template #default="{ row }">
                    <div class="file-name-cell">
                      <el-icon>
                        <Folder v-if="row.type === 'folder'" />
                        <Document v-else />
                      </el-icon>
                      <span @dblclick="handleItemDoubleClick(row)">{{ row.name }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="size" label="Size" width="120">
                  <template #default="{ row }">
                    {{ row.type === 'folder' ? '-' : formatFileSize(row.size) }}
                  </template>
                </el-table-column>
                <el-table-column prop="modified" label="Modified" width="150">
                  <template #default="{ row }">
                    {{ formatDate(row.modified) }}
                  </template>
                </el-table-column>
                <el-table-column label="Actions" width="120">
                  <template #default="{ row }">
                    <el-dropdown @command="(cmd) => handleItemAction(cmd, row)">
                      <el-button text>
                        <el-icon><MoreFilled /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="rename">Rename</el-dropdown-item>
                          <el-dropdown-item v-if="row.type === 'file'" command="download">Download</el-dropdown-item>
                          <el-dropdown-item command="delete" divided>Delete</el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-main>
      </el-container>
    </el-container>

    <!-- Upload Dialog -->
    <UploadDialog 
      v-model="showUploadDialog"
      :current-path="fileManagerStore.currentPath"
      @upload-complete="fileManagerStore.fetchDirectory"
    />

    <!-- Create Folder Dialog -->
    <CreateFolderDialog 
      v-model="showCreateFolderDialogVisible"
      :parent-path="fileManagerStore.currentPath"
      @folder-created="fileManagerStore.fetchDirectory"
    />

    <!-- Rename Dialog -->
    <RenameDialog 
      v-model="showRenameDialog"
      :item="renameItem"
      @item-renamed="fileManagerStore.fetchDirectory"
    />

    <!-- Delete Confirmation -->
    <el-dialog
      v-model="showDeleteDialog"
      title="Confirm Delete"
      width="400px"
    >
      <p>Are you sure you want to delete {{ itemsToDelete.length }} item(s)?</p>
      <p>This action cannot be undone.</p>
      <template #footer>
        <el-button @click="showDeleteDialog = false">Cancel</el-button>
        <el-button type="danger" @click="confirmDelete">Delete</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { 
  Upload, Folder, FolderAdd, Grid, List, ArrowUp, 
  ArrowDown, Document, MoreFilled 
} from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';
import { useFileManagerStore } from '@/stores/filemanager';
import UploadDialog from '@/components/UploadDialog.vue';
import CreateFolderDialog from '@/components/CreateFolderDialog.vue';
import RenameDialog from '@/components/RenameDialog.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const fileManagerStore = useFileManagerStore();

// Dialog states
const showUploadDialog = ref(false);
const showCreateFolderDialogVisible = ref(false);
const showRenameDialog = ref(false);
const showDeleteDialog = ref(false);
const renameItem = ref(null);
const itemsToDelete = ref([]);

// Mock storage info
const storageUsed = ref(1024 * 1024 * 1024 * 2.5); // 2.5GB
const storageTotal = ref(1024 * 1024 * 1024 * 10); // 10GB

const storagePercentage = computed(() => {
  return Math.round((storageUsed.value / storageTotal.value) * 100);
});

const isSelected = (item) => {
  return fileManagerStore.selectedItems.some(selected => selected.path === item.path);
};

const toggleSelection = (item) => {
  const index = fileManagerStore.selectedItems.findIndex(selected => selected.path === item.path);
  if (index === -1) {
    fileManagerStore.selectedItems.push(item);
  } else {
    fileManagerStore.selectedItems.splice(index, 1);
  }
};

const handleSelectionChange = (selection) => {
  fileManagerStore.selectedItems = selection;
};

const handleItemDoubleClick = (item) => {
  if (item.type === 'folder') {
    fileManagerStore.navigateToFolder(item.path);
  } else {
    // Handle file open/download
    handleItemAction('download', item);
  }
};

const handleItemAction = (command, item) => {
  switch (command) {
    case 'rename':
      renameItem.value = item;
      showRenameDialog.value = true;
      break;
    case 'download':
      downloadFile(item);
      break;
    case 'delete':
      itemsToDelete.value = [item];
      showDeleteDialog.value = true;
      break;
  }
};

const downloadFile = (item) => {
  const link = document.createElement('a');
  link.href = `/api/files/download?path=${encodeURIComponent(item.path)}`;
  link.download = item.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const showCreateFolderDialog = () => {
  showCreateFolderDialogVisible.value = true;
};

const confirmDelete = async () => {
  const result = await fileManagerStore.deleteItems(itemsToDelete.value);
  if (result.success) {
    ElMessage.success('Items deleted successfully');
    showDeleteDialog.value = false;
  } else {
    ElMessage.error(result.message);
  }
};

const handleUserMenu = (command) => {
  if (command === 'logout') {
    authStore.logout();
    router.push('/login');
  }
};

const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDate = (timestamp) => {
  if (!timestamp) return '-';
  return new Date(timestamp).toLocaleDateString();
};

onMounted(() => {
  const path = route.query.path || '/';
  fileManagerStore.fetchDirectory(path);
});
</script>

<style scoped>
.file-manager {
  height: 100vh;
}

.file-manager-header {
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-left h1 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.file-manager-sidebar {
  background: #f8f9fa;
  border-right: 1px solid #ebeef5;
}

.sidebar-content {
  padding: 20px;
}

.sidebar-section {
  margin-bottom: 30px;
}

.sidebar-section h3 {
  margin: 0 0 15px 0;
  font-size: 14px;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.quick-access-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-access-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.quick-access-item:hover {
  background: #e9ecef;
}

.quick-access-item.active {
  background: #409eff;
  color: white;
}

.storage-info {
  padding: 15px;
  background: white;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.storage-text {
  margin-top: 10px;
  font-size: 12px;
  color: #666;
}

.file-manager-main {
  background: #fff;
  padding: 0;
}

.breadcrumb-container {
  padding: 15px 20px;
  border-bottom: 1px solid #ebeef5;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  border-bottom: 1px solid #ebeef5;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.file-container {
  padding: 20px;
  min-height: 400px;
}

.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 15px;
}

.file-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.file-item:hover {
  background: #f8f9fa;
  border-color: #e9ecef;
}

.file-item.selected {
  background: #ecf5ff;
  border-color: #409eff;
}

.file-icon {
  margin-bottom: 8px;
  color: #666;
}

.file-name {
  font-size: 12px;
  text-align: center;
  word-break: break-all;
  margin-bottom: 4px;
  color: #333;
}

.file-info {
  font-size: 11px;
  color: #999;
}

.file-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-name-cell span {
  cursor: pointer;
}

.file-name-cell span:hover {
  color: #409eff;
}
</style>