<template>
  <el-dialog
    v-model="dialogVisible"
    title="Rename Item"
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
          placeholder="New name"
          prefix-icon="Edit"
          @keyup.enter="handleRename"
        />
      </el-form-item>
    </el-form>
    
    <template #footer>
      <el-button @click="dialogVisible = false">Cancel</el-button>
      <el-button 
        type="primary" 
        :loading="loading"
        @click="handleRename"
      >
        Rename
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useFileManagerStore } from '@/stores/filemanager';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  item: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['update:modelValue', 'item-renamed']);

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
    { required: true, message: 'Please enter new name', trigger: 'blur' },
    { min: 1, message: 'Name cannot be empty', trigger: 'blur' },
    { 
      pattern: /^[^<>:"/\\|?*]+$/, 
      message: 'Name contains invalid characters', 
      trigger: 'blur' 
    }
  ]
};

const handleRename = async () => {
  if (!formRef.value || !props.item) return;
  
  try {
    await formRef.value.validate();
    loading.value = true;
    
    const result = await fileManagerStore.renameItem(props.item, form.name);
    
    if (result.success) {
      ElMessage.success('Item renamed successfully');
      dialogVisible.value = false;
      emit('item-renamed');
    } else {
      ElMessage.error(result.message);
    }
  } catch (error) {
    console.error('Rename validation failed:', error);
  } finally {
    loading.value = false;
  }
};

const resetForm = () => {
  form.name = '';
  if (formRef.value) {
    formRef.value.clearValidate();
  }
};

// Watch for item changes to populate form
watch(() => props.item, (newItem) => {
  if (newItem) {
    form.name = newItem.name;
  } else {
    resetForm();
  }
}, { immediate: true });

// Watch dialog visibility to reset form when closed
watch(dialogVisible, (visible) => {
  if (!visible) {
    resetForm();
  }
});
</script>