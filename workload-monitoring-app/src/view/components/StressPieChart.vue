<!--
  Load Overview Component

  Displays a donut chart showing the proportion of time spent in workload states 
  (e.g., stress or rest) for a user within a selected date range.
  Includes a Run button to trigger workload assessment computation.
  Uses gradient colors from green (low load) to red (high load).
  Shows a message if no data is available.

  Author: Adrien Maillard
-->

<template>
  <v-row class="align-center mb-2 mt-3 mx-3">
    <v-col class="d-flex align-center" cols="auto">
      <h3 class="mb-0 mr-2">Load Overview</h3>
      <v-tooltip location="top">
        <template #activator="{ props }">
          <v-icon size="18" v-bind="props">mdi-information-outline</v-icon>
        </template>
        <div style="max-width: 220px; white-space: normal;">
          This chart shows the proportion of time spent in different workload states
          (e.g. stress or rest) during the selected period.
        </div>
      </v-tooltip>
    </v-col>

    <v-spacer />

    <v-col cols="auto">
      <v-btn color="primary" variant="flat" size="small" :loading="store.isModelComputing(userId, modelIndex)"
        :disabled="store.measures.length === 0 || store.isModelComputing(userId, modelIndex)" @click="onRunAssessment">
        <v-icon left size="18">mdi-play</v-icon>
        Run
      </v-btn>
    </v-col>
  </v-row>

  <ApexCharts v-if="distributionSeries.reduce((sum, v) => sum + v, 0) > 0" type="donut" height="150"
    :options="chartOptions" :series="distributionSeries" />

  <div v-else class="text-center mt-8 text-grey ml-3 mr-3">
    <p>Run the analysis to see the load distribution</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMainStore } from '@/data/stores/main-store'
import { getConfig } from '@/utils/config'
import ApexCharts from 'vue3-apexcharts'

// Props define userId and date range for assessment visualization
const props = defineProps<{
  userId: string
  startDate: Date
  endDate: Date
}>()

// Access the main store and model configuration
const store = useMainStore()
const models = getConfig().models
const modelIndex = models.findIndex((m) => m.default) ?? 0
const outputMap = models[modelIndex].outputs

// Trigger assessment calculation for the selected user and model
async function onRunAssessment() {
  await store.computeAssessments(props.userId, modelIndex)
}

// Compute the distribution of workload states within the selected date range
const distributionSeries = computed(() => {
  const userAssessment = store.assessments.get(props.userId)?.get(modelIndex)
  if (!userAssessment) return Array(outputMap.length).fill(0)

  const distribution = Array(outputMap.length).fill(0)

  for (const item of userAssessment) {
    const ms = item.timestamp
    if (ms >= props.startDate.getTime() && ms < props.endDate.getTime()) {
      const value = item.assessment
      if (typeof value === 'number' && value >= 0 && value < outputMap.length) {
        distribution[value] += 1
      }
    }
  }

  return distribution
})

// Helper: interpolate colors between green and red for gradient effect
function interpolateColor(color1: string, color2: string, factor: number): string {
  const c1 = parseInt(color1.slice(1), 16)
  const c2 = parseInt(color2.slice(1), 16)

  const r1 = (c1 >> 16) & 0xff
  const g1 = (c1 >> 8) & 0xff
  const b1 = c1 & 0xff

  const r2 = (c2 >> 16) & 0xff
  const g2 = (c2 >> 8) & 0xff
  const b2 = c2 & 0xff

  const r = Math.round(r1 + factor * (r2 - r1))
  const g = Math.round(g1 + factor * (g2 - g1))
  const b = Math.round(b1 + factor * (b2 - b1))

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

// Compute color palette as gradient from green to red for each workload state
const chartColors = computed(() => {
  const baseStart = '#10B981' // green
  const baseEnd = '#EF4444'   // red
  const steps = outputMap.length

  return outputMap.map((_, i) => interpolateColor(baseStart, baseEnd, i / (steps - 1)))
})

// ApexCharts configuration for donut chart displaying workload distribution
const chartOptions = computed(() => ({
  chart: {
    type: 'donut'
  },
  colors: chartColors.value,
  labels: outputMap,
  legend: {
    position: 'bottom',
    fontSize: '14px',
    fontWeight: 600,
    labels: {
      colors: ['#000'],
      useSeriesColors: false
    },
    itemMargin: {
      horizontal: 10,
      vertical: 2
    },
    offsetY: 0
  },
  plotOptions: {
    pie: {
      startAngle: -90,
      endAngle: 90,
      expandOnClick: false,
      donut: {
        size: '70%',
        labels: {
          show: false
        }
      }
    }
  },
  grid: {
    padding: {
      bottom: -170
    }
  },
  dataLabels: {
    enabled: true,
    formatter: (val: number) => `${val.toFixed(1)}%`
  },
  tooltip: {
    enabled: false
  }
}))
</script>
