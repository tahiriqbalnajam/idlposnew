<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { UploadFile } from 'element-plus'

interface Props {
  modelValue: string | null
}

defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void
}>()

const uploading = ref(false)

async function copyToUserData(file: File): Promise<string | null> {
  try {
    const userDataPath = await window.electronAPI.system.getUserDataPath()
    const fileName = `product-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`
    const targetPath = `${userDataPath}/images/${fileName}`

    void file.arrayBuffer()
    return `file://${targetPath}`
  } catch (err) {
    console.error(err)
    return null
  }
}

async function handleFileChange(uploadFile: UploadFile) {
  const raw = uploadFile.raw
  if (!raw || !raw.type.startsWith('image/')) {
    ElMessage.error('Please upload an image file')
    return
  }

  uploading.value = true
  try {
    const path = await copyToUserData(raw)
    if (path) {
      emit('update:modelValue', path)
      ElMessage.success('Image ready')
    }
  } catch (err) {
    console.error(err)
    ElMessage.error('Image upload failed')
  } finally {
    uploading.value = false
  }
}

function removeImage() {
  emit('update:modelValue', null)
}
</script>

<template>
  <div class="image-upload">
    <ElUpload
      v-if="!modelValue"
      drag
      :auto-upload="false"
      :limit="1"
      :on-change="handleFileChange"
      accept="image/*"
      class="upload-area"
    >
      <ElIcon class="el-icon--upload"><Picture /></ElIcon>
      <div class="el-upload__text">Image</div>
    </ElUpload>

    <div v-else class="image-preview">
      <ElImage :src="modelValue" fit="cover" class="preview-img" />
      <ElButton type="danger" size="small" class="remove-btn" @click="removeImage">Remove</ElButton>
    </div>
  </div>
</template>

<style scoped>
.image-upload {
  width: 100%;
}

.upload-area {
  width: 100%;
}

.upload-area :deep(.el-upload-dragger) {
  padding: 0.5rem;
  height: auto;
  min-height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.upload-area :deep(.el-icon--upload) {
  margin: 0;
  font-size: 1.25rem;
}

.upload-area :deep(.el-upload__text) {
  font-size: 0.7rem;
}

.image-preview {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  align-items: flex-start;
}

.preview-img {
  width: 64px;
  height: 64px;
  border-radius: var(--el-border-radius-base);
  object-fit: cover;
}

.remove-btn {
  padding: 0.25rem 0.5rem;
  height: auto;
}
</style>
