<template>
  <el-dialog
    v-model="dialogVisible"
    title="Create New Folder"
    width="400px"
  >
    <el-form 
      ref="formRef"
      :model="form" 
      :rules="rules"
      label-width="0"
    >
      <el-form-item prop="name">
        <el-input
          v-model="form.name"
          placeholder="Folder name"
          prefix-icon="Folder"
          @keyup.enter="handleCreate"
        />
      </el-form-item>
    </el-form>
    
    <template #footer>
      <el-button @click="dialogVisible = false">Cancel</el-button>
      <el-button 
        type="primary" 
        :loading="loading"
        @click="handleCreate"
      >
        Create
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { useFileManagerStore } from '@/stores/filemanager';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  parentPath: {
    type: String,
    default: '/'
  }
});

const emit = defineEmits(['update:modelValue', 'folder-created']);

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const fileManagerStore = useFileManagerStore();
const formRef = ref();
const loading = ref(false);

const form = reactive({
  name: ''
});

const rules = {
  name: [
    { required: true, message: 'Please enter folder name', trigger: 'blur' },
    { min: 1, message: 'Folder name cannot be empty', trigger: 'blur' },
    { 
      pattern: /^[^<>:"/\\|?*]+$/, 
      message: 'Folder name contains invalid characters', 
      trigger: 'blur' 
    }
  ]
};

const handleCreate = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    loading.value = true;
    
    const result = await fileManagerStore.createFolder(form.name, props.parentPath);
    
    if (result.success) {
      ElMessage.success('Folder created successfully');
      form.name = '';
      dialogVisible.value = false;
      emit('folder-created');
    } else {
      ElMessage.error(result.message);
    }
  } catch (error) {
    console.error('Folder creation validation failed:', error);
  } finally {
    loading.value = false;
  }
};

// Reset form when dialog opens/closes
const resetForm = () => {
  form.name = '';
  if (formRef.value) {
    formRef.value.clearValidate();
  }
};

// Watch dialog visibility to reset form
watch(dialogVisible, (visible) => {
  if (!visible) {
    resetForm();
  }
});
</script>

<script>
import { watch } from 'vue';
</script>