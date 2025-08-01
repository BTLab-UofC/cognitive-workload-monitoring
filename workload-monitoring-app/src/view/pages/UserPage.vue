<!--
  User Dashboard Page

  Displays detailed user info, physiological signals, and workload assessments.
  Supports filtering by time frame and date selection.
  Includes error dialog for handling data fetch or processing errors.

  Author: Adrien Maillard
-->

<template>
  <v-dialog v-model="errorDialogVisible" max-width="500">
    <v-card class="rounded-lg pa-4">
      <v-card-title class="text-h6 font-weight-bold d-flex align-center">
        <v-icon color="primary" class="mr-2">mdi-alert-circle</v-icon>
        Error
      </v-card-title>

      <v-divider class="my-2" />

      <v-card-text class="pt-2">
        <v-alert type="error" density="compact" variant="tonal" border="start" border-color="error">
          {{ errorMessage }}
        </v-alert>
      </v-card-text>

      <v-card-actions class="justify-end pt-0">
        <v-btn color="primary" text @click="closeErrorDialog">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <DefaultLayout v-if="user">
    <v-container fluid class="pt-0">
      <v-row class="mb-0" align="center" justify="space-between">
        <v-col cols="12" md="6">
          <h1 class="mb-0">Dashboard</h1>
        </v-col>
        <v-col cols="12" md="6" class="d-flex justify-end align-center">
          <v-select v-model="selectedTimeFrame" :items="['Day', 'Week', 'Day Shift', 'Night Shift']"
            density="comfortable" variant="outlined" class="mr-2" style="max-width: 160px;" hide-details
            label="Time Frame" />

          <v-menu v-model="dateMenu" :close-on-content-click="false" location="bottom" transition="scale-transition">
            <template #activator="{ props }">
              <v-text-field v-bind="props" v-model="formattedDate" readonly density="comfortable" variant="outlined"
                prepend-inner-icon="mdi-calendar" hide-details="auto" />
            </template>

            <v-date-picker v-model="selectedDate" color="primary" @update:model-value="onDateSelected"
              :allowed-dates="allowedDatesFn" />
          </v-menu>
        </v-col>
      </v-row>

      <v-row align="stretch" class="mt-0">
        <v-col cols="12" md="8">
          <v-card class="pa-6 h-100 elevation-6">
            <v-row align="center" class="mb-2">
              <v-col cols="auto">
                <v-avatar color="secondary" size="40">
                  <v-icon color="white">mdi-account</v-icon>
                </v-avatar>
              </v-col>
              <v-col class="pb-0 pt-0">
                <div class="d-flex align-center">
                  <h3 class="mb-4 mt-3  mr-3">{{ user.name }}</h3>
                  <v-tooltip location="top">
                    <template #activator="{ props }">
                      <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
                    </template>
                    <div style="max-width: 260px; white-space: normal;">
                      Demographic and personality characteristics are collected to support stress estimation, as
                      individuals
                      may respond differently to stressful situations based on their personal traits.
                    </div>
                  </v-tooltip>
                </div>
              </v-col>
            </v-row>

            <!-- Characteristics -->
            <v-row v-if="user" dense>
              <!-- Visible Fields -->
              <v-col cols="12" sm="6" v-for="field in visibleFields" :key="field.name" class="py-1 px-4">
                <div class="d-flex justify-space-between">
                  <span class="font-weight-medium text-grey-darken-1">
                    {{ field.display_name }}
                  </span>
                  <span v-if="field.value_meaning" class="font-weight-bold">
                    {{ field.value_meaning[user.characteristics[field.name]] }}
                  </span>
                  <span v-else class="font-weight-bold">
                    {{ user.characteristics[field.name] }}
                  </span>
                </div>
              </v-col>

              <!-- Hidden Fields (conditionally shown) -->
              <v-col cols="12" sm="6" v-for="field in hiddenFields" :key="'hidden-' + field.name" class="py-1 px-4"
                v-show="showHidden">
                <div class="d-flex justify-space-between">
                  <span class="font-weight-medium text-grey-darken-1">
                    {{ field.display_name }}
                  </span>
                  <span v-if="field.value_meaning" class="font-weight-bold">
                    {{ field.value_meaning[user.characteristics[field.name]] }}
                  </span>
                  <span v-else class="font-weight-bold">
                    {{ user.characteristics[field.name] }}
                  </span>
                </div>
              </v-col>
            </v-row>

            <!-- Show more button -->
            <v-row v-if="hiddenFields.length" class="mt-2">
              <v-col cols="12" class="d-flex justify-end pa-0">
                <v-btn variant="plain" color="grey-darken-1" @click="showHidden = !showHidden" class="text-caption">
                  <template v-if="!showHidden">
                    Show {{ hiddenFields.length }} more hidden characteristic{{ hiddenFields.length > 1 ? 's' : '' }}
                  </template>
                  <template v-else>
                    Hide characteristics
                  </template>
                </v-btn>
              </v-col>
            </v-row>
          </v-card>
        </v-col>

        <v-col cols="12" md="4">
          <v-card class="pa-4 elevation-6 pb-6 h-100">
            <StressPieChart :start-date="dateRange.start" :end-date="dateRange.end" :user-id="userId" />
          </v-card>
        </v-col>
        <v-col cols="6">
          <v-card class="pa-4 elevation-6 h-100">
            <div class="d-flex align-center ml-3 mb-1 mt-3">
              <h3 class="mb-0 mr-2">Physiological Signals</h3>
              <v-tooltip location="top">
                <template #activator="{ props }">
                  <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
                </template>
                <div style="max-width: 260px; white-space: normal;">
                  Physiological signals are collected in order to monitor worker workloads and stress levels.
                  Click on a signal name to scroll to its detailed chart view in the section below.
                </div>
              </v-tooltip>
            </div>

            <v-row dense class="mt-3">
              <v-col v-for="signal in signalsConfig" :key="signal.name" cols="12" sm="6" class="py-1 px-4 ">
                <a :href="`#signal-${signal.name}`"
                  class="custum-link d-flex align-center text-body-2 font-weight-medium text-decoration-none">
                  <v-icon size="16" class="mr-2">mdi-chevron-down</v-icon>
                  {{ signal.display_name || signal.name }}
                </a>
              </v-col>
            </v-row>
          </v-card>
        </v-col>
        <v-col cols="6">
          <v-card class="pa-4 elevation-6 pb-6 h-100 d-flex flex-column">
            <div>
              <div class="d-flex align-center ml-3 mb-1 mt-3">
                <h3 class="mb-0 mr-2">Workload Assessment Models</h3>
                <v-tooltip location="top">
                  <template #activator="{ props }">
                    <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
                  </template>
                  <div style="max-width: 260px; white-space: normal;">
                    Stress levels are estimated using machine learning models trained on physiological data.
                    Below is a list of all available models used for assessment.
                  </div>
                </v-tooltip>
              </div>
              <v-row dense class="mt-3">
                <v-col v-for="model in getConfig().models" :key="model.name" cols="12" sm="6" class="py-1 px-4">
                  <p class="d-flex align-center text-body-2 font-weight-medium">
                    <v-icon size="16" class="mr-2">mdi-circle-medium</v-icon>
                    {{ model.name }}
                  </p>
                </v-col>
              </v-row>
            </div>

            <div class="d-flex justify-end mt-4 pr-2">
              <a :href="`#model-comparison`"
                class="custum-link d-flex align-center text-body-2 font-weight-medium text-decoration-none mt-2">
                <v-icon size="16" class="mr-2 transition-fast">mdi-chevron-down</v-icon>
                Go to Models Overview
              </a>

            </div>
          </v-card>
        </v-col>
        <v-col cols="12">
          <StressOverview :start-date="dateRange.start" :end-date="dateRange.end" :user-id="userId" />
        </v-col>
      </v-row>

      <v-row class="mb-0" align="center" justify="space-between">
        <v-col cols="12" md="6" class="d-flex align-center">
          <h3 class="mb-0">Physiological Indicator</h3>
        </v-col>
      </v-row>

      <v-row class="mt-1" justify="center" v-for="signal in signalsConfig" :key="signal.name">
        <v-col cols="12">
          <div :id="`signal-${signal.name}`">
            <SignalDetails :signal="signal.name" :start-date="dateRange.start" :end-date="dateRange.end" />
          </div>
        </v-col>
      </v-row>
      <v-row class="mt-1" justify="center">
        <v-col cols="12" id="model-comparison">
          <ModelOverview :start-date="dateRange.start" :end-date="dateRange.end" :user-id="userId" />
        </v-col>
      </v-row>
    </v-container>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { format, startOfWeek, endOfWeek, parseISO, isValid } from 'date-fns'
