/**
 * Statistical utilities for numerical data analysis.
 * 
 * Provides a function to compute descriptive statistics (min, max, quartiles, median, average)
 * from a list of data points.
 * 
 * Author: Adrien Maillard
 */

/** Represents a 2D data point with a numeric value */
type DataPoint = {
  x: string | Date
  y: number
}

/** Summary of basic statistics computed over a dataset */
export type StatisticsSummary = {
  min: number
  max: number
  q1: number
  median: number
  q3: number
  average: number
}

/**
 * Computes summary statistics from an array of data points.
 * @param data Array of data points
 * @returns Summary including min, max, quartiles, median, and average
 * @throws If input data is empty
 */
export function computeStatistics(data: DataPoint[]): StatisticsSummary {
  if (!data.length) {
    throw new Error('Data array is empty.')
  }

  const values = data
    .map(d => d.y)
    .filter(v => typeof v === 'number' && !isNaN(v))

  const sorted = [...values].sort((a, b) => a - b)

  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  const average = values.reduce((sum, v) => sum + v, 0) / values.length
  const q1 = percentile(sorted, 25)
  const median = percentile(sorted, 50)
  const q3 = percentile(sorted, 75)

  return { min, max, q1, median, q3, average }
}

/**
 * Computes a percentile value using linear interpolation.
 * @param sorted Array of sorted numeric values
 * @param p Percentile to compute (0 to 100)
 * @returns Interpolated percentile value
 */
function percentile(sorted: number[], p: number): number {
  const index = (p / 100) * (sorted.length - 1)
  const lower = Math.floor(index)
  const upper = Math.ceil(index)

  if (lower === upper) {
    return sorted[lower]
  }

  const weight = index - lower
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}
