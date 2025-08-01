<!--
  User Menu Item Component

  Represents a menu item for selecting a user to view detailed analysis.
  Displays user info and available measurement dates as clickable chips.
  Allows importing measurement data via CSV file.
  Clicking the card or a date chip navigates to the user's detailed dashboard.

  Author: Adrien Maillard
-->

<template>
  <v-dialog v-model="measureDialogVisible" max-width="500">
    <v-card class="rounded-lg pa-4">
      <v-card-title class="text-h6 font-weight-bold d-flex align-center">
        <v-icon color="secondary" class="mr-2">mdi-chart-bar</v-icon>
        Measures Import Report
      </v-card-title>

      <v-divider class="my-2" />

      <v-card-text class="pt-2">
        <v-row class="mb-2" dense>
          <v-col cols="12">
            <v-alert type="success" density="compact" variant="tonal" border="start" border-color="success">
              <strong>{{ measureImportReport.successCount }}</strong> row<span
                v-if="measureImportReport.successCount !== 1">s</span> imported successfully.
            </v-alert>
          </v-col>
          <v-col cols="12" v-if="measureImportReport.skippedCount > 0">
            <v-alert type="warning" density="compact" variant="tonal" border="start" border-color="warning">
              <strong>{{ measureImportReport.skippedCount }}</strong> row<span
                v-if="measureImportReport.skippedCount !== 1">s</span> were skipped due to errors or duplicates.
            </v-alert>
          </v-col>
        </v-row>
      </v-card-text>

      <v-card-actions class="justify-end pt-0">
        <v-btn color="primary" variant="flat" @click="measureDialogVisible = false">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
  <v-card class="mb-4 pa-4 rounded-lg elevation-6" hover ripple style="cursor: pointer" @click="goToUser">
    <v-row align="center" justify="space-between">
      <v-col cols="auto" class="d-flex flex-column">
        <div class="d-flex align-center mb-2">
          <h3 class="mb-0 mr-2">{{ currentUser?.name }}</h3>
          <v-tooltip location="top">
            <template #activator="{ props }">
              <v-icon v-bind="props" icon="mdi-information-outline" color="grey" size="20" class="ml-2" />
            </template>
            <div>
              <div><strong>ID:</strong> {{ currentUser.id }}</div>
            </div>
          </v-tooltip>
        </div>
        <div class="d-flex flex-wrap">
          <template v-if="availableDates.length > 0">
            <v-chip v-for="(day, index) in availableDates" :key="index" text-color="white" size="small" class="ma-1"
              @click.stop="selectDate(index)">
              {{ day }}
            </v-chip>
          </template>
          <template v-else>
            <div class="text-body-2 text-grey-darken-1 ml-1 mt-1">No measurements available yet</div>
          </template>
        </div>
      </v-col>

      <v-col cols="auto">
        <div @click.stop>
          <CSVPicker label="Import Measures" @file-selected="selectMeasureCsvFile" color="secondary" />
        </div>
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { parseISO, format } from 'date-fns'
import CSVPicker from '@/view/components/CSVPicker.vue'

import { parseMeasuresFromCsv } from '@/utils/csv-parser'
import { useMainStore } from '@/data/stores/main-store'
import type { User } from '@/data/repositories/IUserRepository'

// Props: userId to identify the current user
const props = defineProps<{
  userId: string
}>()

const router = useRouter()
const store = useMainStore()

// Get current user from store by userId
const currentUser: User = store.users.find(user => user.id === props.userId)!

// Compute available measurement dates formatted for display, limit to 7, add ellipsis if more
const availableDates = computed(() => {
  const dateSet = store.availableDatesByUser.get(currentUser.id) || new Set()
  const allDates = Array.from(dateSet).sort()
  const maxToShow = 7
  const visibleDates = allDates.slice(0, maxToShow).map(dateStr =>
    format(parseISO(dateStr), 'EEE dd MMM yy')
  )
  if (allDates.length > maxToShow) {
    visibleDates.push('...')
  }
  return visibleDates
})

// Compute raw available dates for routing
const rawAvailableDates = computed(() => {
  const dateSet = store.availableDatesByUser.get(currentUser.id) || new Set()
  return Array.from(dateSet).sort()
})

// Navigate to user page with selected date when a date is chosen
function selectDate(index: number) {
  const rawDate = rawAvailableDates.value[index]
  if (!rawDate || rawDate === '...') return

  router.push({
    path: `/user/${currentUser.id}`,
    query: { date: rawDate }
  })
}

// State for measure import report and dialog visibility
const measureImportReport = ref({
  successCount: 0,
  skippedCount: 0,
})
const measureDialogVisible = ref(false)

// Handle CSV file import: parse, import measures, update report, show dialog
async function selectMeasureCsvFile(file: File) {
  const parsingResult = await parseMeasuresFromCsv(file)
  const importFeedback = await store.importMeasures(currentUser.id, parsingResult.signals)

  measureImportReport.value = {
    successCount: importFeedback.success,
    skippedCount: parsingResult.errorCount + importFeedback.skipped,
  }
  measureDialogVisible.value = true
}

// Navigate to user page with latest measurement date or without date if none available
function goToUser() {
  const dateSet = store.availableDatesByUser.get(currentUser.id)
  if (dateSet && dateSet.size > 0) {
    const sortedDates = Array.from(dateSet).sort()
    const latestDate = sortedDates[sortedDates.length - 1]
    router.push({
      path: `/user/${currentUser.id}`,
      query: { date: latestDate }
    })
  } else {
    router.push(`/user/${currentUser.id}`)
  }
}
</script>
