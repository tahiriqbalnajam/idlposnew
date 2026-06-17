<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance } from 'element-plus'
import { useCustomersStore } from '@/stores/customers'
import type { Customer } from '@/types'

interface Props {
  visible: boolean
  customer: Customer | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'saved', customer?: Customer): void
}>()

const customersStore = useCustomersStore()

const formRef = ref<FormInstance | null>(null)
const submitting = ref(false)

const form = ref({
  name: '',
  phone: '',
  email: '',
  address: '',
  cnic: '',
  notes: '',
})

const rules = {
  name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
}

const isEditing = computed(() => props.customer !== null)
const title = computed(() => (isEditing.value ? 'Edit Customer' : 'New Customer'))

function reset() {
  form.value = {
    name: props.customer?.name ?? '',
    phone: props.customer?.phone ?? '',
    email: props.customer?.email ?? '',
    address: props.customer?.address ?? '',
    cnic: props.customer?.cnic ?? '',
    notes: props.customer?.notes ?? '',
  }
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) reset()
  }
)

function close() {
  emit('update:visible', false)
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const payload: Partial<Customer> = {
      name: form.value.name.trim(),
      phone: form.value.phone.trim() || null,
      email: form.value.email.trim() || null,
      address: form.value.address.trim() || null,
      cnic: form.value.cnic.trim() || null,
      notes: form.value.notes.trim() || null,
    }

    let result: { success: boolean; id?: number; message?: string }
    if (isEditing.value && props.customer) {
      result = await customersStore.updateCustomer({ ...payload, id: props.customer.id })
    } else {
      result = await customersStore.createCustomer(payload)
    }

    if (result.success) {
      ElMessage.success(isEditing.value ? 'Customer updated' : 'Customer created')
      emit('saved')
      close()
    } else {
      ElMessage.error(result.message ?? 'Save failed')
    }
  } catch (err) {
    console.error(err)
    ElMessage.error('Save failed')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    :title="title"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @closed="close"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
      <ElFormItem label="Name" prop="name">
        <ElInput v-model="form.name" placeholder="Customer name" />
      </ElFormItem>

      <div class="form-row">
        <ElFormItem label="Phone" class="form-col">
          <ElInput v-model="form.phone" placeholder="Phone number" />
        </ElFormItem>
        <ElFormItem label="CNIC" class="form-col">
          <ElInput v-model="form.cnic" placeholder="CNIC / ID" />
        </ElFormItem>
      </div>

      <ElFormItem label="Email">
        <ElInput v-model="form.email" placeholder="Email address" />
      </ElFormItem>

      <ElFormItem label="Address">
        <ElInput v-model="form.address" type="textarea" :rows="2" placeholder="Address" />
      </ElFormItem>

      <ElFormItem label="Notes">
        <ElInput v-model="form.notes" type="textarea" :rows="2" placeholder="Internal notes" />
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton @click="close">Cancel</ElButton>
      <ElButton type="primary" :loading="submitting" @click="submit">Save</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-col {
  margin-bottom: 0;
}

.form-col :deep(.el-form-item__content) {
  width: 100%;
}
</style>