import DefaultLayout from '@/view/layouts/DefaultLayout.vue'
import SignalDetails from '@/view/components/SignalDetails.vue'
import StressOverview from '@/view/components/StressOverview.vue'
import ModelOverview from '@/view/components/ModelOverview.vue'
import StressPieChart from '@/view/components/StressPieChart.vue'
import { useMainStore } from '@/data/stores/main-store'
import { getConfig } from '@/utils/config'

const route = useRoute()
const router = useRouter()
const store = useMainStore()

// Get user ID from route params and find user in store
const userId = route.params.id as string
const user = computed(() => store.users.find(u => u.id === userId))

// Load config data for measurements and user profile
const signalsConfig = getConfig().data.measurements.fields
const profileConfig = getConfig().data.user_profile.fields

// Control to show/hide hidden user profile fields
const showHidden = ref(false)

// Separate visible and hidden profile fields
const visibleFields = computed(() =>
  profileConfig.filter((field) => field.hidden !== true)
)
const hiddenFields = computed(() =>
  profileConfig.filter((field) => field.hidden === true)
)

// Time frame and date selection state
const selectedTimeFrame = ref<'Day' | 'Week' | 'Day Shift' | 'Night Shift'>('Day')
const selectedDate = ref(new Date())
const selectedWeekRange = ref<{ start: Date, end: Date } | null>(null)
const dateMenu = ref(false)

