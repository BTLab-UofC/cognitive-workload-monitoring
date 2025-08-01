<!--
  Models Overview Component

  Displays a heatmap chart representing workload assessments across multiple models
  for a selected user and date range.

  Features:
  - Lists all configured models with toggle switches to enable/disable each model's display.
  - Allows running workload analysis per model with status indicators.
  - Exports current measures and assessments data as a CSV file.
  - Provides interactive heatmap visualization with zoom, pan, and tooltips.

  Author: Adrien Maillard
-->

<template>
  <v-card class="pa-4 rounded-lg elevation-6">
    <v-row align="center" justify="space-between">
      <v-col cols="auto" class="d-flex align-center">
        <v-avatar color="secondary" size="38" class="mr-3">
          <v-icon color="black" size="28">mdi-brain</v-icon>
        </v-avatar>
        <div class="text-h6">Models Overview</div>
      </v-col>
      <v-col cols="auto" class="d-flex justify-end">
        <v-btn color="secondary" variant="outlined" @click="exportCsv">
          Export CSV
        </v-btn>
      </v-col>

    </v-row>

    <!-- Chart Area -->
    <v-row v-if="store.measures.length > 0">
      <v-col>
        <ApexCharts type="heatmap" height="300" :options="chartOptions" :series="chartSeries" />
      </v-col>
    </v-row>

    <!-- Model Toggles -->
    <v-row v-if="store.measures.length > 0" class="pl-2">
      <v-col cols="12">
        <div class="text-subtitle-1 font-weight-medium mb-2">Available Models:</div>

        <v-row v-for="(model, index) in modelsConfig" :key="index" class="align-center mb-2" no-gutters>
          <v-col cols="auto">
            <v-switch v-model="activeModels[index]" hide-details class="mr-4" />
          </v-col>

          <v-col>
            <div class="text-body-1 font-weight-medium">{{ model.name }}</div>
            <div class="text-caption text-grey-darken-1">
              Based on: {{ getModelSources(model).join(', ') }}
            </div>
          </v-col>

          <v-col cols="auto">
            <v-btn :loading="store.isModelComputing(props.userId, index)" color="primary"
              :disabled="store.isModelComputing(props.userId, index)" @click="() => onRunAssessment(index)">
              Run Workload Analysis
            </v-btn>
          </v-col>
        </v-row>
      </v-col>
    </v-row>

    <!-- Fallback -->
    <v-row v-else>
      <v-col cols="12" class="text-center text-grey pa-4">
        No measure data available for this date range.
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import type { ComputedRef } from 'vue'
import { useMainStore } from '@/data/stores/main-store'
import {
  getConfig,
  type ModelInputField,
  type Model,
  type MeasurementField
} from '@/utils/config'
import ApexCharts from 'vue3-apexcharts'

// Define component props
const props = defineProps<{
  userId: string
  startDate: Date
  endDate: Date
}>()

const store = useMainStore()
const modelsConfig: Model[] = getConfig().models
const measurementFields: MeasurementField[] = getConfig().data.measurements.fields
const activeModels = ref<boolean[]>([])

// Update activeModels based on available assessments for user
watchEffect(() => {
  const assessments = store.assessments.get(props.userId)
  if (!assessments) {
    activeModels.value = modelsConfig.map(() => false)
  } else {
    activeModels.value = modelsConfig.map((_, index) =>
      assessments.has(index)
    )
  }
})

// Get display names of measurement sources for a model
function getModelSources(model: Model): string[] {
  const signalSources = model.inputs.measurements.fields.map((f: ModelInputField) => f.source)
  return signalSources.map(source =>
    measurementFields.find(f => f.name === source)?.display_name || source
  )
}

// Trigger workload assessment computation for selected model
async function onRunAssessment(modelIndex: number): Promise<void> {
  if (props.userId) {
    await store.computeAssessments(props.userId, modelIndex)
  }
}

interface ChartSeries {
  name: string
  data: { x: number; y: number | null }[]
}

