<!--
  Workload Assessment Component

  Displays predicted stress levels over time with up to two physiological signals.
  Includes interactive chart, signal toggles, and workload analysis trigger.
  
  Author: Adrien Maillard
-->

<template>
  <v-card class="pa-4 rounded-lg elevation-6" style="position: relative">
    <v-row align="center" justify="space-between">
      <v-col cols="auto" class="d-flex align-center">
        <v-avatar color="secondary" size="38" class="mr-3">
          <v-icon color="black" size="28">mdi-brain</v-icon>
        </v-avatar>
        <div class="d-flex align-center">
          <h3 class="mb-0 mr-2">Workload Assessment</h3>
          <v-tooltip location="top">
            <template #activator="{ props }">
              <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
            </template>
            <div style="max-width: 260px; white-space: normal;">
              Shows predicted stress levels (shaded red) over time, layered with up to 2 selected physiological signals.
              Use toggles
              below to switch signals, and zoom tools to explore specific time ranges.
            </div>
          </v-tooltip>
        </div>
      </v-col>

      <v-col cols="auto">
        <v-btn color="primary" variant="flat" :loading="store.isModelComputing(userId, modelIndex)"
          :disabled="store.measures.length === 0 || store.isModelComputing(userId, modelIndex)"
          @click="onRunAssessment">
          Run Workload Analysis
        </v-btn>
      </v-col>
    </v-row>
    <v-row dense>
      <v-col class="text-caption text-grey pd-0 ml-6 mt-2 ">
        Click and drag to zoom in on the chart
      </v-col>
    </v-row>


    <!-- Chart -->
    <v-row v-if="store.measures.length > 0">
      <v-col class="pt-0 pd-0">
        <ApexCharts type="line" height="300" :options="options" :series="chartSeries" />
      </v-col>
    </v-row>

    <!-- Signal Toggles -->
    <v-row v-if="store.measures.length > 0" class="mt-0">
      <v-col cols="12">
        <div class="text-subtitle-1 font-weight-medium mb-2">Available Signals:</div>
        <v-row dense>
          <v-col v-for="signal in fieldConfig" :key="signal.name" cols="12" sm="6" class="py-0">
            <v-switch :model-value="selectedSignalKeys.includes(signal.name)"
              @update:model-value="() => toggleSignal(signal.name)" :label="signal.display_name || signal.name"
              :disabled="isLocked(signal.name)" density="comfortable" hide-details class="flex-grow-1" />
          </v-col>
        </v-row>
      </v-col>
    </v-row>

    <!-- Empty Message -->
    <v-row v-else>
      <v-col cols="12" class="text-center text-grey pa-4">
        No measure data available for this date range.
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import ApexCharts from 'vue3-apexcharts'
import { useMainStore } from '@/data/stores/main-store'
import { getConfig } from '@/utils/config'

const props = defineProps<{
  startDate: Date
  endDate: Date
  userId: string
}>()

const store = useMainStore()
const fieldConfig = getConfig().data.measurements.fields
const modelIndex = getConfig().models.findIndex(m => m.default) ?? 0 // find default model, or choose the first one
const loadID = getConfig().models[modelIndex].outputs.length - 1 // by which value is load represented

const selectedSignalKeys = ref<string[]>([fieldConfig[0].name])

// Filter selected signals for chart display
const selectedSignals = computed(() =>
  fieldConfig.filter(f => selectedSignalKeys.value.includes(f.name))
)

// Prevent deselecting the last active signal
function isLocked(signalName: string): boolean {
  return selectedSignalKeys.value.length === 1 && selectedSignalKeys.value[0] === signalName
}

// Prepare chart data series from selected signals and measures
const chartSeries = computed(() =>
  selectedSignals.value.map((f, i) => ({
    name: f.display_name || f.name,
    data: store.measures
      .filter(m => m.values[f.name] !== null)
      .map(m => ({ x: m.timestamp, y: m.values[f.name] as number })),
    yAxisIndex: i
  }))
)

// Trigger workload assessment computation
async function onRunAssessment() {
  await store.computeAssessments(props.userId, modelIndex)
}

// Compute stress load annotation ranges for chart highlighting
const stressAnnotations = computed(() => {
  const userAssessments = store.assessments.get(props.userId)?.get(modelIndex)
  if (!userAssessments) return []

  // Filter and sort assessments in date range
  const entries = userAssessments
    .filter(({ timestamp }) => timestamp >= props.startDate.getTime() && timestamp <= props.endDate.getTime())
    .sort((a, b) => a.timestamp - b.timestamp)

  // Detect continuous load intervals
  const ranges: { x: number; x2: number }[] = []
  let rangeStart: number | null = null

  for (const { timestamp, assessment } of entries) {
    if (assessment === loadID) {
      if (rangeStart === null) rangeStart = timestamp
    } else if (rangeStart !== null) {
      ranges.push({ x: rangeStart, x2: timestamp })
      rangeStart = null
    }
  }

  if (rangeStart !== null) {
    ranges.push({ x: rangeStart, x2: entries[entries.length - 1].timestamp })
  }

  // Return formatted annotation ranges
  return ranges.map(({ x, x2 }) => ({ x, x2, fillColor: '#FFCDD2', opacity: 0.5 }))
})

// Configure ApexCharts options with zoom, axes, annotations, tooltips, and legend
const options = computed(() => {
  const yAxes = selectedSignals.value.map(f => ({
    title: { text: `${f.display_name || f.name} (${f.unit || ''})` },
    decimalsInFloat: 2,
    min: f.min ?? undefined,
    max: f.max ?? undefined,
    opposite: false
  }))

  if (yAxes.length === 2) yAxes[1].opposite = true

  return {
    chart: {
      type: 'line',
      height: 300,
      zoom: { enabled: true, allowMouseWheelZoom: false },
      animations: { enabled: true },
      toolbar: {
        show: true,
        tools: { zoom: true, zoomin: false, zoomout: false, pan: false, reset: true, download: true }
      }
    },
    stroke: { width: 1 },
    xaxis: {
      type: 'datetime',
      labels: { format: 'HH:mm', datetimeUTC: false },
      min: props.startDate.getTime(),
      max: props.endDate.getTime()
    },
    annotations: { xaxis: stressAnnotations.value },
    yaxis: yAxes,
    tooltip: {
      x: { format: 'HH:mm:ss' },
      y: { formatter: (val: number) => val.toFixed(2) }
    },
    legend: { show: true, showForSingleSeries: true, position: 'bottom', horizontalAlign: 'center' }
  }
})

function toggleSignal(name: string) {
  const index = selectedSignalKeys.value.indexOf(name)

  if (index !== -1) {
    if (selectedSignalKeys.value.length === 1) {
      return
    }
    selectedSignalKeys.value.splice(index, 1)
  } else {
    selectedSignalKeys.value.push(name)
    if (selectedSignalKeys.value.length > 2) {
      selectedSignalKeys.value.shift()
    }
  }
}
</script>