// Compute date range based on selected time frame and date
const dateRange = computed(() => {
  const start = new Date(selectedDate.value)
  const end = new Date(start)

  switch (selectedTimeFrame.value) {
    case 'Day':
      start.setHours(0, 0, 0, 0)
      end.setDate(end.getDate() + 1)
      end.setHours(0, 0, 0, 0)
      break

    case 'Day Shift':
      start.setHours(8, 0, 0, 0)
      end.setHours(20, 0, 0, 0)
      break

    case 'Night Shift':
      start.setHours(20, 0, 0, 0)
      end.setDate(end.getDate() + 1)
      end.setHours(8, 0, 0, 0)
      break

    case 'Week':
      if (selectedWeekRange.value) {
        return {
          start: new Date(selectedWeekRange.value.start),
          end: new Date(selectedWeekRange.value.end)
        }
      }
  }

  return { start, end }
})

// Format the date or week range for display
const formattedDate = computed(() => {
  if (selectedTimeFrame.value === 'Week' && selectedWeekRange.value) {
    return `${format(selectedWeekRange.value.start, 'PP')} - ${format(selectedWeekRange.value.end, 'PP')}`
  }
  return format(selectedDate.value, 'PP')
})

// Handle date selection changes
function onDateSelected(date: Date) {
  selectedDate.value = date
  dateMenu.value = false

  if (selectedTimeFrame.value === 'Week') {
    const start = startOfWeek(date, { weekStartsOn: 1 })
    const end = endOfWeek(date, { weekStartsOn: 1 })
    selectedWeekRange.value = { start, end }
  }

  // Fetch measures for new date range
  if (user.value) {
    store.fetchMeasures(user.value.id, dateRange.value.start, dateRange.value.end)
  }
}

// Update measures when time frame changes
watch(selectedTimeFrame, () => {
  if (selectedTimeFrame.value === 'Week') {
    const start = startOfWeek(selectedDate.value, { weekStartsOn: 1 })
    const end = endOfWeek(selectedDate.value, { weekStartsOn: 1 })
    selectedWeekRange.value = { start, end }
  }

  if (user.value) {
    store.fetchMeasures(user.value.id, dateRange.value.start, dateRange.value.end)
  }
})

// Allow only dates with available data to be selectable
const allowedDatesFn = (date: unknown): boolean => {
  const dates = store.availableDatesByUser.get(user.value!.id)
  if (!(date instanceof Date)) return false
  const iso = date.toISOString().slice(0, 10)
  return !!dates?.has(iso)
}

// On component mount, fetch users and measures
onMounted(async () => {
  await store.fetchUsers()

  // Redirect if user not found
  if (!user.value) {
    router.push('/')
    return
  }

  // Parse date from query if available
  const dateParam = route.query.date as string | undefined
  if (dateParam) {
    const parsed = parseISO(dateParam)
    if (isValid(parsed)) {
      selectedDate.value = parsed
    }
  }

  // Set initial week range if needed
  if (selectedTimeFrame.value === 'Week') {
    const start = startOfWeek(selectedDate.value, { weekStartsOn: 1 })
    const end = endOfWeek(selectedDate.value, { weekStartsOn: 1 })
    selectedWeekRange.value = { start, end }
  }

  // Fetch measures for initial date range
  store.fetchMeasures(user.value.id, dateRange.value.start, dateRange.value.end)
})

// Error handling state and dialog control
const errorMessage = computed(() => store.errorMessage)
const errorDialogVisible = ref(false)

// Close error dialog and clear error message
function closeErrorDialog() {
  errorDialogVisible.value = false
  store.clearError()
}

// Show error dialog when error message changes
watch(errorMessage, (msg) => {
  errorDialogVisible.value = !!msg
})

</script>

<style scoped>
.custum-link {
  color: black;
  transition: color 0.2s ease;
}

.custum-link:hover {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}
</style>
