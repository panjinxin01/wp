import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/utils/api';

export const useFileManagerStore = defineStore('filemanager', () => {
  const files = ref([]);
  const folders = ref([]);
  const currentPath = ref('/');
  const loading = ref(false);
  const selectedItems = ref([]);
  const viewMode = ref('grid'); // 'grid' or 'list'
  const sortBy = ref('name'); // 'name', 'size', 'modified'
  const sortOrder = ref('asc'); // 'asc', 'desc'

  const breadcrumbItems = computed(() => {
    const parts = currentPath.value.split('/').filter(Boolean);
    const items = [{ name: 'Home', path: '/' }];
    
    let currentPathBuild = '';
    parts.forEach(part => {
      currentPathBuild += '/' + part;
      items.push({
        name: part,
        path: currentPathBuild
      });
    });
    
    return items;
  });

  const sortedItems = computed(() => {
    const allItems = [
      ...folders.value.map(folder => ({ ...folder, type: 'folder' })),
      ...files.value.map(file => ({ ...file, type: 'file' }))
    ];

    return allItems.sort((a, b) => {
      // Folders come first
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }

      let aValue = a[sortBy.value];
      let bValue = b[sortBy.value];

      if (sortBy.value === 'size') {
        aValue = aValue || 0;
        bValue = bValue || 0;
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder.value === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  });

  const fetchDirectory = async (path = '/') => {
    loading.value = true;
    try {
      const response = await api.get(`/files/directory?path=${encodeURIComponent(path)}`);
      files.value = response.data.files || [];
      folders.value = response.data.folders || [];
      currentPath.value = path;
      selectedItems.value = [];
    } catch (error) {
      console.error('Failed to fetch directory:', error);
    } finally {
      loading.value = false;
    }
  };

  const createFolder = async (name, parentPath = currentPath.value) => {
    try {
      const response = await api.post('/files/folder', {
        name,
        path: parentPath
      });
      await fetchDirectory(currentPath.value);
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to create folder' 
      };
    }
  };

  const deleteItems = async (items) => {
    try {
      await api.delete('/files', {
        data: { items }
      });
      await fetchDirectory(currentPath.value);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to delete items' 
      };
    }
  };

  const renameItem = async (item, newName) => {
    try {
      await api.put('/files/rename', {
        oldPath: item.path,
        newName
      });
      await fetchDirectory(currentPath.value);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to rename item' 
      };
    }
  };

  const navigateToFolder = (path) => {
    fetchDirectory(path);
  };

  const navigateUp = () => {
    const parts = currentPath.value.split('/').filter(Boolean);
    parts.pop();
    const parentPath = parts.length > 0 ? '/' + parts.join('/') : '/';
    fetchDirectory(parentPath);
  };

  const toggleSort = (field) => {
    if (sortBy.value === field) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
    } else {
      sortBy.value = field;
      sortOrder.value = 'asc';
    }
  };

  return {
    files,
    folders,
    currentPath,
    loading,
    selectedItems,
    viewMode,
    sortBy,
    sortOrder,
    breadcrumbItems,
    sortedItems,
    fetchDirectory,
    createFolder,
    deleteItems,
    renameItem,
    navigateToFolder,
    navigateUp,
    toggleSort
  };
});