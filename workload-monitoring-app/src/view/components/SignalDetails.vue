<!--
  Signal Detail Component

  Shows statistics and time series chart for a selected physiological signal
  over a given date range.

  Features:
  - Displays average, median, min, max, and quartiles.
  - Toggle to show/hide detailed line chart.
  - Visualizes high and low thresholds if configured.
  - Interactive zoom and data tooltips on the chart.

  Author: Adrien Maillard
-->

<template>
  <v-card class="pa-4 rounded-lg elevation-6" style="position: relative">
    <v-row align="center">
      <v-col cols="auto">
        <v-avatar color="secondary" size="38">
          <v-icon color="black" size="28">mdi-pulse</v-icon>
        </v-avatar>
      </v-col>

      <v-col cols="auto">
        <div class="text-h6"></div>
        <div class="d-flex align-center">
          <h3 class="mb-0 mr-2">{{ config?.display_name ?? signal }}</h3>
          <v-tooltip location="top">
            <template #activator="{ props }">
              <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
            </template>
            <div style="max-width: 260px; white-space: normal;">{{ config?.description }} </div>
          </v-tooltip>
        </div>

      </v-col>

    </v-row>

    <!-- Statistics with toggle button on the same row -->
    <div class="px-4 mt-1 pb-2">
      <v-row align="center">
        <v-col cols="12" md="10">
          <v-row v-if="statistics">
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">Average</div>
              <div class="font-weight-bold">
                {{ statistics.average.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">Median</div>
              <div class="font-weight-bold">
                {{ statistics.median.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">Min</div>
              <div class="font-weight-bold">
                {{ statistics.min.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">Max</div>
              <div class="font-weight-bold">
                {{ statistics.max.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">First Quartile</div>
              <div class="font-weight-bold">
                {{ statistics.q1.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
            <v-col cols="6" sm="4" md="2">
              <div class="text-caption text-grey">Third Quartile</div>
              <div class="font-weight-bold">
                {{ statistics.q3.toFixed(1) }}
                <span class="text-caption text-grey-darken-1 ml-1">{{ config?.unit }}</span>
              </div>
            </v-col>
          </v-row>
          <div v-else class="text-grey">No measure data available for this date range.</div>
        </v-col>

        <v-col cols="12" md="2" class="text-right">
          <v-btn v-if="statistics" variant="outlined" size="small" @click="toggleDrawer" color="secondary">
            {{ showDetails ? 'Hide chart' : 'Show chart' }}
          </v-btn>
        </v-col>
      </v-row>
    </div>

    <!-- Chart section -->
    <v-expand-transition>
      <div v-show="showDetails">
        <v-divider class="my-4" />
        <v-row v-if="series[0].data.length > 0">
          <v-col class="pt-0">
            <ApexCharts type="line" height="250" :options="options" :series="series" />
          </v-col>
        </v-row>
      </div>
    </v-expand-transition>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import ApexCharts from 'vue3-apexcharts'
import { getConfig } from '@/utils/config'
import { computeStatistics, type StatisticsSummary } from '@/utils/statistics'
import { useMainStore } from '@/data/stores/main-store'

// Props for signal name and date range
const props = defineProps<{
  signal: string
  startDate: Date
  endDate: Date
}>()

// Access global store
const store = useMainStore()

// UI state to toggle chart visibility
const showDetails = ref(false)
const toggleDrawer = () => (showDetails.value = !showDetails.value)

// Compute chart series and statistics based on current measures and signal
const statistics = ref<StatisticsSummary | null>(null)
const series = computed(() => {
  const signalName = props.signal
  const measures = store.measures

  // Extract data points with valid numeric values for the selected signal
  const data = measures
    .filter(measure => typeof measure.values[signalName] === 'number')
    .map(measure => ({
      x: new Date(measure.timestamp).toISOString(),
      y: measure.values[signalName]!
    }))
    // Sort data points chronologically
    .sort((a, b) => new Date(a.x).getTime() - new Date(b.x).getTime())

  // Compute statistics if data is available
  statistics.value = data.length > 0 ? computeStatistics(data) : null

  // Return series array for ApexCharts
  return [{
    name: signalName,
    data
  }]
})

// Get signal configuration (e.g., unit, thresholds)
const config = computed(() => {
  const fields = getConfig().data.measurements.fields
  return fields.find((f: any) => f.name === props.signal)
})

// Chart options configuration
const options = computed(() => ({
  chart: {
    type: 'line',
    zoom: {
      enabled: true,
      allowMouseWheelZoom: false
    },
    animations: { enabled: true },
    toolbar: {
      show: true,
      tools: {
        zoom: true,
        zoomin: false,
        zoomout: false,
        pan: false,
        reset: true,
        download: true
      }
    },
    offsetY: 11
  },
  stroke: { width: 1 },
  xaxis: {
    type: 'datetime',
    labels: {
      format: 'HH:mm',
      datetimeUTC: false,
    },
    min: props.startDate.getTime(),
    max: props.endDate.getTime()
  },
  yaxis: {
    title: { text: config.value?.unit ?? 'Value' },
    decimalsInFloat: 1,
    min: config.value?.min ?? undefined,
    max: config.value?.max ?? undefined
  },
  tooltip: {
    x: { format: 'HH:mm:ss' },
    y: {
      // Format tooltip with unit and one decimal
      formatter: (val: number) =>
        `${val.toFixed(1)} ${config.value?.unit}`
    }
  },
  annotations: {
    yaxis: [
      // Highlight high threshold if set
      ...(config.value?.threshold_high
        ? [{
          y: config.value.threshold_high,
          borderColor: '#FF5252',
          label: {
            borderColor: '#FF5252',
            style: {
              color: '#fff',
              background: '#FF5252',
              fontWeight: 600
            },
            text: 'High'
          }
        }]
        : []),
      // Highlight low threshold if set
      ...(config.value?.threshold_low
        ? [{
          y: config.value.threshold_low,
          borderColor: '#2196F3',
          label: {
            text: 'Low',
            style: {
              background: '#2196F3',
              color: '#fff'
            }
          }
        }]
        : [])
    ]
  }
}))
</script>
<style scoped>
.rotate-180 {
  transform: rotate(180deg);
  transition: transform 0.3s ease;
}
</style>
