<script setup lang="ts">
import { ref, watch } from 'vue'
import JsBarcode from 'jsbarcode'

interface Props {
  value: string
  width?: number
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  width: 2,
  height: 60,
})

const barcodeRef = ref<SVGSVGElement | null>(null)

watch(
  [() => props.value, () => props.width, () => props.height],
  () => {
    if (barcodeRef.value && props.value) {
      JsBarcode(barcodeRef.value, props.value, {
        format: 'CODE128',
        width: props.width,
        height: props.height,
        displayValue: true,
        fontSize: 14,
        margin: 10,
      })
    }
  },
  { immediate: true }
)
</script>

<template>
  <svg ref="barcodeRef" class="barcode-svg"></svg>
</template>

<style scoped>
.barcode-svg {
  max-width: 100%;
}
</style>
