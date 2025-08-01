<!--
  CSV File Picker Component

  Provides a button to select a CSV file.

  Author: Adrien Maillard
-->

<template>
  <div>
    <v-btn :color="color" @click="(e: any) => { e.stopPropagation(); triggerFileInput() }">
      {{ label }}
    </v-btn>
    <!-- Hidden file input for CSV files -->
    <input ref="fileInput" type="file" accept=".csv" style="display: none" @change="handleFileChange" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

// Props with default values for label, button color, and height
const props = withDefaults(defineProps<{
  label?: string
  color?: string
  height?: string | number
}>(), {
  label: 'Choose CSV File',
  color: 'primary',
  height: '56'
})

// Reference to the hidden file input element
const fileInput = ref<HTMLInputElement | null>(null)

// Define custom event emitter for 'file-selected' with a File payload
const emit = defineEmits<{
  (e: 'file-selected', file: File): void
}>()

// Programmatically trigger the file input click to open file dialog
function triggerFileInput() {
  fileInput.value?.click()
}

// Handle file selection and emit the selected file event
function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    emit('file-selected', file)
    // Clear input value to allow re-selecting the same file if needed
    target.value = ''
  }
}
</script>