// Compute chart series data for active models over time intervals
const chartSeries: ComputedRef<ChartSeries[]> = computed(() => {
  const result = store.assessments.get(props.userId)
  if (!result) return []

  const interval = 2.5 * 60 * 1000 // 2.5 minutes in ms
  const timeGrid: number[] = []
  for (let t = props.startDate.getTime(); t <= props.endDate.getTime(); t += interval) {
    timeGrid.push(t)
  }

  // Map active models to series with dominant workload value per interval
  return [...result.entries()]
    .filter(([modelIndex]) => activeModels.value[modelIndex])
    .map(([modelIndex, assessmentArray]) => {
      const model = modelsConfig[modelIndex]
      const label = model?.name || `Model ${modelIndex + 1}`

      const data: { x: number; y: number | null }[] = timeGrid.map((tStart) => {
        const tEnd = tStart + interval

        // Filter assessments within interval
        const valuesInWindow = assessmentArray
          .filter(({ timestamp }) => {
            return timestamp >= tStart && timestamp < tEnd
          })
          .map(entry => entry.assessment)
          .filter((v): v is number => typeof v === 'number')

        if (valuesInWindow.length === 0) {
          return { x: tStart, y: -1 } // No data
        }

        // Count occurrences of each value to find dominant state
        const countMap: Record<number, number> = {}
        valuesInWindow.forEach(val => {
          countMap[val] = (countMap[val] || 0) + 1
        })

        const dominantValue = Number(
          Object.entries(countMap).sort((a, b) => b[1] - a[1])[0][0]
        )

        return { x: tStart, y: dominantValue }
      })

      return { name: label, data }
    })
})

// Heatmap chart options
const chartOptions: ComputedRef<Record<string, any>> = computed(() => ({
  chart: {
    type: 'heatmap',
    height: 300,
    zoom: { enabled: true, allowMouseWheelZoom: false },
    toolbar: {
      show: true,
      tools: {
        zoom: false,
        zoomin: false,
        zoomout: false,
        pan: false,
        reset: true,
        download: true
      }
    }
  },
  dataLabels: { enabled: false },
  plotOptions: {
    heatmap: {
      shadeIntensity: 0.5,
      radius: 2,
      useFillColorAsStroke: true,
      colorScale: {
        ranges: [
          { from: -1, to: -1, name: ' ', color: '#ffffff' },
          { from: 0, to: 0, name: 'Rest', color: '#10B981' },
          { from: 1, to: 1, name: 'Load', color: '#EF4444' }
        ]
      }
    }
  },
  xaxis: {
    type: 'datetime',
    min: props.startDate.getTime(),
    max: props.endDate.getTime(),
    title: { text: 'Time' },
    labels: {
      datetimeFormatter: { hour: 'HH:mm' },
      style: { fontSize: '10px' },
      datetimeUTC: false
    }
  },
  yaxis: { title: { text: 'Models' } },
  tooltip: {
    x: { format: 'HH:mm' },
    y: {
      formatter: (val: number, opts: any) => {
        if (val === -1 || val == null) return 'No data'
        const modelIndex = opts.seriesIndex
        const model = modelsConfig[modelIndex]
        return model?.outputs?.[val] ?? `State ${val}`
      }
    }
  },
  legend: {
    show: true,
    showForSingleSeries: true,
    position: 'bottom',
    horizontalAlign: 'center'
  }
}))

// Export current measures and assessments as CSV file
function exportCsv() {
  const models = getConfig().models
  const measures = store.measures
  const assessmentsByModel = store.assessments.get(props.userId) || new Map()

  if (!measures.length) {
    console.warn('No measures to export.')
    return
  }

  const signalNames = Object.keys(measures[0].values)
  const modelHeaders = models.map(m => m.name.replace(/\s+/g, '_'))
  const headers = ['timestamp', ...signalNames, ...modelHeaders]

  const rows = measures.map(measure => {
    const row: (string | number | null)[] = []
    const timestampMs = measure.timestamp
    const tsNumber = new Date(timestampMs).getTime()
    row.push(tsNumber)

    // Add measure values
    for (const name of signalNames) {
      row.push(measure.values[name] ?? '')
    }

    // Add model assessments matching the timestamp
    for (let i = 0; i < models.length; i++) {
      const modelAssessments = assessmentsByModel.get(i) as Array<{ timestamp: number, assessment: number }> | undefined
      const score = modelAssessments?.find(a => a.timestamp === measure.timestamp)?.assessment
      row.push(score ?? '')
    }

    return row
  })

  // Create and trigger CSV download
  const csvContent = [headers.join(',')]
    .concat(rows.map(r => r.join(',')))
    .join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `export_${props.userId}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>
